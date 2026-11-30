"use client";

import { useSyncExternalStore } from "react";
import { DEFAULT_SETTINGS, getSettings, subscribeToSettings } from "@/lib/settings";

// The defaults on the server, the saved settings in the browser
export function useSettings() {
  return useSyncExternalStore(subscribeToSettings, getSettings, () => DEFAULT_SETTINGS);
}
