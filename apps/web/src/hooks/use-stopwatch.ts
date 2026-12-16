import { useLayoutEffect, useRef } from "react";

const format = (ds: number, sec: string, min: string) => {
  const s = `${((ds % 600) / 10).toFixed(1)}${sec}`;
  return ds < 600 ? s : `${Math.floor(ds / 600)}${min} ${s}`;
};

/** Writes the time straight to the DOM, so ticking causes no re-renders. */
export const useStopwatch = (running: boolean, elapsed?: number) => {
  const ref = useRef<HTMLSpanElement>(null);
  const deciseconds = useRef(0);

  useLayoutEffect(() => {
    const paint = (ds: number) => {
      deciseconds.current = ds;
      if (ref.current) ref.current.textContent = format(ds, "s", "m");
    };

    if (elapsed != null) return paint(Math.round(elapsed * 10));
    if (!running) return;

    const start = performance.now();

    const tick = () => paint(Math.floor((performance.now() - start) / 100));

    tick();

    const id = setInterval(tick, 100);

    return () => {
      tick(); // capture the exact final time
      clearInterval(id);
    };
  }, [running, elapsed]);

  const spoken = () => format(deciseconds.current, " seconds", " minutes");

  return { ref, spoken };
};
