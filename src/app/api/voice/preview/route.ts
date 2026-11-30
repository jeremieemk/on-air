import { isLanguage, isVoice } from "@/lib/settings";
import { getPreview } from "@/lib/speech";

// A short greeting in a voice and language, to hear it before choosing it
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const voice = params.get("voice");
  const language = params.get("language");
  if (!isVoice(voice) || !isLanguage(language)) {
    return Response.json({ error: "Unknown voice or language" }, { status: 400 });
  }

  try {
    const audio = Buffer.from(await getPreview(voice, language), "base64");
    return new Response(audio, {
      headers: { "Content-Type": "audio/mpeg", "Cache-Control": "public, max-age=604800" },
    });
  } catch (error) {
    console.error("Voice preview error:", error);
    return Response.json({ error: "Could not generate the preview" }, { status: 502 });
  }
}
