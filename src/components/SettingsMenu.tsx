"use client";

import { useEffect, useRef, useState } from "react";
import { useSettings } from "@/hooks/useSettings";
import { LANGUAGES, updateSettings, type Language } from "@/lib/settings";
import { SettingsIcon } from "./ControlIcons";

// The cog in the corner of the screen, and the small panel it opens
export function SettingsMenu() {
  const [open, setOpen] = useState(false);
  const { language } = useSettings();
  const ref = useRef<HTMLDivElement>(null);

  // Close on a click outside the panel, or with Escape
  useEffect(() => {
    if (!open) return;
    const onClick = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="fixed top-4 right-4 z-20 md:top-6 md:right-6">
      <button
        onClick={() => setOpen(!open)}
        aria-label="Settings"
        aria-expanded={open}
        className={`transition hover:text-white ${open ? "text-white" : "text-neutral-500"}`}
      >
        <SettingsIcon className="size-9 md:size-10" />
      </button>
      {open && (
        <div className="absolute top-full right-0 mt-2 w-56 rounded-lg bg-neutral-900 p-2 shadow-xl ring-1 ring-neutral-800">
          <p className="px-2 pt-1 pb-2 text-xs tracking-wider text-neutral-500 uppercase">Commentary language</p>
          {(Object.entries(LANGUAGES) as [Language, string][]).map(([code, name]) => (
            <button
              key={code}
              onClick={() => updateSettings({ language: code })}
              aria-pressed={code === language}
              className="flex w-full items-center justify-between rounded px-2 py-1.5 text-left text-sm transition hover:bg-neutral-800"
            >
              {name}
              {code === language && <span aria-hidden>✓</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
