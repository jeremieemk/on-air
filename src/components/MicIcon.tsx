// A studio microphone with a grille, cut out of a disc like the playback icons. Uses the text colour.

import { useId } from "react";
import { Disc } from "./ControlIcons";

// The grille: diagonal lines both ways, clipped to the top of the head
const GRILLE = Array.from({ length: 25 }, (_, i) => {
  const offset = (i - 12) * 0.95;
  return `M${offset + 6} 4 L${offset + 18} 16 M${offset + 18} 4 L${offset + 6} 16`;
}).join(" ");

export function MicIcon({ className }: { className?: string }) {
  const clipId = useId();
  return (
    <Disc className={className}>
      <clipPath id={clipId}>
        <path d="M9.2 11.4 V9 A2.8 2.8 0 0 1 14.8 9 V11.4 Z" />
      </clipPath>
      <g fill="none" strokeWidth="0.9">
        {/* Head, and the band across its middle */}
        <path d="M9.2 9 V13 A2.8 2.8 0 0 0 14.8 13 V9 A2.8 2.8 0 0 0 9.2 9 Z" />
        <path d="M9.2 11.4 H14.8 M9.2 12.2 H14.8" />
        {/* Holder, stem and base */}
        <path d="M7.6 10.6 V13 A4.4 4.4 0 0 0 16.4 13 V10.6 M7 10.6 H8.3 M15.7 10.6 H17" />
        <path d="M11.4 17.4 V19.2 M12.6 17.4 V19.2 M9.6 19.4 H14.4" />
        <path d={GRILLE} strokeWidth="0.35" clipPath={`url(#${clipId})`} />
      </g>
    </Disc>
  );
}

// Shown instead of the mic while the DJ speaks: "on air", cut out of the disc in the headline font
export function OnAirIcon({ className }: { className?: string }) {
  return (
    <Disc className={className}>
      <g stroke="none" textAnchor="middle" style={{ fontFamily: "var(--font-anton)" }}>
        <text x="12" y="11.6" fontSize="7.2">
          ON
        </text>
        <text x="12" y="19" fontSize="7.2">
          AIR
        </text>
      </g>
    </Disc>
  );
}
