import { ElevenLabsClient } from "@elevenlabs/elevenlabs-js";
import { LANGUAGES } from "@/lib/settings";
import { toWords, type Voice } from "@/lib/voice";

export const maxDuration = 60;

// George: "Warm, Captivating Storyteller"
const VOICE_ID = process.env.ELEVENLABS_VOICE_ID ?? "JBFqnCBsd6RMkjVDRZzb";
const MODEL_ID = "eleven_v4";

const elevenlabs = new ElevenLabsClient({ apiKey: process.env.ELEVENLABS_API_KEY });

export async function POST(request: Request) {
  const { text, language = "en" } = await request.json();
  if (typeof text !== "string" || !text.trim() || text.length > 2000) {
    return Response.json({ error: "Missing or invalid text" }, { status: 400 });
  }
  if (!(language in LANGUAGES)) {
    return Response.json({ error: "Unknown language" }, { status: 400 });
  }

  try {
    // Audio plus the timing of every character, so the transcript can follow the voice
    const result = await elevenlabs.textToSpeech.convertWithTimestamps(VOICE_ID, {
      text,
      modelId: MODEL_ID,
      // Tells the voice which language it's reading, for the right pronunciation
      languageCode: language,
      outputFormat: "mp3_44100_128",
    });
    const alignment = result.alignment;
    const words = alignment
      ? toWords(alignment.characters, alignment.characterStartTimesSeconds)
      : [];
    const duration = alignment?.characterEndTimesSeconds.at(-1) ?? 0;
    return Response.json({ audioBase64: result.audioBase64, words, duration } satisfies Voice);
  } catch (error) {
    console.error("ElevenLabs error:", error);
    return Response.json({ error: "Could not generate the voice" }, { status: 502 });
  }
}
