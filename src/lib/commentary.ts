import { cacheLife } from "next/cache";
import { getCredits } from "./credits";
import type { SongKey } from "./track";

export type Commentary = {
  script: string;
  sources: { title: string; url: string }[];
};

const SYSTEM_PROMPT = `You are the host of a late-night music radio show, known for deep knowledge and warm storytelling.
A song has just finished playing. You speak right after it, telling the listener about what they just heard.`;

const buildPrompt = (track: SongKey, credits: { discogs: string[]; musicBrainz: string[] }) => {
  let prompt = `The song that just played: "${track.title}" by ${track.artist}, from the release "${track.album}".

Write what you say on air, between 60 and 90 words.
- Open by naming the song and artist naturally, the way a DJ back-announces a track.
- Then tell one or two things worth knowing: how it was recorded, who played on it, the story behind it, what the lyrics are about, or where the artist comes from. Prefer a specific, surprising fact over a general description.
- Only state facts you found in your sources. If you can't find anything reliable about this song, talk about the artist instead, and keep it short.
- No filler like "stay tuned" or "coming up next", no questions to the listener.
- Plain spoken text only: no markdown, no lists, no citation markers, no stage directions. Write numbers and years the way they are said aloud.`;

  const lines = [
    ...credits.discogs.map((l) => `Discogs: ${l}`),
    ...credits.musicBrainz.map((l) => `MusicBrainz: ${l}`),
  ];
  if (lines.length) {
    prompt += `

Credits found in music databases (they may describe a different version of the song, so only use what fits):
${lines.join("\n")}`;
  }
  return prompt;
};

// Cached per track, so a song heard twice costs nothing the second time
export async function getCommentary(track: SongKey): Promise<Commentary> {
  "use cache";
  cacheLife("weeks");

  const credits = await getCredits(track);

  const response = await fetch("https://api.perplexity.ai/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.PERPLEXITY_API_KEY}`,
    },
    body: JSON.stringify({
      model: "sonar",
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: buildPrompt(track, credits) },
      ],
      temperature: 0.4,
    }),
    signal: AbortSignal.timeout(30_000),
  });

  if (!response.ok) {
    throw new Error(`Perplexity error ${response.status}: ${await response.text()}`);
  }

  const data = await response.json();
  const script: string = (data.choices?.[0]?.message?.content ?? "")
    .replace(/\[\d+\]/g, "")
    .replace(/[*_#]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!script) throw new Error("Perplexity returned an empty commentary");

  const sources = (data.search_results ?? [])
    .slice(0, 5)
    .map((s: { title: string; url: string }) => ({ title: s.title, url: s.url }));

  return { script, sources };
}
