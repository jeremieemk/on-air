// Lowers Spotify's volume while the DJ talks over the music, then brings it back.
// Spotify applies each volume change with a short lag, so fades are a few steps rather than smooth.

import * as spotify from "./spotify";

// Music level under the voice, as a share of the listener's volume: low enough for the voice
// to sit on top, high enough for the music to stay clearly audible
const DUCK_RATIO = 0.6;
const FADE_STEPS = 4;
const FADE_MS = 1200;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function createDucker() {
  // The listener's volume before ducking; null when the music isn't ducked
  let original: number | null = null;
  // Fades run one after another, so a restore never races a duck still in progress
  let queue = Promise.resolve();

  const fade = (from: number, to: number) => {
    queue = queue.then(async () => {
      for (let step = 1; step <= FADE_STEPS; step++) {
        await spotify.setVolume(from + ((to - from) * step) / FADE_STEPS).catch(console.error);
        if (step < FADE_STEPS) await sleep(FADE_MS / FADE_STEPS);
      }
    });
    return queue;
  };

  // Never leave the music stuck quiet if the tab closes mid-commentary
  const restoreOnExit = () => {
    if (original !== null) spotify.setVolumeOnExit(original);
  };

  return {
    get isDucked() {
      return original !== null;
    },

    duck(volume: number) {
      if (original !== null) return queue;
      original = volume;
      window.addEventListener("pagehide", restoreOnExit);
      return fade(volume, volume * DUCK_RATIO);
    },

    restore() {
      if (original === null) return queue;
      const volume = original;
      original = null;
      window.removeEventListener("pagehide", restoreOnExit);
      return fade(volume * DUCK_RATIO, volume);
    },
  };
}
