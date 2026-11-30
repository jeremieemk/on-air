"use client";

import { useLayoutEffect, useRef } from "react";
import type { TrackFacts } from "@/lib/liner-notes";

const PADDING = 8; // cqw
// Text size range, in cqw: everything on the card is sized from it, the year included
const MAX_FONT = 3.8;
const MIN_FONT = 2.4;
// Long credit lists are cut, so the card stays readable
const MAX_NAMES = { writers: 4, producers: 3, musicians: 6 };

type Credit = { name: string; role?: string };

// "Sly Dunbar (drums)" -> name and role, so the role can be shown under the name
const toCredit = (entry: string): Credit => {
  const match = entry.match(/^(.*?)\s*\((.+)\)$/);
  return match ? { name: match[1], role: match[2] } : { name: entry };
};

const list = (names: string[], max: number) =>
  names.length > max ? `${names.slice(0, max).join(", ")} and ${names.length - max} more` : names.join(", ");

// Shrinks the card's text until its content fits the square. Sizes are in container units,
// so once it fits, it keeps fitting at any screen size.
function useFitText(content: unknown) {
  const boxRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const box = boxRef.current;
    const inner = contentRef.current;
    if (!box || !inner) return;

    // The largest size that fits, found by halving the range a few times
    const fit = () => {
      const available = box.clientHeight - 2 * parseFloat(getComputedStyle(box).paddingTop);
      let [low, high] = [MIN_FONT, MAX_FONT];
      for (let i = 0; i < 8; i++) {
        const size = (low + high) / 2;
        box.style.fontSize = `${size}cqw`;
        if (inner.scrollHeight <= available) low = size;
        else high = size;
      }
      box.style.fontSize = `${low}cqw`;
    };

    fit();
    // Text measured with a fallback font fits differently: measure again once the real fonts are in
    let cancelled = false;
    document.fonts.ready.then(() => !cancelled && fit());
    return () => {
      cancelled = true;
    };
  }, [content]);

  return { boxRef, contentRef };
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-[0.25em] text-[0.65em] font-bold tracking-wider text-white/45 uppercase">{label}</p>
      <div className="leading-snug">{children}</div>
    </div>
  );
}

// The back of the cover: what research found about the song, and only that.
// The year is the headline, then where it came from, then who made it.
export function FactsCard({
  facts,
  spotifyYear,
}: {
  // Undefined while loading, null if the lookup failed
  facts: TrackFacts | null | undefined;
  spotifyYear: string | null;
}) {
  const { boxRef, contentRef } = useFitText(facts);

  if (facts === undefined) {
    return <Message className="animate-pulse">Looking up the credits…</Message>;
  }
  if (facts === null) return <Message>Couldn’t look up this song.</Message>;

  const year = facts.year ?? spotifyYear;
  const writers = list(facts.writers, MAX_NAMES.writers);
  const producers = list(facts.producers, MAX_NAMES.producers);
  const musicians = facts.musicians.slice(0, MAX_NAMES.musicians).map(toCredit);
  const hasOrigin = Boolean(facts.label || facts.origin);
  const hasCredits = Boolean(writers || producers || musicians.length);
  if (!year && !hasOrigin && !hasCredits) return <Message>Nothing found about this song.</Message>;

  return (
    <div
      ref={boxRef}
      className="flex h-full flex-col justify-center overflow-hidden"
      style={{ padding: `${PADDING}cqw`, fontSize: `${MAX_FONT}cqw` }}
    >
      <div ref={contentRef}>
        {year && <p className="font-display text-[3.4em] leading-[0.85]">{year}</p>}

        {hasOrigin && (
          <div className="mt-[1em] grid grid-cols-2 gap-x-[1em]">
            {facts.label && <Field label="Label">{facts.label}</Field>}
            {facts.origin && <Field label="From">{facts.origin}</Field>}
          </div>
        )}

        {hasCredits && (
          <div className="mt-[1em] space-y-[0.9em] border-t border-white/10 pt-[1em]">
            {writers && <Field label="Written by">{writers}</Field>}
            {producers && <Field label="Produced by">{producers}</Field>}
            {musicians.length > 0 && (
              <Field label="Musicians">
                <ul className="grid grid-cols-2 gap-x-[1em] gap-y-[0.5em]">
                  {musicians.map((m, i) => (
                    <li key={i}>
                      {m.name}
                      {m.role && <span className="block text-[0.85em] text-white/50">{m.role}</span>}
                    </li>
                  ))}
                </ul>
              </Field>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function Message({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <p className={`flex h-full items-center justify-center p-[7cqw] text-[4cqw] text-white/50 ${className}`}>
      {children}
    </p>
  );
}
