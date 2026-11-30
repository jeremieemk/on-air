import { getAccessToken, getStoredAccessToken } from "./spotify-auth";
import type { Track } from "./track";

export class NotLoggedInError extends Error {}

async function spotify(path: string, init?: RequestInit) {
  const token = await getAccessToken();
  if (!token) throw new NotLoggedInError();
  const response = await fetch(`https://api.spotify.com/v1${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}` },
  });
  if (response.status === 401) throw new NotLoggedInError();
  return response;
}

export type PlayerState = {
  track: Track | null;
  progressMs: number;
  isPlaying: boolean;
  // Spotify's volume slider, 0-100. Null when the device doesn't report it
  volumePercent: number | null;
  // Whether the app may change the volume on this device (some phones and speakers refuse)
  supportsVolume: boolean;
};

type SpotifyItem = {
  id: string;
  name: string;
  duration_ms: number;
  artists: { name: string }[];
  album: { name: string; release_date?: string; images: { url: string }[] };
};

export async function getPlayerState(): Promise<PlayerState> {
  const response = await spotify("/me/player");
  // 204: nothing is playing on any device
  if (response.status === 204) {
    return { track: null, progressMs: 0, isPlaying: false, volumePercent: null, supportsVolume: false };
  }
  if (!response.ok) throw new Error(`Spotify error ${response.status}`);

  const data = await response.json();
  const item: SpotifyItem | null = data.item;
  const volumePercent: number | null = data.device?.volume_percent ?? null;
  const supportsVolume = Boolean(data.device?.supports_volume) && volumePercent !== null;
  const device = { volumePercent, supportsVolume };
  // Podcasts and ads have no artists; treat them as nothing playing
  if (!item?.artists) return { track: null, progressMs: 0, isPlaying: data.is_playing, ...device };

  return {
    track: {
      id: item.id,
      title: item.name,
      artist: item.artists[0].name,
      album: item.album.name,
      year: item.album.release_date?.slice(0, 4) ?? null,
      artUrl: item.album.images[0]?.url ?? null,
      durationMs: item.duration_ms,
    },
    progressMs: data.progress_ms ?? 0,
    isPlaying: data.is_playing,
    ...device,
  };
}

// Playback control needs Spotify Premium
export const play = () => spotify("/me/player/play", { method: "PUT" });
export const pause = () => spotify("/me/player/pause", { method: "PUT" });
export const next = () => spotify("/me/player/next", { method: "POST" });
export const previous = () => spotify("/me/player/previous", { method: "POST" });
export const seek = (positionMs: number) =>
  spotify(`/me/player/seek?position_ms=${Math.round(positionMs)}`, { method: "PUT" });

export const setVolume = (percent: number) =>
  spotify(`/me/player/volume?volume_percent=${Math.round(percent)}`, { method: "PUT" });

// For when the page is closing: a request the browser still sends after the page is gone
export function setVolumeOnExit(percent: number) {
  const token = getStoredAccessToken();
  if (!token) return;
  fetch(`https://api.spotify.com/v1/me/player/volume?volume_percent=${Math.round(percent)}`, {
    method: "PUT",
    headers: { Authorization: `Bearer ${token}` },
    keepalive: true,
  });
}
