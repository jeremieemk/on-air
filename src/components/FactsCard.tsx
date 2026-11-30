import type { TrackFacts } from "@/lib/liner-notes";
import { fitFontSize } from "@/lib/fit-text";

const PADDING = 7; // cqw
// Long credit lists are cut, so the card stays readable
const MAX_NAMES = { writers: 4, producers: 3, musicians: 6 };
// A row's label takes about this many characters of its first line
const LABEL_CHARACTERS = 14;

const list = (names: string[], max: number) =>
  names.length > max ? `${names.slice(0, max).join(", ")} and ${names.length - max} more` : names.join(", ");

function rows(facts: TrackFacts, spotifyYear: string | null): [string, string][] {
  const all: [string, string | undefined][] = [
    ["Released", facts.year ?? spotifyYear ?? undefined],
    ["Label", facts.label ?? undefined],
    ["From", facts.origin ?? undefined],
    ["Written by", list(facts.writers, MAX_NAMES.writers)],
    ["Produced by", list(facts.producers, MAX_NAMES.producers)],
    ["Musicians", list(facts.musicians, MAX_NAMES.musicians)],
  ];
  return all.filter((row): row is [string, string] => Boolean(row[1]));
}

// The back of the cover: what research found about the song, and only that
export function FactsCard({
  facts,
  spotifyYear,
}: {
  // Undefined while loading, null if the lookup failed
  facts: TrackFacts | null | undefined;
  spotifyYear: string | null;
}) {
  if (facts === undefined) {
    return <Message className="animate-pulse">Looking up the credits…</Message>;
  }

  if (facts === null) return <Message>Couldn’t look up this song.</Message>;

  const found = rows(facts, spotifyYear);
  if (!found.length) return <Message>Nothing found about this song.</Message>;

  const characters = found.reduce((n, [, value]) => n + value.length + LABEL_CHARACTERS, 0);
  const side = 100 - 2 * PADDING;
  const fontSize = fitFontSize(characters, { width: side, height: side }, 4.4);

  return (
    <dl
      className="grid h-full grid-cols-[auto_1fr] content-center gap-x-[1.2em] gap-y-[0.7em] leading-snug"
      style={{ padding: `${PADDING}cqw`, fontSize: `${fontSize}cqw` }}
    >
      {found.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="pt-[0.25em] text-[0.7em] tracking-wider text-neutral-500 uppercase">{label}</dt>
          <dd className="text-neutral-100">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Message({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <p className={`flex h-full items-center justify-center p-[7cqw] text-[4cqw] text-neutral-500 ${className}`}>
      {children}
    </p>
  );
}
