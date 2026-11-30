import { getLinerNotes } from "@/lib/liner-notes";
import type { SongKey } from "@/lib/track";

export const maxDuration = 120;

export async function POST(request: Request) {
  const track: SongKey = await request.json();
  if (!track?.id || !track.title || !track.artist) {
    return Response.json({ error: "Missing track id, title or artist" }, { status: 400 });
  }

  try {
    // Only pass the fields that identify the song, so they form a stable cache key
    const { id, title, artist, album } = track;
    const { script, sources } = await getLinerNotes({ id, title, artist, album });
    return Response.json({ script, sources });
  } catch (error) {
    console.error("Commentary error:", error);
    return Response.json({ error: "Could not write the commentary" }, { status: 502 });
  }
}
