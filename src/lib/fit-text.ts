// Font size (in cqw, % of the container's width) that fits a text of this many characters in an area
// (also in cqw). Each character is about 0.5em wide and each line 1.375em tall,
// so area ≈ characters × 0.5f × 1.375f; 0.9 leaves room for words that don't fill the end of a line.
export function fitFontSize(characters: number, area: { width: number; height: number }, max: number) {
  const size = Math.sqrt((0.9 * area.width * area.height) / (Math.max(characters, 1) * 0.5 * 1.375));
  return Math.min(size, max);
}
