import type { QueryKey } from "@tanstack/react-query";

import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";

interface CooldownQuery {
  queryKey: QueryKey;
  /** Resolves to the seconds left until the action is allowed again. */
  queryFn: (options: { signal: AbortSignal }) => Promise<{ retryAfter: number }>;
}

/**
 * Server-backed countdown for any cooldown endpoint. The server returns "seconds left";
 * we turn that into a deadline on the client clock, so a wrong device clock can't skew it.
 * It survives refreshes because the server is the source of truth.
 *
 * After the action runs (success or 429), call
 * queryClient.invalidateQueries({ queryKey: query.queryKey }) to restart the countdown.
 */
const useCooldown = ({ queryKey, queryFn }: CooldownQuery) => {
  const { data, dataUpdatedAt, isPending } = useQuery({ queryFn, queryKey });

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
    isPending, // true until the first response, so the button doesn't flash enabled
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
