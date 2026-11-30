import { isLanguage, isVoice } from "@/lib/settings";
import { speak } from "@/lib/speech";

export const maxDuration = 60;

export async function POST(request: Request) {
  const { text, voice, language } = await request.json();
  if (typeof text !== "string" || !text.trim() || text.length > 2000) {
    return Response.json({ error: "Missing or invalid text" }, { status: 400 });
  }
  if (!isVoice(voice) || !isLanguage(language)) {
    return Response.json({ error: "Unknown voice or language" }, { status: 400 });
  }

  try {
    return Response.json(await speak(text, voice, language));
  } catch (error) {
    console.error("ElevenLabs error:", error);
    return Response.json({ error: "Could not generate the voice" }, { status: 502 });
  }
}
