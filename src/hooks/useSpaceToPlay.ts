"use client";

import { useEffect } from "react";

// The space bar plays or pauses, wherever the focus is, like in a music app.
// Text fields and the settings panel keep their own use of the space bar.
export function useSpaceToPlay(isPlaying: boolean, controls: { play: () => unknown; pause: () => unknown }) {
  useEffect(() => {
    const ours = (event: KeyboardEvent) =>
      event.code === "Space" &&
      !event.metaKey &&
      !event.ctrlKey &&
      !event.altKey &&
      !(event.target as HTMLElement).closest("input, textarea, select, [contenteditable], [role=dialog]");

    const onKeyDown = (event: KeyboardEvent) => {
      if (!ours(event)) return;
      // Otherwise space would also press the focused button (like "next", after clicking it) or scroll
      event.preventDefault();
      if (event.repeat) return;
      if (isPlaying) controls.pause();
      else controls.play();
    };
    // Buttons react to space when it's released, so that has to be stopped too
    const onKeyUp = (event: KeyboardEvent) => {
      if (ours(event)) event.preventDefault();
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [isPlaying, controls]);
}
