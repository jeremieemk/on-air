import type { Word } from "@/lib/voice";

// The thumbnail takes the bottom-right corner (22% of the square, 4% from the edges);
// the captions stay in the area above it
const CAPTION_AREA = { top: 6, side: 6, bottom: 30 }; // in % of the square (cqw)

// Font size (in cqw) that fits the whole text in the caption area. Each character is about
// 0.5em wide and each line 1.375em tall, so area ≈ characters × 0.5f × 1.375f
function fitFontSize(characters: number) {
  const width = 100 - 2 * CAPTION_AREA.side;
  const height = 100 - CAPTION_AREA.top - CAPTION_AREA.bottom;
  // 0.9: margin for words that don't fill the end of a line
  const size = Math.sqrt((0.9 * width * height) / (characters * 0.5 * 1.375));
  return Math.min(size, 4.6);
}

// Live captions: words already said are shown, the rest stays hidden until the voice gets there
function Captions({ words, elapsed }: { words: Word[]; elapsed: number }) {
  const characters = words.reduce((n, w) => n + w.text.length + 1, 0);
  return (
    // Sized from the artwork square (container query units) so the full commentary always fits
    <p className="leading-snug font-medium" style={{ fontSize: `${fitFontSize(characters)}cqw` }}>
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

// The cover art square. While the DJ speaks, the cover shrinks to the bottom-right corner
// and the captions take its place.
export function CoverStage({
  artUrl,
  speaking,
}: {
  artUrl: string | null;
  speaking: { words?: Word[]; elapsed: number } | null;
}) {
  return (
    <div className="@container relative aspect-square w-full overflow-hidden rounded-lg bg-neutral-900">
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
      {artUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={artUrl}
          alt=""
          className={`absolute inset-0 size-full origin-bottom-right object-cover transition-all duration-700 ease-in-out ${
            speaking ? "-translate-x-[4cqw] -translate-y-[4cqw] scale-[0.22] rounded-[12cqw]" : ""
          }`}
        />
      )}
    </div>
  );
}
