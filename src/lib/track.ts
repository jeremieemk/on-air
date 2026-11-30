export type Track = {
  id: string;
  title: string;
  artist: string;
  album: string;
  // The album's release year, from Spotify (a reissue's year for remasters)
  year: string | null;
  artUrl: string | null;
  durationMs: number;
};

// The fields that identify a song, used for lookups and as the commentary cache key
export type SongKey = Pick<Track, "id" | "title" | "artist" | "album">;

// "Song (feat. X) - Remastered 2011" -> "Song", for searching databases
export const cleanTitle = (title: string) =>
  title
    .replace(/\s*[([][^)\]]*[)\]]/g, "")
    .replace(/\s+-\s+.*$/, "")
    .trim();
