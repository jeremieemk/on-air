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

// Two arrows turning around each other: flips the cover to the song's credits and back
export const FlipIcon = ({ className }: IconProps) => (
  <Disc className={className}>
    <path d="M7.5 12 A4.5 4.5 0 0 1 15.9 9.75" fill="none" />
    <path d="M16.6 11 L16.85 9.2 L14.95 10.3 Z" />
    <path d="M16.5 12 A4.5 4.5 0 0 1 8.1 14.25" fill="none" />
    <path d="M7.4 13 L7.15 14.8 L9.05 13.7 Z" />
  </Disc>
);

// A cog: opens the settings
export const SettingsIcon = ({ className }: IconProps) => (
  <Disc className={className}>
    {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => (
      <rect key={angle} x="11.1" y="5.6" width="1.8" height="2.4" rx="0.3" transform={`rotate(${angle} 12 12)`} />
    ))}
    <circle cx="12" cy="12" r="4.4" />
    {/* The hole in the middle of the cog */}
    <circle cx="12" cy="12" r="1.6" fill="white" stroke="white" />
  </Disc>
);

// A cross: closes a panel
export const CloseIcon = ({ className }: IconProps) => (
  <Disc className={className}>
    <path d="M8.8 8.8 L15.2 15.2 M15.2 8.8 L8.8 15.2" fill="none" strokeWidth="1.8" />
  </Disc>
);
