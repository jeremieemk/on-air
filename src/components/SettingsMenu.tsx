"use client";

import { useEffect, useRef, useState } from "react";
import { useSettings } from "@/hooks/useSettings";
import { LANGUAGES, VOICES, updateSettings, type Language, type VoiceId } from "@/lib/settings";
import { CloseIcon, PauseIcon, PlayIcon, SettingsIcon } from "./ControlIcons";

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
  className = "",
  children,
}: {
  selected: boolean;
  onSelect: () => void;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onSelect}
      aria-pressed={selected}
      className={`text-left transition duration-300 ease-smooth ${
        selected ? "bg-sun text-black" : "bg-white/5 hover:bg-white/10"
      } ${className}`}
    >
      {children}
    </button>
  );
}

const Heading = ({ children }: { children: React.ReactNode }) => (
  <h3 className="mb-4 text-xs font-bold tracking-wider text-white/50 uppercase">{children}</h3>
);

// The cog in the corner of the screen, and the side panel it opens
export function SettingsMenu() {
  const [open, setOpen] = useState(false);
  const { language, voice } = useSettings();
  const { preview, toggle: togglePreview, stop: stopPreview } = usePreview();

  const close = () => {
    stopPreview();
    setOpen(false);
  };

  // Close with Escape
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  });

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        aria-label="Settings"
        aria-expanded={open}
        className="absolute top-4 right-4 z-20 text-neutral-500 transition duration-300 ease-spring hover:scale-110 hover:text-white md:top-5 md:right-5"
      >
        <SettingsIcon className="size-9 md:size-10" />
      </button>

      {/* Dims the player; a click on it closes the panel */}
      <div
        aria-hidden
        onClick={close}
        className={`fixed inset-0 z-30 bg-black/60 backdrop-blur-sm transition-opacity duration-500 ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      {/* Kept in the page while closed, so it can slide in and out */}
      <aside
        role="dialog"
        aria-modal
        aria-label="Settings"
        inert={!open}
        className={`fixed inset-y-2 right-2 z-40 flex w-[min(calc(100%-1rem),26rem)] flex-col overflow-y-auto rounded-[1.75rem] bg-surface p-6 ring-1 ring-white/10 shadow-2xl transition-transform duration-500 ease-smooth md:inset-y-3 md:right-3 md:p-8 ${
          open ? "translate-x-0" : "translate-x-[calc(100%+1rem)]"
        }`}
      >
        <button
          onClick={close}
          aria-label="Close the settings"
          className="absolute top-4 right-4 text-white transition duration-300 ease-spring hover:scale-110 md:top-5 md:right-5"
        >
          <CloseIcon className="size-9 md:size-10" />
        </button>

        {/* Centred in the panel's height; auto margins (not justify-center) so a short screen still scrolls to the top */}
        <div className="my-auto py-10">
          <section className="mb-10">
            <Heading>Commentary language</Heading>
            <div className="flex flex-wrap gap-2">
              {(Object.entries(LANGUAGES) as [Language, string][]).map(([code, name]) => (
                <Option
                  key={code}
                  selected={code === language}
                  onSelect={() => updateSettings({ language: code })}
                  className="rounded-full px-4 py-2"
                >
                  {name}
                </Option>
              ))}
            </div>
          </section>

          <section>
            <Heading>Voice</Heading>
            <div className="space-y-2">
              {(Object.entries(VOICES) as [VoiceId, (typeof VOICES)[VoiceId]][]).map(([id, { name }]) => {
                const playing = preview?.voice === id;
                const selected = id === voice;
                return (
                  <div key={id} className="relative">
                    <Option
                      selected={selected}
                      onSelect={() => updateSettings({ voice: id })}
                      className="block w-full rounded-2xl py-3 pr-4 pl-16"
                    >
                      <span className="block text-lg">{name}</span>
                    </Option>
                    {/* Hear the voice without choosing it */}
                    <button
                      onClick={() => togglePreview(id, language)}
                      aria-label={playing ? `Stop the ${name} preview` : `Hear ${name}`}
                      className={`absolute top-1/2 left-3 -translate-y-1/2 transition duration-300 ease-spring hover:scale-110 ${
                        selected ? "text-black" : "text-white"
                      } ${playing && preview.loading ? "animate-pulse" : ""}`}
                    >
                      {playing ? <PauseIcon className="size-10" /> : <PlayIcon className="size-10" />}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </aside>
    </>
  );
}
