// One Perplexity call per song: it researches the song on the web, then writes the DJ's commentary
// and the facts shown on the back of the cover, so both come from the same sources.

import { cacheLife } from "next/cache";
import { LANGUAGES, type Language } from "./settings";
import type { SongKey } from "./track";

const MODEL = "sonar";

export type TrackFacts = {
  year: string | null;
  label: string | null;
  // Where the artist was born or formed
  origin: string | null;
  writers: string[];
  producers: string[];
  // "Name (instrument)"
  musicians: string[];
};

export type Commentary = {
  script: string;
  sources: { title: string; url: string }[];
};

export type LinerNotes = Commentary & { facts: TrackFacts };

const SYSTEM_PROMPT = `You are the host of a late-night music radio show, known for deep knowledge and warm storytelling.
A song has just finished playing. You speak right after it, telling the listener about what they just heard.
Research the song on the web before writing. Never state anything your sources don't support.`;

const buildPrompt = (track: SongKey, language: Language) => `The song that just played: "${track.title}" by ${track.artist}, from the release "${track.album}".

Give two things.

1. script: what you say on air, in ${LANGUAGES[language]}, between 60 and 90 words.
- Open by naming the song and artist naturally, the way a DJ back-announces a track.
- Then tell one or two things worth knowing: how it was recorded, who played on it, the story behind it, what the lyrics are about, or where the artist comes from. Prefer a specific, surprising fact over a general description.
- The listener has just heard the song, so don't describe how it sounds: no adjectives about the music, its mood or its groove. Add context they couldn't get from listening.
- If you can't find anything reliable about this song, talk about the artist instead, and keep it short.
- No filler like "stay tuned" or "coming up next", no questions to the listener.
- Plain spoken text only: no markdown, no lists, no citation markers like [1], no stage directions. Write numbers and years the way they are said aloud.

2. facts: the song's credits, for a liner-notes card, always in English. Only what your sources confirm for this recording; use an empty string or an empty list for anything you didn't find, never a guess.
- year: the year this recording was first released (not a reissue or remaster).
- label: the label of that first release.
- origin: the city and country where the artist was born, or where the band formed.
- writers: the songwriters.
- producers: the producers of this recording.
- musicians: who played on this recording, as "Name (instrument)", at most 6, the main ones first.`;

const names = { type: "array", items: { type: "string" } };
const SCHEMA = {
  type: "object",
  properties: {
    script: { type: "string" },
    facts: {
      type: "object",
      properties: {
        year: { type: "string" },
        label: { type: "string" },
        origin: { type: "string" },
        writers: names,
        producers: names,
        musicians: names,
      },
      required: ["year", "label", "origin", "writers", "producers", "musicians"],
    },
  },
  required: ["script", "facts"],
};

// The facts as Perplexity returns them: empty strings mean "not found"
type RawFacts = Record<"year" | "label" | "origin", string> & Record<"writers" | "producers" | "musicians", string[]>;

// Empty strings mean "not found"
const orNull = (value: string) => value.trim() || null;

// Cached per track and language, so a song heard twice costs nothing the second time
export async function getLinerNotes(track: SongKey, language: Language): Promise<LinerNotes> {
  "use cache";
  cacheLife("weeks");

  const response = await fetch("https://api.perplexity.ai/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.PERPLEXITY_API_KEY}`,
    },
    body: JSON.stringify({
      model: MODEL,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: buildPrompt(track, language) },
      ],
      response_format: { type: "json_schema", json_schema: { schema: SCHEMA } },
      temperature: 0.4,
    }),
    signal: AbortSignal.timeout(60_000),
  });
  if (!response.ok) {
    throw new Error(`Perplexity error ${response.status}: ${await response.text()}`);
  }

  const data = await response.json();
  const notes: { script?: string; facts?: Partial<RawFacts> } = JSON.parse(
    data.choices?.[0]?.message?.content ?? "{}"
  );
  const script = (notes.script ?? "")
    .replace(/\[\d+\]/g, "")
    .replace(/[*_#]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!script) throw new Error("Perplexity returned an empty commentary");

  const facts = notes.facts ?? {};
  return {
    script,
    facts: {
      year: orNull(facts.year ?? ""),
      label: orNull(facts.label ?? ""),
      origin: orNull(facts.origin ?? ""),
      writers: facts.writers ?? [],
      producers: facts.producers ?? [],
      musicians: facts.musicians ?? [],
    },
    sources: (data.search_results ?? [])
      .slice(0, 5)
      .map((s: { title: string; url: string }) => ({ title: s.title, url: s.url })),
  };
}
