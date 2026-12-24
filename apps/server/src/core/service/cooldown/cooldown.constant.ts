// Lua runs atomically on the server, so concurrent attempts cannot both pass.
// The scripts read/write the same Keyv envelope the cache itself stores
// (`{"value":<state>,"expires":<epoch ms>}`), keeping `cache.get` compatible.
// `until` is a Lua keyword, hence the bracket indexing.
const ACQUIRE_SCRIPT = `
local raw = redis.call('GET', KEYS[1])
local now = tonumber(ARGV[1])
local count = 0
if raw then
  local state = cjson.decode(raw).value
  if state and tonumber(state['until']) and tonumber(state['until']) > now then
    return 0
  end
  if state and state['count'] then count = tonumber(state['count']) end
end
local delay = math.min(tonumber(ARGV[2]) * tonumber(ARGV[4]) ^ count, tonumber(ARGV[3]))
local expires = now + tonumber(ARGV[5])
redis.call('SET', KEYS[1],
  cjson.encode({ value = { count = count + 1, ['until'] = now + delay }, expires = expires }),
  'PX', ARGV[5])
return 1`;

const RELEASE_SCRIPT = `
local raw = redis.call('GET', KEYS[1])
if not raw then return 1 end
local state = cjson.decode(raw).value
local count = state and tonumber(state['count']) or 0
if count <= 1 then
  redis.call('DEL', KEYS[1])
  return 1
end
local expires = tonumber(ARGV[1]) + tonumber(ARGV[2])
redis.call('SET', KEYS[1],
  cjson.encode({ value = { count = count - 1, ['until'] = 0 }, expires = expires }),
  'PX', ARGV[2])
return 1`;

export { ACQUIRE_SCRIPT, RELEASE_SCRIPT };
