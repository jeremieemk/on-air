import type { Word } from "@/lib/voice";

// Live captions: words already said are shown, the rest stays hidden until the voice gets there
function Captions({ words, elapsed }: { words: Word[]; elapsed: number }) {
  return (
    // Sized from the artwork square (container query units) so a full commentary always fits
    <p className="leading-snug font-medium" style={{ fontSize: "4.4cqw" }}>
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
        <div className="absolute inset-0 p-[6cqw]">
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
