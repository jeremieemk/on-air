"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Voice, Word } from "@/lib/voice";
import type { Commentary } from "@/lib/commentary";
import * as spotify from "@/lib/spotify";
import type { Track } from "@/lib/track";

const POLL_MS = 1000;
// Start speaking when the song has this much left, so the next song never starts first
const END_WINDOW_MS = 2500;
// If the song changes this close to its end, it finished on its own (we missed the window), rather than being skipped
const NATURAL_END_MS = 8000;
// Record the voice only when the song has this much left, so skipped songs cost no ElevenLabs credits.
// Recording takes about 8 seconds, so this leaves plenty of margin.
const VOICE_AHEAD_MS = 45_000;
const MAX_CACHED = 20;
// A voice sounds louder than mastered music at the same level, so play it a bit below Spotify's volume
const VOICE_LEVEL = 0.8;

// writing: researching the song; written: script ready, voice not recorded yet; voicing: recording the voice
export type CommentaryStatus = "writing" | "written" | "voicing" | "ready" | "error";

export type Prepared = {
  status: CommentaryStatus;
  commentary?: Commentary;
  audioUrl?: string;
  words?: Word[];
};

// What to do with Spotify once the commentary has been spoken
type After = "next" | "resume";

// Tiny silent WAV, played on the first click so the browser lets us play audio later without a click
const SILENCE =
  "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";

// Keep only the most recent commentaries in memory
function keepRecent(all: Record<string, Prepared>) {
  const ids = Object.keys(all);
  if (ids.length <= MAX_CACHED) return all;
  const kept = { ...all };
  for (const id of ids.slice(0, ids.length - MAX_CACHED)) {
    if (kept[id].audioUrl) URL.revokeObjectURL(kept[id].audioUrl);
    delete kept[id];
  }
  return kept;
}

export function useRadio() {
  const [track, setTrack] = useState<Track | null>(null);
  const [progressMs, setProgressMs] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [loggedOut, setLoggedOut] = useState(false);
  const [onAir, setOnAir] = useState(false);
  const [prepared, setPrepared] = useState<Record<string, Prepared>>({});
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [lastSpokenId, setLastSpokenId] = useState<string | null>(null);
  // Seconds into the commentary being spoken, to show the words as they are said
  const [elapsed, setElapsed] = useState(0);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const finishRef = useRef<(() => void) | null>(null);
  // Songs whose commentary is being prepared right now
  const requestedRef = useRef(new Set<string>());
  const spokenRef = useRef(new Set<string>());
  const preparedRef = useRef(prepared);
  useEffect(() => {
    preparedRef.current = prepared;
  }, [prepared]);

  // 1. Watch what Spotify is playing
  useEffect(() => {
    let stopped = false;
    const poll = async () => {
      try {
        const state = await spotify.getPlayerState();
        if (stopped) return;
        setTrack((prev) => (prev?.id === state.track?.id ? prev : state.track));
        // Match the commentary to Spotify's volume slider, live
        if (audioRef.current && state.volumePercent !== null) {
          audioRef.current.volume = (state.volumePercent / 100) * VOICE_LEVEL;
        }
        setProgressMs(state.progressMs);
        setIsPlaying(state.isPlaying);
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

  const update = useCallback((id: string, p: Prepared) => {
    // Keep the ref in step right away, so speak() can use a voice that was just recorded
    preparedRef.current = { ...preparedRef.current, [id]: p };
    setPrepared((all) => keepRecent({ ...all, [id]: p }));
  }, []);

  // 2. As soon as a song starts, research it and write the script (cheap)
  useEffect(() => {
    if (!onAir || !track || requestedRef.current.has(track.id)) return;
    // Already prepared (failed ones are retried when the song comes back)
    const existing = preparedRef.current[track.id];
    if (existing && existing.status !== "error") return;
    requestedRef.current.add(track.id);
    const { id, title, artist, album } = track;

    (async () => {
      try {
        update(id, { status: "writing" });
        const res = await fetch("/api/commentary", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id, title, artist, album }),
        });
        if (!res.ok) throw new Error((await res.json()).error);
        const commentary: Commentary = await res.json();
        update(id, { status: "written", commentary });
      } catch (error) {
        console.error("Commentary failed:", error);
        update(id, { status: "error" });
      } finally {
        requestedRef.current.delete(id);
      }
    })();
  }, [onAir, track, update]);

  // 3. Record the voice (ElevenLabs credits), only once we know it will be heard
  const recordVoice = useCallback(
    async (id: string) => {
      const prepared = preparedRef.current[id];
      if (prepared?.status !== "written" || !prepared.commentary) return;
      const { commentary } = prepared;
      update(id, { status: "voicing", commentary });
      try {
        const voice = await fetch("/api/voice", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: commentary.script }),
        });
        if (!voice.ok) throw new Error((await voice.json()).error);
        const { audioBase64, words }: Voice = await voice.json();
        const bytes = Uint8Array.from(atob(audioBase64), (c) => c.charCodeAt(0));
        const audioUrl = URL.createObjectURL(new Blob([bytes], { type: "audio/mpeg" }));
        update(id, { status: "ready", commentary, audioUrl, words });
      } catch (error) {
        console.error("Voice failed:", error);
        update(id, { status: "error", commentary });
      }
    },
    [update]
  );

  // Near the end of the song, record the voice so it's ready when the song finishes
  useEffect(() => {
    if (!onAir || !track) return;
    if (track.durationMs - progressMs <= VOICE_AHEAD_MS) recordVoice(track.id);
  }, [onAir, track, progressMs, recordVoice]);

  // 4. Speak: pause Spotify, play the commentary, then move on
  const speak = useCallback(async (trackId: string, after: After) => {
    const audioUrl = preparedRef.current[trackId]?.audioUrl;
    const audio = audioRef.current;
    // Already on air with another commentary
    if (!audioUrl || !audio || finishRef.current) return;

    spokenRef.current.add(trackId);
    setSpeakingId(trackId);
    setLastSpokenId(trackId);
    setElapsed(0);
    await spotify.pause().catch(console.error);

    const done = () => {
      audio.onended = audio.onerror = null;
      finishRef.current = null;
      setSpeakingId(null);
      (after === "next" ? spotify.next() : spotify.play()).catch(console.error);
    };
    finishRef.current = done;
    audio.onended = audio.onerror = done;
    audio.src = audioUrl;
    audio.play().catch((error) => {
      console.error("Could not play the commentary:", error);
      done();
    });
  }, []);

  // Follow the voice frame by frame while it speaks
  useEffect(() => {
    const audio = audioRef.current;
    if (!speakingId || !audio) return;
    let frame = requestAnimationFrame(function tick() {
      setElapsed(audio.currentTime);
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [speakingId]);

  const stopSpeaking = useCallback(() => {
    audioRef.current?.pause();
    finishRef.current?.();
  }, []);

  // Trigger at the end of the song
  useEffect(() => {
    if (!onAir || !track || !isPlaying || speakingId) return;
    const nearEnd = track.durationMs - progressMs <= END_WINDOW_MS;
    if (nearEnd && preparedRef.current[track.id]?.status === "ready" && !spokenRef.current.has(track.id)) {
      speak(track.id, "next");
    }
  }, [onAir, track, progressMs, isPlaying, speakingId, speak]);

  // If a song ended before we caught it (slow poll, commentary not ready in time), speak about it once the next one starts
  const lastRef = useRef<{ track: Track; progressMs: number } | null>(null);
  useEffect(() => {
    const last = lastRef.current;
    lastRef.current = track ? { track, progressMs } : null;
    if (!onAir || !last || !track || last.track.id === track.id || speakingId) return;

    const endedNaturally = last.track.durationMs - last.progressMs <= NATURAL_END_MS;
    if (endedNaturally && !spokenRef.current.has(last.track.id)) {
      // Resume the new song afterwards instead of skipping it
      speak(last.track.id, "resume");
    }
  }, [onAir, track, progressMs, speakingId, speak]);

  // Must be called from a click: browsers only allow audio that started from a user gesture
  const goOnAir = useCallback(() => {
    audioRef.current ??= new Audio();
    audioRef.current.src = SILENCE;
    audioRef.current.play().catch(() => {});
    setOnAir(true);
  }, []);

  return {
    track,
    progressMs,
    isPlaying,
    loggedOut,
    onAir,
    goOnAir,
    current: track ? prepared[track.id] : undefined,
    speaking: speakingId ? { trackId: speakingId, elapsed, ...prepared[speakingId] } : null,
    // The last commentary heard, for reading it again
    lastSpoken: lastSpokenId ? { trackId: lastSpokenId, ...prepared[lastSpokenId] } : null,
    // Hear the current song's commentary now, then carry on with the song
    speakNow: async () => {
      if (!track) return;
      await recordVoice(track.id);
      speak(track.id, "resume");
    },
    stopSpeaking,
    controls: {
      play: () => spotify.play(),
      pause: () => spotify.pause(),
      next: () => spotify.next(),
      previous: () => spotify.previous(),
    },
  };
}
