"use client";

import { useState } from "react";

const formatTime = (ms: number) => {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

// Arrow keys move by this much
const KEY_STEP_MS = 10_000;
// Spotify's position only catches up with a seek on the next poll; until then, show where we jumped to
const CATCH_UP_MS = 1500;

// The song's progress. Click or use the arrow keys to jump to another point in the song.
export function ProgressBar({
  progressMs,
  durationMs,
  onSeek,
}: {
  progressMs: number;
  durationMs: number;
  onSeek: (ms: number) => void;
}) {
  // Where we jumped to, and Spotify's position at that moment
  const [seek, setSeek] = useState<{ to: number; from: number } | null>(null);
  const waiting = seek && progressMs >= seek.from && progressMs - seek.from < CATCH_UP_MS;
  const shownMs = waiting ? seek.to : progressMs;

  const seekTo = (ms: number) => {
    const to = Math.round(Math.min(Math.max(ms, 0), durationMs - 1000));
    setSeek({ to, from: progressMs });
    onSeek(to);
  };

  return (
    <div className="space-y-1">
      <div
        role="slider"
        tabIndex={0}
        aria-label="Position in the song"
        aria-valuemin={0}
        aria-valuemax={Math.round(durationMs / 1000)}
        aria-valuenow={Math.round(shownMs / 1000)}
        aria-valuetext={`${formatTime(shownMs)} of ${formatTime(durationMs)}`}
        onClick={(event) => {
          const box = event.currentTarget.getBoundingClientRect();
          seekTo(((event.clientX - box.left) / box.width) * durationMs);
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowRight") seekTo(shownMs + KEY_STEP_MS);
          if (event.key === "ArrowLeft") seekTo(shownMs - KEY_STEP_MS);
        }}
        // A taller invisible area around the thin bar makes it easy to hit
        className="group cursor-pointer py-2 outline-none"
      >
        <div className="h-1 overflow-hidden rounded-full bg-white/10 transition-colors duration-300 group-hover:bg-white/20 group-focus-visible:ring-1 group-focus-visible:ring-white">
          <div
            className={`h-full rounded-full bg-white ease-linear ${waiting ? "" : "transition-[width] duration-1000"}`}
            style={{ width: `${Math.min(100, (shownMs / durationMs) * 100)}%` }}
          />
        </div>
      </div>
      <div className="flex justify-between text-xs font-bold text-neutral-500 tabular-nums">
        <span>{formatTime(shownMs)}</span>
        <span>{formatTime(durationMs)}</span>
      </div>
    </div>
  );
}

