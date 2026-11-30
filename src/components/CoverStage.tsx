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
          className={`inline-block transition duration-500 ease-spring ${
            word.start <= elapsed ? "translate-y-0 opacity-100" : "translate-y-[0.3em] opacity-0"
          }`}
        >
          {word.text}&nbsp;
        </span>
      ))}
    </p>
  );
}

const FACE = "absolute inset-0 overflow-hidden rounded-[1.25rem] backface-hidden";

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

  // When the DJ starts speaking, turn back to the cover: the captions are on that side.
  // Adjusted during render rather than in an effect, so the flip happens in the same frame.
  const [wasSpeaking, setWasSpeaking] = useState(false);
  if (Boolean(speaking) !== wasSpeaking) {
    setWasSpeaking(Boolean(speaking));
    if (speaking) setFlippedId(null);
  }
  const facts = useTrackFacts(track, language);
  const flip = () => setFlippedId(flipped ? null : track.id);

  return (
    // Clicking anywhere on the square flips it too; the button is there to show it can be flipped
    <div onClick={flip} className="@container relative aspect-square w-full cursor-pointer perspective-distant">
      <div
        className={`absolute inset-0 transition-transform duration-1000 ease-spring transform-3d ${
          flipped ? "rotate-y-180" : ""
        }`}
      >
        <div className={`${FACE} bg-neutral-900`}>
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
              className={`absolute inset-0 size-full origin-bottom-right object-cover transition-all duration-1000 ease-spring ${
                speaking ? "-translate-x-[4cqw] -translate-y-[4cqw] scale-[0.22] rounded-[12cqw]" : ""
              }`}
            />
          )}
        </div>
        <div className={`${FACE} rotate-y-180 bg-surface`}>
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
        className="absolute top-[4cqw] right-[4cqw] text-white drop-shadow transition duration-300 ease-spring hover:scale-110"
      >
        <FlipIcon className="size-[8cqw]" />
      </button>
    </div>
  );
}
