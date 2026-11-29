// Playback icons: a solid disc with the symbol cut out, so the background shows through.
// They use the text colour.

import { useId } from "react";

type IconProps = { className?: string };

// The symbol is drawn in black inside a mask, which punches it out of the disc.
// Rounded joins soften the corners of the shapes.
export function Disc({ className, children }: IconProps & { children: React.ReactNode }) {
  const maskId = useId();
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className}>
      <mask id={maskId}>
        <rect width="24" height="24" fill="white" />
        <g fill="black" stroke="black" strokeWidth="1.2" strokeLinejoin="round" strokeLinecap="round">
          {children}
        </g>
      </mask>
      <circle cx="12" cy="12" r="12" fill="currentColor" mask={`url(#${maskId})`} />
    </svg>
  );
}

export const PlayIcon = ({ className }: IconProps) => (
  <Disc className={className}>
    {/* Nudged right of centre so the triangle looks optically centred */}
    <path d="M9.8 7.8 L16.6 12 L9.8 16.2 Z" />
  </Disc>
);

export const PauseIcon = ({ className }: IconProps) => (
  <Disc className={className}>
    <rect x="8.6" y="7.6" width="1.8" height="8.8" rx="0.6" />
    <rect x="13.6" y="7.6" width="1.8" height="8.8" rx="0.6" />
  </Disc>
);

export const NextIcon = ({ className }: IconProps) => (
  <Disc className={className}>
    <path d="M8.4 8.2 L13.6 12 L8.4 15.8 Z" />
    <rect x="15" y="7.8" width="1" height="8.4" rx="0.4" />
  </Disc>
);

export const PreviousIcon = ({ className }: IconProps) => (
  <Disc className={className}>
    <path d="M15.6 8.2 L10.4 12 L15.6 15.8 Z" />
    <rect x="8" y="7.8" width="1" height="8.4" rx="0.4" />
  </Disc>
);
