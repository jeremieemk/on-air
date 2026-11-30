"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useRadio, type Prepared } from "@/hooks/useRadio";
import { NextIcon, PauseIcon, PlayIcon, PreviousIcon } from "@/components/ControlIcons";
import { MicIcon } from "@/components/MicIcon";
import type { Word } from "@/lib/voice";
import { logout } from "@/lib/spotify-auth";

const formatTime = (ms: number) => {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

type VoiceStatus = Prepared["status"] | "speaking" | "offAir";

// Shown as a tooltip and read by screen readers; the button itself has no text
const VOICE_LABEL: Record<VoiceStatus, string> = {
  writing: "Researching the song…",
  voicing: "Recording the commentary…",
  ready: "Hear the commentary now",
  error: "Couldn't prepare a commentary for this song",
  speaking: "Skip the commentary",
  offAir: "Go on air",
};

// The DJ's mic. White when off air (click to go on air), grey and pulsing while the commentary is being prepared,
// white when ready, red and pulsing while speaking
function VoiceButton({
  status,
  onClick,
}: {
  status: VoiceStatus;
  onClick: () => void;
}) {
  const preparing = status === "writing" || status === "voicing";
  const style = {
    offAir: "text-white hover:opacity-70",
    writing: "text-neutral-500 animate-pulse",
    voicing: "text-neutral-500 animate-pulse",
    ready: "text-white hover:opacity-70",
    error: "text-neutral-700",
    speaking: "text-red-400 animate-pulse hover:opacity-70",
  }[status];

  return (
    <div className="group relative">
      <button
        onClick={onClick}
        disabled={preparing || status === "error"}
        aria-label={VOICE_LABEL[status]}
        className={`transition ${style}`}
      >
        <MicIcon className="size-12 md:size-14" />
      </button>
      {/* Custom tooltip: the browser's built-in one takes about a second to appear */}
      <span
        aria-hidden
        className="pointer-events-none absolute right-0 bottom-full mb-2 whitespace-nowrap rounded bg-neutral-800 px-2 py-1 text-xs text-white opacity-0 transition-opacity delay-100 duration-150 group-hover:opacity-100"
      >
        {VOICE_LABEL[status]}
      </span>
    </div>
  );
}

// Live captions: words already said are shown, the rest stays hidden until the voice gets there
function Captions({ words, elapsed }: { words: Word[]; elapsed: number }) {
  return (
    <p className="text-lg leading-relaxed md:text-xl">
      {words.map((word, i) => (
        <span
          key={i}
          className={`transition-opacity duration-300 ${word.start <= elapsed ? "opacity-100" : "opacity-0"}`}
        >
          {word.text}{" "}
        </span>
      ))}
    </p>
  );
}

export default function Player() {
  const router = useRouter();
  const radio = useRadio();
  const { track, progressMs, isPlaying, onAir, current, speaking, lastSpoken } = radio;
  const [showTranscript, setShowTranscript] = useState(false);

  useEffect(() => {
    if (radio.loggedOut) {
      logout();
      router.replace("/");
    }
  }, [radio.loggedOut, router]);

  if (!track && !speaking) {
    return (
      <main className="flex flex-1 items-center justify-center p-6 text-center text-neutral-400">
        Play something on Spotify, on any device, and it will show up here.
      </main>
    );
  }

  return (
    // Centred on screen, sized from the viewport: the artwork is square, so the width is also capped
    // by the height left after the title, progress bar and controls
    <main
      className="mx-auto flex w-full flex-1 flex-col justify-center gap-8 p-6"
      style={{ maxWidth: "min(100%, calc(100svh - 19rem), 44rem)" }}
    >
      {track && (
        <section className="space-y-4">
          {track.artUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={track.artUrl} alt="" className="aspect-square w-full rounded-lg object-cover" />
          )}
          <div>
            <h1 className="text-2xl font-semibold md:text-3xl">{track.title}</h1>
            <p className="text-neutral-400 md:text-lg">
              {track.artist} · {track.album}
            </p>
          </div>
          <div className="space-y-1">
            <div className="h-1 overflow-hidden rounded bg-neutral-800">
              <div
                className="h-full bg-white transition-[width] duration-1000 ease-linear"
                style={{ width: `${Math.min(100, (progressMs / track.durationMs) * 100)}%` }}
              />
            </div>
            <div className="flex justify-between text-xs text-neutral-500 tabular-nums">
              <span>{formatTime(progressMs)}</span>
              <span>{formatTime(track.durationMs)}</span>
            </div>
          </div>
          {/* Transport in the middle, the DJ's mic on the right */}
          <div className="grid grid-cols-[1fr_auto_1fr] items-center">
            <div className="col-start-2 flex items-center gap-6">
              <button onClick={radio.controls.previous} aria-label="Previous song" className="transition hover:opacity-70">
                <PreviousIcon className="size-9 md:size-11" />
              </button>
              <button
                onClick={isPlaying ? radio.controls.pause : radio.controls.play}
                aria-label={isPlaying ? "Pause" : "Play"}
                className="transition hover:opacity-70"
              >
                {isPlaying ? <PauseIcon className="size-12 md:size-16" /> : <PlayIcon className="size-12 md:size-16" />}
              </button>
              <button onClick={radio.controls.next} aria-label="Next song" className="transition hover:opacity-70">
                <NextIcon className="size-9 md:size-11" />
              </button>
            </div>
            <div className="justify-self-end">
              <VoiceButton
                status={!onAir ? "offAir" : speaking ? "speaking" : (current?.status ?? "writing")}
                onClick={!onAir ? radio.goOnAir : speaking ? radio.stopSpeaking : radio.speakNow}
              />
            </div>
          </div>
        </section>
      )}

      {onAir && (
        <section className="space-y-4">
          {speaking?.words && <Captions words={speaking.words} elapsed={speaking.elapsed} />}

          {!speaking && lastSpoken?.commentary && (
            <div className="space-y-3 text-sm">
              <button
                onClick={() => setShowTranscript((open) => !open)}
                className="text-neutral-400 underline"
              >
                {showTranscript ? "Hide" : "Show"} what the DJ said
                {lastSpoken.trackId !== track?.id ? " about the last song" : ""}
              </button>
              {showTranscript && (
                <>
                  <p className="leading-relaxed text-neutral-300">{lastSpoken.commentary.script}</p>
                  <ul className="space-y-1 text-xs text-neutral-500">
                    {lastSpoken.commentary.sources.map((s) => (
                      <li key={s.url}>
                        <a href={s.url} target="_blank" rel="noreferrer" className="hover:underline">
                          {s.title}
                        </a>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          )}
        </section>
      )}
    </main>
  );
}
