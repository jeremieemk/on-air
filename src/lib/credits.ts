// Optional extra context for the commentary: exact credits from Discogs and MusicBrainz.
// Each lookup is best-effort with a short timeout; the commentary never waits on them for long.

import { cleanTitle, type SongKey } from "./track";

const TIMEOUT_MS = 5000;
// Discogs and MusicBrainz require an identifying User-Agent with a contact
const USER_AGENT =
  "SpotifyLinerNotes/2.0 ( https://github.com/jeremieemk/spotify-liner-notes )";

type Credit = { role: string; name: string };

const groupByRole = (credits: Credit[]) => {
  const roles = new Map<string, Set<string>>();
  for (const { role, name } of credits) {
    if (!role || !name) continue;
    if (!roles.has(role)) roles.set(role, new Set());
    roles.get(role)!.add(name);
  }
  return [...roles].map(([role, names]) => `${role}: ${[...names].join(", ")}`);
};

type DiscogsArtist = { name: string; anv?: string; role: string };
type DiscogsRelease = {
  year?: number;
  labels?: { name: string }[];
  extraartists?: DiscogsArtist[];
  tracklist?: { title: string; extraartists?: DiscogsArtist[] }[];
};

async function discogsCredits(track: SongKey): Promise<string[]> {
  const token = process.env.DISCOGS_API_KEY?.trim();
  if (!token) return [];
  const headers = { Authorization: `Discogs token=${token}`, "User-Agent": USER_AGENT };
  const title = cleanTitle(track.title);

  const search = await fetch(
    `https://api.discogs.com/database/search?${new URLSearchParams({
      artist: track.artist,
      track: title,
      type: "release",
    })}`,
    { headers, signal: AbortSignal.timeout(TIMEOUT_MS) }
  ).then((r) => r.json());

  // The most-wanted release is usually the best documented one
  const best = (search.results ?? []).sort(
    (a: { community?: { want?: number } }, b: { community?: { want?: number } }) =>
      (b.community?.want ?? 0) - (a.community?.want ?? 0)
  )[0];
  if (!best) return [];

  const release: DiscogsRelease = await fetch(
    `https://api.discogs.com/releases/${best.id}`,
    { headers, signal: AbortSignal.timeout(TIMEOUT_MS) }
  ).then((r) => r.json());

  const trackEntry = release.tracklist?.find(
    (t) => cleanTitle(t.title).toLowerCase() === title.toLowerCase()
  );
  const credits = [...(release.extraartists ?? []), ...(trackEntry?.extraartists ?? [])]
    // Release-level credits often apply to specific tracks only; keep them all, the model sorts it out
    .map((a) => ({ role: a.role, name: a.anv || a.name }));

  const lines = groupByRole(credits);
  if (release.labels?.length) lines.unshift(`Label: ${release.labels[0].name}`);
  if (release.year) lines.unshift(`Release year: ${release.year}`);
  return lines;
}

type MusicBrainzRelation = {
  type: string;
  artist?: { name: string };
  attributes?: string[];
  work?: { relations?: MusicBrainzRelation[] };
};

async function musicBrainzCredits(track: SongKey): Promise<string[]> {
  const headers = { "User-Agent": USER_AGENT, Accept: "application/json" };
  const query = `recording:"${cleanTitle(track.title)}" AND artist:"${track.artist}"`;

  const search = await fetch(
    `https://musicbrainz.org/ws/2/recording/?query=${encodeURIComponent(query)}&limit=10`,
    { headers, signal: AbortSignal.timeout(TIMEOUT_MS) }
  ).then((r) => r.json());

  const recordings: { id: string; disambiguation?: string }[] = search.recordings ?? [];
  const chosen =
    recordings.find((r) => !(r.disambiguation ?? "").toLowerCase().includes("live")) ??
    recordings[0];
  if (!chosen) return [];

  const recording: { relations?: MusicBrainzRelation[] } = await fetch(
    `https://musicbrainz.org/ws/2/recording/${chosen.id}?inc=artist-rels+work-rels+work-level-rels`,
    { headers, signal: AbortSignal.timeout(TIMEOUT_MS) }
  ).then((r) => r.json());

  const credits: Credit[] = [];
  for (const rel of recording.relations ?? []) {
    if (rel.artist) {
      const detail = rel.attributes?.length ? ` (${rel.attributes.join(", ")})` : "";
      credits.push({ role: rel.type + detail, name: rel.artist.name });
    }
    // Songwriting credits live on the work (composer, lyricist...)
    for (const workRel of rel.work?.relations ?? []) {
      if (workRel.artist) credits.push({ role: workRel.type, name: workRel.artist.name });
    }
  }
  return groupByRole(credits);
}

const settle = (p: Promise<string[]>) => p.catch(() => [] as string[]);

export async function getCredits(track: SongKey) {
  const [discogs, musicBrainz] = await Promise.all([
    settle(discogsCredits(track)),
    settle(musicBrainzCredits(track)),
  ]);
  return { discogs, musicBrainz };
}
