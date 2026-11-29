"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useRadio, type Prepared } from "@/hooks/useRadio";
import { logout } from "@/lib/spotify-auth";

const formatTime = (ms: number) => {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

const STATUS_LABEL: Record<Prepared["status"], string> = {
  writing: "Researching the song…",
  voicing: "Recording the commentary…",
  ready: "Commentary ready for the end of the song",
  error: "Couldn't prepare a commentary for this song",
};

export default function Player() {
  const router = useRouter();
  const radio = useRadio();
  const { track, progressMs, isPlaying, onAir, current, speaking } = radio;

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

  const shown = speaking ?? current;

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-8 p-6">
      {track && (
        <section className="space-y-4">
          {track.artUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={track.artUrl} alt="" className="aspect-square w-full rounded-lg object-cover" />
          )}
          <div>
            <h1 className="text-2xl font-semibold">{track.title}</h1>
            <p className="text-neutral-400">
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
          <div className="flex justify-center gap-6 text-sm">
            <button onClick={radio.controls.previous}>Previous</button>
            <button onClick={isPlaying ? radio.controls.pause : radio.controls.play}>
              {isPlaying ? "Pause" : "Play"}
            </button>
            <button onClick={radio.controls.next}>Next</button>
          </div>
        </section>
      )}

      <section className="space-y-4 rounded-lg bg-neutral-900 p-5">
        {!onAir ? (
          <button
            onClick={radio.goOnAir}
            className="w-full rounded-full bg-white px-6 py-3 font-medium text-black"
          >
            Go on air
          </button>
        ) : (
          <>
            <div className="flex items-center justify-between text-sm">
              <span className={speaking ? "text-red-400" : "text-neutral-400"}>
                {speaking ? "● On air" : shown ? STATUS_LABEL[shown.status] : "Listening…"}
              </span>
              {speaking ? (
                <button onClick={radio.stopSpeaking} className="underline">
                  Skip commentary
                </button>
              ) : current?.status === "ready" ? (
                <button onClick={radio.speakNow} className="underline">
                  Tell me now
                </button>
              ) : null}
            </div>
            {shown?.commentary && (
              <p className={speaking ? "text-lg leading-relaxed" : "leading-relaxed text-neutral-500"}>
                {shown.commentary.script}
              </p>
            )}
            {speaking && shown?.commentary?.sources.length ? (
              <ul className="space-y-1 text-xs text-neutral-500">
                {shown.commentary.sources.map((s) => (
                  <li key={s.url}>
                    <a href={s.url} target="_blank" rel="noreferrer" className="hover:underline">
                      {s.title}
                    </a>
                  </li>
                ))}
              </ul>
            ) : null}
            <button onClick={radio.goOffAir} className="text-xs text-neutral-500 underline">
              Go off air
            </button>
          </>
        )}
      </section>
    </main>
  );
}
