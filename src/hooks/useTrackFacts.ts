"use client";

import { useEffect, useRef, useState } from "react";
import type { TrackFacts } from "@/lib/liner-notes";
import type { Language } from "@/lib/settings";
import type { Track } from "@/lib/track";

// Songs skipped within this time aren't looked up, so flicking through tracks costs nothing
const SETTLE_MS = 2000;

const fetchFacts = ({ id, title, artist, album }: Track, language: Language): Promise<TrackFacts | null> =>
  fetch("/api/facts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id, title, artist, album, language }),
  })
    .then((res) => (res.ok ? res.json() : null))
    .catch(() => null);

// The facts about the song playing, looked up as soon as it starts, so the back of the cover is
// ready when it's flipped. Undefined while loading, null if the lookup failed.
// The language only matters because the same lookup writes the commentary, and is cached with it.
export function useTrackFacts(track: Track | null, language: Language) {
  const [facts, setFacts] = useState<Record<string, TrackFacts | null>>({});
  const requestedRef = useRef(new Set<string>());

  useEffect(() => {
    // Facts are the same in every language: one lookup per song is enough
    if (!track || requestedRef.current.has(track.id)) return;
    const timer = setTimeout(() => {
      requestedRef.current.add(track.id);
      fetchFacts(track, language).then((result) => setFacts((all) => ({ ...all, [track.id]: result })));
    }, SETTLE_MS);
    return () => clearTimeout(timer);
  }, [track, language]);

  return track ? facts[track.id] : undefined;
}
