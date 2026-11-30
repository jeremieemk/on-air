"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useRadio } from "@/hooks/useRadio";
import { NextIcon, PauseIcon, PlayIcon, PreviousIcon } from "@/components/ControlIcons";
import { CoverStage } from "@/components/CoverStage";
import { Frame } from "@/components/Frame";
import { MicIcon, OnAirIcon } from "@/components/MicIcon";
import { ProgressBar } from "@/components/ProgressBar";
import { SettingsMenu } from "@/components/SettingsMenu";
import { useSettings } from "@/hooks/useSettings";
import { useSpaceToPlay } from "@/hooks/useSpaceToPlay";
import { logout } from "@/lib/spotify-auth";

// Singles are usually released under the song's own name: only show the album when it says something new.
// Compared on letters and digits only, so "Song - Remix" and "Song (Remix)" count as the same.
const sameName = (a: string, b: string) => {
  const letters = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  return letters(a) === letters(b);
};

type MicState = "off" | "preparing" | "on" | "speaking";

// Shown as a tooltip and read by screen readers; the button itself has no text
const MIC_LABEL: Record<MicState, string> = {
  off: "Turn on commentaries",
  preparing: "Preparing the commentary for the end of this song · click to turn off",
  on: "Commentary at the end of this song · click to turn off",
  speaking: "Skip this commentary",
};

// The DJ's mic. Grey: commentaries are off. Yellow: a commentary will play at the end of the song
// (pulsing while it's being prepared). "On air", pulsing: the DJ is speaking.
function VoiceButton({ state, onClick }: { state: MicState; onClick: () => void }) {
  const style = {
    off: "text-neutral-700 hover:text-neutral-500",
    preparing: "text-sun animate-pulse",
    on: "text-sun",
    speaking: "text-sun animate-pulse",
  }[state];
  const label = MIC_LABEL[state];

  return (
    <div className="group relative">
      <button
        onClick={onClick}
        aria-label={label}
        aria-pressed={state !== "off"}
        className={`transition duration-300 ease-spring hover:scale-110 ${style}`}
      >
        {state === "speaking" ? (
          <OnAirIcon className="size-12 md:size-16" />
        ) : (
          <MicIcon className="size-12 md:size-16" />
        )}
      </button>
      {/* Custom tooltip: the browser's built-in one takes about a second to appear */}
      <span
        aria-hidden
        className="pointer-events-none absolute right-0 bottom-full mb-2 whitespace-nowrap rounded-full bg-white px-3 py-1 text-xs font-bold text-black opacity-0 transition-opacity delay-100 duration-150 group-hover:opacity-100"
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
  useSpaceToPlay(isPlaying, radio.controls);

  useEffect(() => {
    if (radio.loggedOut) {
      logout();
      router.replace("/");
    }
  }, [radio.loggedOut, router]);

  if (!track && !speaking) {
    return (
      <Frame>
        <main className="flex flex-1 items-center justify-center p-6 text-center">
          <SettingsMenu />
          <p className="max-w-md text-lg text-neutral-400 md:text-2xl">
            Play something on Spotify, on any device, and it will show up here.
          </p>
        </main>
      </Frame>
    );
  }

  return (
    // Centred on screen, sized from the viewport: the artwork is square, so the width is also capped
    // by the height left after the title, progress bar and controls
    <Frame>
      <main
        className="mx-auto flex w-full flex-1 flex-col justify-center gap-8 p-6"
        style={{ maxWidth: "min(100%, calc(100svh - 21rem), 44rem)" }}
      >
        <SettingsMenu />
        {track && (
          // Spacing groups what belongs together: the cover, then the song (title and artist), then playback
          <section className="flex flex-col">
            <CoverStage track={track} language={settings.language} speaking={speaking} />
            <div className="mt-6 md:mt-8">
              <h1 className="line-clamp-2 font-display text-3xl leading-[0.95] uppercase md:text-5xl">
                {track.title}
              </h1>
              <p className="mt-1.5 text-lg font-semibold tracking-tight text-neutral-300 md:text-xl">
                {track.artist}
                {/* The album matters less than the artist: smaller, lighter, dimmer */}
                {!sameName(track.album, track.title) && (
                  <span className="text-base font-normal text-neutral-500 md:text-lg"> · {track.album}</span>
                )}
              </p>
            </div>
            <div className="mt-4 md:mt-5">
              <ProgressBar progressMs={progressMs} durationMs={track.durationMs} onSeek={radio.controls.seek} />
            </div>
            {/* Transport in the middle, the DJ's mic on the right */}
            <div className="mt-3 grid grid-cols-[1fr_auto_1fr] items-center md:mt-4">
              <div className="col-start-2 flex items-center gap-6">
                <button onClick={radio.controls.previous} aria-label="Previous song" className="transition duration-300 ease-spring hover:scale-110">
                  <PreviousIcon className="size-9 md:size-11" />
                </button>
                <button
                  onClick={isPlaying ? radio.controls.pause : radio.controls.play}
                  aria-label={isPlaying ? "Pause" : "Play"}
                  className="transition duration-300 ease-spring hover:scale-110"
                >
                  {isPlaying ? <PauseIcon className="size-12 md:size-16" /> : <PlayIcon className="size-12 md:size-16" />}
                </button>
                <button onClick={radio.controls.next} aria-label="Next song" className="transition duration-300 ease-spring hover:scale-110">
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
    </Frame>
  );
}
