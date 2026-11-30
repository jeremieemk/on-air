"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

// Tiny silent WAV, played on a click so the browser lets us play audio later without one
const SILENCE =
  "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";

// Plays the DJ's voice and reports how far into it we are, to show the words as they are said
export function useVoicePlayer() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const onEndRef = useRef<(() => void) | null>(null);
  // What is being spoken about (a track id), null when silent
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [elapsed, setElapsed] = useState(0);

  // Must be called from a click: browsers only allow audio that started from a user gesture
  const unlock = useCallback(() => {
    audioRef.current ??= new Audio();
    audioRef.current.src = SILENCE;
    audioRef.current.play().catch(() => {});
  }, []);

  const finish = useCallback(() => {
    const audio = audioRef.current;
    if (audio) audio.onended = audio.onerror = null;
    const onEnd = onEndRef.current;
    onEndRef.current = null;
    setPlayingId(null);
    onEnd?.();
  }, []);

  const play = useCallback(
    (id: string, url: string, onEnd: () => void) => {
      const audio = audioRef.current;
      if (!audio || onEndRef.current) return false;
      onEndRef.current = onEnd;
      audio.onended = audio.onerror = finish;
      audio.src = url;
      setElapsed(0);
      setPlayingId(id);
      audio.play().catch((error) => {
        console.error("Could not play the commentary:", error);
        finish();
      });
      return true;
    },
    [finish]
  );

  // Stop early; the end callback still runs so the music is put back as it was
  const stop = useCallback(() => {
    audioRef.current?.pause();
    if (onEndRef.current) finish();
  }, [finish]);

  const setVolume = useCallback((volume: number) => {
    if (audioRef.current) audioRef.current.volume = Math.min(1, Math.max(0, volume));
  }, []);

  // Follow the voice frame by frame while it plays
  useEffect(() => {
    const audio = audioRef.current;
    if (!playingId || !audio) return;
    let frame = requestAnimationFrame(function tick() {
      setElapsed(audio.currentTime);
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [playingId]);

  return useMemo(
    () => ({ unlock, play, stop, setVolume, playingId, elapsed }),
    [unlock, play, stop, setVolume, playingId, elapsed]
  );
}
