import type { FC } from "react";

interface CooldownLiveRegionProps {
  secondsLeft: number;
}

/**
 * Screen-reader announcement for the resend countdown. The visible button
 * shows the exact countdown, but this region rounds up to whole minutes so
 * assistive tech is not re-announced every second.
 */
const CooldownLiveRegion: FC<CooldownLiveRegionProps> = ({ secondsLeft }) => {
  if (secondsLeft <= 0) return null;

  const minutesLeft = Math.ceil(secondsLeft / 60);
  const announcement =
    minutesLeft > 1
      ? `You can resend in about ${minutesLeft} minutes`
      : "You can resend in less than a minute";

  return (
    <span aria-live="polite" className="sr-only" role="status">
      {announcement}
    </span>
  );
};

export { CooldownLiveRegion };
