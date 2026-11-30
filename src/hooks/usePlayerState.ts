"use client";

import { useEffect, useState } from "react";
import * as spotify from "@/lib/spotify";

const POLL_MS = 1000;

// What Spotify is playing, checked every second
export function usePlayerState() {
  const [state, setState] = useState<spotify.PlayerState>({
    track: null,
    progressMs: 0,
    isPlaying: false,
    volumePercent: null,
    supportsVolume: false,
  });
  const [loggedOut, setLoggedOut] = useState(false);

  useEffect(() => {
    let stopped = false;
    const poll = async () => {
      try {
        const next = await spotify.getPlayerState();
        if (stopped) return;
        // Keep the same track object while the song doesn't change, so effects keyed on it don't re-run
        setState((prev) => ({ ...next, track: prev.track?.id === next.track?.id ? prev.track : next.track }));
      } catch (error) {
        if (error instanceof spotify.NotLoggedInError) setLoggedOut(true);
        else console.error(error);
      }
    };
    poll();
    const interval = setInterval(poll, POLL_MS);
    return () => {
      stopped = true;
      clearInterval(interval);
    };
  }, []);

  return { ...state, loggedOut };
}
