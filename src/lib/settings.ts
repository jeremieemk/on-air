// The listener's settings, kept in this browser. Reading or writing storage can fail
// (private windows, blocked site data), so every access falls back to the defaults.

export const LANGUAGES = {
  en: "English",
  fr: "Français",
  es: "Español",
  pt: "Português",
  ca: "Català",
} as const;

export type Language = keyof typeof LANGUAGES;

// ElevenLabs voices that suit a radio host; every one speaks all the languages above
export const VOICES = {
  JBFqnCBsd6RMkjVDRZzb: { name: "George", description: "Warm British storyteller" },
  nPczCjzI2devNBz1zQrb: { name: "Brian", description: "Deep and resonant" },
  CwhRBWXzGAHq8TQ4Fs17: { name: "Roger", description: "Laid-back and casual" },
  pFZP5JQG7iQjIQuC4Bku: { name: "Lily", description: "Velvety British" },
  EXAVITQu4vr4xnSDxMaL: { name: "Sarah", description: "Warm and confident" },
} as const;

export type VoiceId = keyof typeof VOICES;

export type Settings = { language: Language; voice: VoiceId };

const KEY = "liner-notes-settings";
export const DEFAULT_SETTINGS: Settings = { language: "en", voice: "JBFqnCBsd6RMkjVDRZzb" };

export const isLanguage = (value: unknown): value is Language =>
  typeof value === "string" && value in LANGUAGES;
export const isVoice = (value: unknown): value is VoiceId => typeof value === "string" && value in VOICES;

const listeners = new Set<() => void>();
let current: Settings | null = null;

function load(): Settings {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    return {
      language: isLanguage(saved.language) ? saved.language : DEFAULT_SETTINGS.language,
      voice: isVoice(saved.voice) ? saved.voice : DEFAULT_SETTINGS.voice,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

// Same object until something changes, as useSyncExternalStore requires
export function getSettings() {
  return (current ??= load());
}

export function updateSettings(changes: Partial<Settings>) {
  current = { ...getSettings(), ...changes };
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch {}
  listeners.forEach((listener) => listener());
}

export function subscribeToSettings(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
