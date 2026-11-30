"use client";

import { useEffect, useRef, useState } from "react";
import { useSettings } from "@/hooks/useSettings";
import { LANGUAGES, VOICES, updateSettings, type Language, type VoiceId } from "@/lib/settings";
import { PauseIcon, PlayIcon, SettingsIcon } from "./ControlIcons";

// Plays one voice's greeting at a time, in the chosen language
function usePreview() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [preview, setPreview] = useState<{ voice: VoiceId; loading: boolean } | null>(null);

  const stop = () => {
    audioRef.current?.pause();
    setPreview(null);
  };

  const toggle = (voice: VoiceId, language: Language) => {
    if (preview?.voice === voice) return stop();
    const audio = (audioRef.current ??= new Audio());
    audio.onplaying = () => setPreview({ voice, loading: false });
    audio.onended = audio.onerror = () => setPreview(null);
    audio.src = `/api/voice/preview?voice=${voice}&language=${language}`;
    setPreview({ voice, loading: true });
    audio.play().catch(() => setPreview(null));
  };

  return { preview, toggle, stop };
}

function Option({
  selected,
  onSelect,
  children,
}: {
  selected: boolean;
  onSelect: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onSelect}
      aria-pressed={selected}
      className="flex min-w-0 flex-1 items-center justify-between gap-2 rounded px-2 py-1.5 text-left text-sm transition hover:bg-neutral-800"
    >
      <span className="min-w-0">{children}</span>
      {selected && <span aria-hidden>✓</span>}
    </button>
  );
}

const Heading = ({ children }: { children: React.ReactNode }) => (
  <p className="px-2 pt-1 pb-2 text-xs tracking-wider text-neutral-500 uppercase">{children}</p>
);

// The cog in the corner of the screen, and the small panel it opens
export function SettingsMenu() {
  const [open, setOpen] = useState(false);
  const { language, voice } = useSettings();
  const { preview, toggle: togglePreview, stop: stopPreview } = usePreview();
  const ref = useRef<HTMLDivElement>(null);

  const close = () => {
    stopPreview();
    setOpen(false);
  };

  // Close on a click outside the panel, or with Escape
  useEffect(() => {
    if (!open) return;
    const onClick = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) close();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  });

  return (
    <div ref={ref} className="fixed top-4 right-4 z-20 md:top-6 md:right-6">
      <button
        onClick={() => (open ? close() : setOpen(true))}
        aria-label="Settings"
        aria-expanded={open}
        className={`transition hover:text-white ${open ? "text-white" : "text-neutral-500"}`}
      >
        <SettingsIcon className="size-9 md:size-10" />
      </button>
      {open && (
        <div className="absolute top-full right-0 mt-2 max-h-[calc(100svh-6rem)] w-64 space-y-3 overflow-y-auto rounded-lg bg-neutral-900 p-2 shadow-xl ring-1 ring-neutral-800">
          <section>
            <Heading>Commentary language</Heading>
            {(Object.entries(LANGUAGES) as [Language, string][]).map(([code, name]) => (
              <Option key={code} selected={code === language} onSelect={() => updateSettings({ language: code })}>
                {name}
              </Option>
            ))}
          </section>
          <section>
            <Heading>Voice</Heading>
            {(Object.entries(VOICES) as [VoiceId, (typeof VOICES)[VoiceId]][]).map(([id, { name, description }]) => {
              const playing = preview?.voice === id;
              return (
                <div key={id} className="flex items-center gap-1">
                  <button
                    onClick={() => togglePreview(id, language)}
                    aria-label={playing ? `Stop the ${name} preview` : `Hear ${name}`}
                    className={`shrink-0 p-1 transition hover:text-white ${
                      playing ? "text-white" : "text-neutral-500"
                    } ${playing && preview.loading ? "animate-pulse" : ""}`}
                  >
                    {playing ? <PauseIcon className="size-6" /> : <PlayIcon className="size-6" />}
                  </button>
                  <Option selected={id === voice} onSelect={() => updateSettings({ voice: id })}>
                    {name}
                    <span className="block text-xs text-neutral-500">{description}</span>
                  </Option>
                </div>
              );
            })}
          </section>
        </div>
      )}
    </div>
  );
}
