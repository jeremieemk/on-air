"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createDucker } from "@/lib/ducking";
import type { Settings } from "@/lib/settings";
import * as spotify from "@/lib/spotify";
import { useCommentaries } from "./useCommentaries";
import { usePlayerState } from "./usePlayerState";
import { useVoicePlayer } from "./useVoicePlayer";

// Prepare the commentary (research, then voice) only when the song has this much left, so skipped
// songs cost nothing. Research and voice take about 30 seconds, and must be done before the DJ
// starts talking over the end.
const PREPARE_AHEAD_MS = 120_000;
// Talk-over: the commentary ends this long before the song does, so the music comes back up
// and the next song starts clean
const END_MARGIN_MS = 3500;
// The song's position is checked every second, so the start can be up to this late and still fit
const START_TOLERANCE_MS = 2000;
// When talking over isn't possible (the device refuses volume control, or the commentary was ready too late
// to fit), pause the music when this much is left, speak, then go to the next song
const PAUSE_WINDOW_MS = 2500;
// A voice sounds louder than mastered music at the same level, so play it a bit below Spotify's volume
const VOICE_LEVEL = 0.8;

// Playback controls never change, so the same object is passed around
const CONTROLS = {
  play: () => spotify.play(),
  pause: () => spotify.pause(),
  next: () => spotify.next(),
  previous: () => spotify.previous(),
  seek: (ms: number) => spotify.seek(ms).catch(console.error),
};

// How the DJ speaks: over the end of the song (music ducked), or with the music paused before the next song
type Mode = "over" | "pause";

export function useRadio(settings: Settings) {
  const player = usePlayerState();
  const { track, progressMs, isPlaying, volumePercent, supportsVolume } = player;
  const commentaries = useCommentaries(settings);
  const voice = useVoicePlayer();
  const [ducker] = useState(createDucker);

  // Commentaries are off until the listener turns them on (the click also lets the browser play sound)
  const [enabled, setEnabled] = useState(false);
  const spokenRef = useRef(new Set<string>());
  const speakingId = voice.playingId;

  const remainingMs = track ? track.durationMs - progressMs : Infinity;

  // Prepare the commentary in the last stretch of the song
  useEffect(() => {
    if (enabled && track && remainingMs <= PREPARE_AHEAD_MS) commentaries.prepare(track);
  }, [enabled, track, remainingMs, commentaries]);

  // The voice follows Spotify's volume slider, except while the music is ducked under it
  useEffect(() => {
    if (volumePercent !== null && !ducker.isDucked) voice.setVolume((volumePercent / 100) * VOICE_LEVEL);
  }, [volumePercent, ducker, voice]);

  const speak = useCallback(
    async (trackId: string, mode: Mode) => {
      const audioUrl = commentaries.get(trackId)?.audioUrl;
      if (!audioUrl || voice.playingId) return;
      spokenRef.current.add(trackId);
      console.info("[radio] speaking", {
        mode,
        secondsLeftInSong: Math.round(remainingMs / 1000),
        commentarySeconds: Math.round(commentaries.get(trackId)?.duration ?? 0),
      });

      if (mode === "over" && volumePercent !== null) {
        ducker.duck(volumePercent);
        voice.play(trackId, audioUrl, () => ducker.restore());
        return;
      }

      await spotify.pause().catch(console.error);
      voice.play(trackId, audioUrl, () => spotify.next().catch(console.error));
    },
    [commentaries, voice, ducker, volumePercent, remainingMs]
  );

  // Start speaking so the commentary ends just before the song does. If it can't fit any more
  // (or the music can't be ducked), pause at the very end instead, so it never spills onto the next song.
  useEffect(() => {
    if (!enabled || !track || !isPlaying || speakingId || spokenRef.current.has(track.id)) return;
    const duration = commentaries.get(track.id)?.duration;
    if (!duration) return;

    const talkOverAt = duration * 1000 + END_MARGIN_MS;
    const fitsOver = supportsVolume && remainingMs >= talkOverAt - START_TOLERANCE_MS;
    if (fitsOver && remainingMs <= talkOverAt) speak(track.id, "over");
    else if (!fitsOver && remainingMs <= PAUSE_WINDOW_MS) speak(track.id, "pause");
  }, [enabled, track, isPlaying, speakingId, remainingMs, supportsVolume, commentaries, speak]);

  // Must be called from a click: turning commentaries on also lets the browser play sound
  const toggle = useCallback(() => {
    if (enabled) {
      voice.stop();
      setEnabled(false);
    } else {
      voice.unlock();
      setEnabled(true);
    }
  }, [enabled, voice]);

  return {
    track,
    progressMs,
    isPlaying,
    loggedOut: player.loggedOut,
    enabled,
    toggle,
    current: track ? commentaries.get(track.id) : undefined,
    speaking: speakingId ? { trackId: speakingId, elapsed: voice.elapsed, ...commentaries.get(speakingId) } : null,
    // Skip the commentary being spoken; the music is put back as it was
    stopSpeaking: voice.stop,
    controls: CONTROLS,
  };
}
