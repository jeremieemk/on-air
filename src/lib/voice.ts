export type Word = { text: string; start: number };
export type Voice = { audioBase64: string; words: Word[] };

// Turn ElevenLabs' per-character timings into words, each with the time it starts being spoken
export function toWords(characters: string[], startTimes: number[]): Word[] {
  const words: Word[] = [];
  let current: Word | null = null;
  characters.forEach((char, i) => {
    if (/\s/.test(char)) {
      current = null;
    } else if (current) {
      current.text += char;
    } else {
      current = { text: char, start: startTimes[i] };
      words.push(current);
    }
  });
  return words;
}
