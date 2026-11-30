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

export type Settings = { language: Language };

const KEY = "liner-notes-settings";
export const DEFAULT_SETTINGS: Settings = { language: "en" };

const listeners = new Set<() => void>();
let current: Settings | null = null;

function load(): Settings {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    return { language: saved.language in LANGUAGES ? saved.language : DEFAULT_SETTINGS.language };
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
