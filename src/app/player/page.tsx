"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useRadio } from "@/hooks/useRadio";
import { NextIcon, PauseIcon, PlayIcon, PreviousIcon } from "@/components/ControlIcons";
import { CoverStage } from "@/components/CoverStage";
import { MicIcon } from "@/components/MicIcon";
import { SettingsMenu } from "@/components/SettingsMenu";
import { useSettings } from "@/hooks/useSettings";
import { logout } from "@/lib/spotify-auth";

const formatTime = (ms: number) => {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

type MicState = "off" | "preparing" | "on" | "speaking";

// Shown as a tooltip and read by screen readers; the button itself has no text
const MIC_LABEL: Record<MicState, string> = {
  off: "Turn on commentaries",
  preparing: "Preparing the commentary for the end of this song · click to turn off",
  on: "Commentary at the end of this song · click to turn off",
  speaking: "Skip this commentary",
};

// The DJ's mic. Grey: commentaries are off. White: a commentary will play at the end of the song
// (pulsing while it's being prepared). Red: the DJ is speaking.
function VoiceButton({ state, onClick }: { state: MicState; onClick: () => void }) {
  const style = {
    off: "text-neutral-600 hover:text-neutral-400",
    preparing: "text-white animate-pulse hover:opacity-70",
    on: "text-white hover:opacity-70",
    speaking: "text-red-400 animate-pulse hover:opacity-70",
  }[state];
  const label = MIC_LABEL[state];

  return (
    <div className="group relative">
      <button
        onClick={onClick}
        aria-label={label}
        aria-pressed={state !== "off"}
        className={`transition ${style}`}
      >
        <MicIcon className="size-12 md:size-14" />
      </button>
      {/* Custom tooltip: the browser's built-in one takes about a second to appear */}
      <span
        aria-hidden
        className="pointer-events-none absolute right-0 bottom-full mb-2 whitespace-nowrap rounded bg-neutral-800 px-2 py-1 text-xs text-white opacity-0 transition-opacity delay-100 duration-150 group-hover:opacity-100"
      >
        {label}
      </span>
    </div>
  );
}

export default function Player() {
  const router = useRouter();
  const settings = useSettings();
  const radio = useRadio(settings);
  const { track, progressMs, isPlaying, enabled, current, speaking } = radio;
  const preparing = current?.status === "writing" || current?.status === "voicing";

  useEffect(() => {
    if (radio.loggedOut) {
      logout();
      router.replace("/");
    }
  }, [radio.loggedOut, router]);

  if (!track && !speaking) {
    return (
      <main className="flex flex-1 items-center justify-center p-6 text-center text-neutral-400">
        <SettingsMenu />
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
      <SettingsMenu />
      {track && (
        <section className="space-y-4">
          <CoverStage track={track} language={settings.language} speaking={speaking} />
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
                state={speaking ? "speaking" : !enabled ? "off" : preparing ? "preparing" : "on"}
                onClick={speaking ? radio.stopSpeaking : radio.toggle}
              />
            </div>
          </div>
        </section>
      )}

    </main>
  );
}
