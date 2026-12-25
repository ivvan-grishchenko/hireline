import type { QueryKey } from "@tanstack/react-query";

import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";

interface CooldownQuery {
  /** False when the caller has no session yet: skip the (authenticated) query entirely. */
  enabled?: boolean;

  /** Resolves to the seconds left until the action is allowed again. */
  queryFn: (options: { signal: AbortSignal }) => Promise<{ retryAfter: number }>;

  queryKey: QueryKey;
}

/**
 * Server-backed countdown for any cooldown endpoint. The server returns "seconds left";
 * we turn that into a deadline on the client clock, so a wrong device clock can't skew it.
 * It survives refreshes because the server is the source of truth.
 *
 * After the action runs (success or 429), call
 * queryClient.invalidateQueries({ queryKey: query.queryKey }) to restart the countdown.
 */
const useCooldown = ({ queryKey, queryFn, enabled = true }: CooldownQuery) => {
  const { data, dataUpdatedAt, isError, isPending, refetch } = useQuery({
    enabled,
    queryFn,
    queryKey,
  });

  const deadline = data ? dataUpdatedAt + data.retryAfter * 1_000 : 0;
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect
    setNow(Date.now());
    if (deadline <= Date.now()) return;

    const id = setInterval(() => {
      const t = Date.now();
      setNow(t);

      if (t >= deadline) clearInterval(id);
    }, 250);

    return () => clearInterval(id);
  }, [deadline]);

  return {
    isError,
    // true until the first response, so the button doesn't flash enabled;
    // false while disabled, so a signed-out caller is never stuck "pending"
    isPending: enabled && isPending,
    // Lets the caller offer a retry when the countdown fetch failed, instead
    // of leaving Resend disabled with no way to recover short of a reload.
    refetch: () => void refetch(),
    secondsLeft: Math.max(0, Math.ceil((deadline - now) / 1_000)),
  };
};

const formatCountdown = (totalSeconds: number): string => {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;

  return `${m}:${String(s).padStart(2, "0")}`;
};

export type { CooldownQuery };
export { useCooldown, formatCountdown };
