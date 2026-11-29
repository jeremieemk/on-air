import { ElevenLabsClient } from "@elevenlabs/elevenlabs-js";

export const maxDuration = 60;

// George: "Warm, Captivating Storyteller"
const VOICE_ID = process.env.ELEVENLABS_VOICE_ID ?? "JBFqnCBsd6RMkjVDRZzb";
const MODEL_ID = "eleven_v4";

const elevenlabs = new ElevenLabsClient({ apiKey: process.env.ELEVENLABS_API_KEY });

export async function POST(request: Request) {
  const { text } = await request.json();
  if (typeof text !== "string" || !text.trim() || text.length > 2000) {
    return Response.json({ error: "Missing or invalid text" }, { status: 400 });
  }

  try {
    // Stream the audio through as it is generated instead of buffering the whole file
    const audio = await elevenlabs.textToSpeech.stream(VOICE_ID, {
      text,
      modelId: MODEL_ID,
      outputFormat: "mp3_44100_128",
    });
    return new Response(audio, { headers: { "Content-Type": "audio/mpeg" } });
  } catch (error) {
    console.error("ElevenLabs error:", error);
    return Response.json({ error: "Could not generate the voice" }, { status: 502 });
  }
}
