"use client";

import { useState } from "react";
import { useTrackFacts } from "@/hooks/useTrackFacts";
import { fitFontSize } from "@/lib/fit-text";
import type { Language } from "@/lib/settings";
import type { Track } from "@/lib/track";
import type { Word } from "@/lib/voice";
import { FlipIcon } from "./ControlIcons";
import { FactsCard } from "./FactsCard";

// The flip button takes the top-right corner and the thumbnail the bottom-right one
// (22% of the square, 4% from the edges); the captions stay in the area between them
const CAPTION_AREA = { top: 15, side: 6, bottom: 30 }; // in % of the square (cqw)

// Live captions: words already said are shown, the rest stays hidden until the voice gets there
function Captions({ words, elapsed }: { words: Word[]; elapsed: number }) {
  const characters = words.reduce((n, w) => n + w.text.length + 1, 0);
  const area = {
    width: 100 - 2 * CAPTION_AREA.side,
    height: 100 - CAPTION_AREA.top - CAPTION_AREA.bottom,
  };
  return (
    // Sized from the artwork square (container query units) so the full commentary always fits
    <p className="leading-snug font-medium" style={{ fontSize: `${fitFontSize(characters, area, 4.6)}cqw` }}>
      {words.map((word, i) => (
        <span
          key={i}
          className={`transition-opacity duration-300 ${word.start <= elapsed ? "opacity-100" : "opacity-0"}`}
        >
          {word.text}{" "}
        </span>
      ))}
    </p>
  );
}

const FACE = "absolute inset-0 overflow-hidden rounded-lg bg-neutral-900 backface-hidden";

// The cover art square. While the DJ speaks, the cover shrinks to the bottom-right corner
// and the captions take its place. A click flips it over to the song's credits.
export function CoverStage({
  track,
  language,
  speaking,
}: {
  track: Track;
  language: Language;
  speaking: { words?: Word[]; elapsed: number } | null;
}) {
  // The song whose credits are showing: a new song always starts on its cover
  const [flippedId, setFlippedId] = useState<string | null>(null);
  const flipped = flippedId === track.id;
  const facts = useTrackFacts(track, language);
  const flip = () => setFlippedId(flipped ? null : track.id);

  return (
    // Clicking anywhere on the square flips it too; the button is there to show it can be flipped
    <div onClick={flip} className="@container relative aspect-square w-full cursor-pointer perspective-distant">
      <div
        className={`absolute inset-0 transition-transform duration-700 ease-in-out transform-3d ${
          flipped ? "rotate-y-180" : ""
        }`}
      >
        <div className={FACE}>
          {speaking?.words && (
            <div
              className="absolute inset-0"
              style={{
                padding: `${CAPTION_AREA.top}cqw ${CAPTION_AREA.side}cqw ${CAPTION_AREA.bottom}cqw`,
              }}
            >
              <Captions words={speaking.words} elapsed={speaking.elapsed} />
            </div>
          )}
          {track.artUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={track.artUrl}
              alt=""
              className={`absolute inset-0 size-full origin-bottom-right object-cover transition-all duration-700 ease-in-out ${
                speaking ? "-translate-x-[4cqw] -translate-y-[4cqw] scale-[0.22] rounded-[12cqw]" : ""
              }`}
            />
          )}
        </div>
        <div className={`${FACE} rotate-y-180`}>
          <FactsCard facts={facts} spotifyYear={track.year} />
        </div>
      </div>
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          flip();
        }}
        aria-label={flipped ? "Show the cover" : "Show the song's credits"}
        aria-pressed={flipped}
        className="absolute top-[4cqw] right-[4cqw] text-white opacity-80 drop-shadow transition hover:opacity-100"
      >
        <FlipIcon className="size-[8cqw]" />
      </button>
    </div>
  );
}
