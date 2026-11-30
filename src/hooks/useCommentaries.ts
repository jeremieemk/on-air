"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import type { Commentary } from "@/lib/liner-notes";
import type { Language, Settings, VoiceId } from "@/lib/settings";
import type { Track } from "@/lib/track";
import type { Voice, Word } from "@/lib/voice";

// A failed commentary is retried, so that "on" reliably means a commentary at the end of the song
const RETRY_DELAY_MS = 5000;
const MAX_ATTEMPTS = 3;
const MAX_CACHED = 20;

// writing: researching the song and writing the script; voicing: recording the voice
export type CommentaryStatus = "writing" | "voicing" | "ready" | "error";

export type Prepared = {
  status: CommentaryStatus;
  commentary?: Commentary;
  audioUrl?: string;
  words?: Word[];
  // Seconds the commentary lasts
  duration?: number;
};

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

const postJson = (url: string, body: unknown) =>
  fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

async function writeCommentary({ id, title, artist, album }: Track, language: Language): Promise<Commentary> {
  const res = await postJson("/api/commentary", { id, title, artist, album, language });
  if (!res.ok) throw new Error((await res.json()).error);
  return res.json();
}

async function recordVoice(script: string, voice: VoiceId, language: Language) {
  const res = await postJson("/api/voice", { text: script, voice, language });
  if (!res.ok) throw new Error((await res.json()).error);
  const { audioBase64, words, duration }: Voice = await res.json();
  const bytes = Uint8Array.from(atob(audioBase64), (c) => c.charCodeAt(0));
  const audioUrl = URL.createObjectURL(new Blob([bytes], { type: "audio/mpeg" }));
  return { audioUrl, words, duration };
}

// Researches, writes and voices commentaries, one per song, language and voice, cached in memory.
// Callers use track ids: the settings in use pick which commentary they get.
export function useCommentaries({ language, voice }: Settings) {
  const [prepared, setPrepared] = useState<Record<string, Prepared>>({});
  // Mirrors the state synchronously, so callers can read a commentary right after it's ready
  const preparedRef = useRef(prepared);
  const inProgressRef = useRef(new Set<string>());
  const failuresRef = useRef(new Map<string, { count: number; at: number }>());

  const update = useCallback((id: string, p: Prepared) => {
    preparedRef.current = keepRecent({ ...preparedRef.current, [id]: p });
    setPrepared(preparedRef.current);
  }, []);

  const prepare = useCallback(
    async (track: Track) => {
      const id = `${language}:${voice}:${track.id}`;
      const existing = preparedRef.current[id];
      if (inProgressRef.current.has(id) || (existing && existing.status !== "error")) return;
      // After a failure, wait a little before retrying, and give up after a few attempts
      const failures = failuresRef.current.get(id);
      if (failures && (failures.count >= MAX_ATTEMPTS || Date.now() - failures.at < RETRY_DELAY_MS)) return;

      inProgressRef.current.add(id);
      let commentary: Commentary | undefined;
      try {
        update(id, { status: "writing" });
        commentary = await writeCommentary(track, language);
        update(id, { status: "voicing", commentary });
        update(id, { status: "ready", commentary, ...(await recordVoice(commentary.script, voice, language)) });
      } catch (error) {
        console.error("Commentary failed:", error);
        failuresRef.current.set(id, { count: (failures?.count ?? 0) + 1, at: Date.now() });
        update(id, { status: "error", commentary });
      } finally {
        inProgressRef.current.delete(id);
      }
    },
    [update, language, voice]
  );

  const get = useCallback(
    (trackId: string): Prepared | undefined => preparedRef.current[`${language}:${voice}:${trackId}`],
    [language, voice]
  );

  // prepared changes whenever a commentary moves on, so callers re-render and read it with get
  return useMemo(() => ({ prepared, prepare, get }), [prepared, prepare, get]);
}
