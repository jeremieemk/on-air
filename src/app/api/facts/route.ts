import { getLinerNotes } from "@/lib/liner-notes";
import { LANGUAGES, type Language } from "@/lib/settings";
import type { SongKey } from "@/lib/track";

export const maxDuration = 120;

export async function POST(request: Request) {
  const { language = "en", ...track }: SongKey & { language?: Language } = await request.json();
  if (!track?.id || !track.title || !track.artist) {
    return Response.json({ error: "Missing track id, title or artist" }, { status: 400 });
  }
  if (!(language in LANGUAGES)) {
    return Response.json({ error: "Unknown language" }, { status: 400 });
  }

  try {
    // Same lookup as the commentary (and the same cache), so the card and the DJ agree
    const { id, title, artist, album } = track;
    const { facts } = await getLinerNotes({ id, title, artist, album }, language);
    return Response.json(facts);
  } catch (error) {
    console.error("Facts error:", error);
    return Response.json({ error: "Could not look up the song" }, { status: 502 });
  }
}
