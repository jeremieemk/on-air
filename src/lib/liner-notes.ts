// One Claude call per song: it researches the song on the web, then writes the DJ's commentary
// and the facts shown on the back of the cover, so both come from the same sources.

import Anthropic from "@anthropic-ai/sdk";
import { cacheLife } from "next/cache";
import { LANGUAGES, type Language } from "./settings";
import type { SongKey } from "./track";

const MODEL = "claude-sonnet-5-5";
// Each search adds a few seconds; a few are enough for one song
const MAX_SEARCHES = 4;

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
- Plain spoken text only: no markdown, no lists, no citation markers, no stage directions. Write numbers and years the way they are said aloud.

2. facts: the song's credits, for a liner-notes card, always in English. Only what your sources confirm for this recording; use null or an empty list for anything you didn't find, never a guess.
- year: the year this recording was first released (not a reissue or remaster).
- label: the label of that first release.
- origin: the city and country where the artist was born, or where the band formed.
- writers: the songwriters.
- producers: the producers of this recording.
- musicians: who played on this recording, as "Name (instrument)", at most 6, the main ones first.`;

const nullableString = { anyOf: [{ type: "string" }, { type: "null" }] };
const names = { type: "array", items: { type: "string" } };
const SCHEMA = {
  type: "object",
  properties: {
    script: { type: "string" },
    facts: {
      type: "object",
      properties: {
        year: nullableString,
        label: nullableString,
        origin: nullableString,
        writers: names,
        producers: names,
        musicians: names,
      },
      required: ["year", "label", "origin", "writers", "producers", "musicians"],
      additionalProperties: false,
    },
  },
  required: ["script", "facts"],
  additionalProperties: false,
};

const client = new Anthropic();

// Cached per track and language, so a song heard twice costs nothing the second time
export async function getLinerNotes(track: SongKey, language: Language): Promise<LinerNotes> {
  "use cache";
  cacheLife("weeks");

  const messages: Anthropic.MessageParam[] = [{ role: "user", content: buildPrompt(track, language) }];
  const sources = new Map<string, string>();

  // A long research turn can pause midway; sending it back lets Claude carry on where it stopped
  for (let turn = 0; turn < 3; turn++) {
    const response = await client.messages.create(
      {
        model: MODEL,
        max_tokens: 4000,
        system: SYSTEM_PROMPT,
        messages,
        tools: [{ type: "web_search_20260318", name: "web_search", max_uses: MAX_SEARCHES }],
        output_config: { format: { type: "json_schema", schema: SCHEMA } },
      },
      { timeout: 90_000 }
    );

    for (const block of response.content) {
      if (block.type === "web_search_tool_result" && Array.isArray(block.content)) {
        for (const result of block.content) sources.set(result.url, result.title);
      }
    }

    if (response.stop_reason === "pause_turn") {
      messages.push({ role: "assistant", content: response.content });
      continue;
    }

    const text = response.content.findLast((block) => block.type === "text")?.text;
    if (!text) throw new Error(`Claude returned no liner notes (${response.stop_reason})`);
    const notes: { script: string; facts: TrackFacts } = JSON.parse(text);
    const script = notes.script.replace(/\s+/g, " ").trim();
    if (!script) throw new Error("Claude returned an empty commentary");

    return {
      script,
      facts: notes.facts,
      sources: [...sources].slice(0, 5).map(([url, title]) => ({ title, url })),
    };
  }
  throw new Error("Claude didn't finish researching the song");
}
