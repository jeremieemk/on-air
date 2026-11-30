// The DJ's voice, from ElevenLabs

import { ElevenLabsClient } from "@elevenlabs/elevenlabs-js";
import { cacheLife } from "next/cache";
import type { Language, VoiceId } from "./settings";
import { toWords, type Voice } from "./voice";

const MODEL_ID = "eleven_v4";

const elevenlabs = new ElevenLabsClient({ apiKey: process.env.ELEVENLABS_API_KEY });

// Audio plus the timing of every word, so the captions can follow the voice
export async function speak(text: string, voice: VoiceId, language: Language): Promise<Voice> {
  const result = await elevenlabs.textToSpeech.convertWithTimestamps(voice, {
    text,
    modelId: MODEL_ID,
    // Tells the voice which language it's reading, for the right pronunciation
    languageCode: language,
    outputFormat: "mp3_44100_128",
  });
  const alignment = result.alignment;
  return {
    audioBase64: result.audioBase64,
    words: alignment ? toWords(alignment.characters, alignment.characterStartTimesSeconds) : [],
    duration: alignment?.characterEndTimesSeconds.at(-1) ?? 0,
  };
}

// What each voice says when previewed in the settings
const GREETINGS: Record<Language, string> = {
  en: "Good evening, and welcome to Liner Notes. I'll be with you between the songs, with the stories behind them.",
  fr: "Bonsoir, et bienvenue dans Liner Notes. Je serai avec vous entre les morceaux, avec les histoires qui se cachent derrière.",
  es: "Buenas noches, y bienvenidos a Liner Notes. Estaré con ustedes entre canción y canción, con las historias que hay detrás.",
  pt: "Boa noite, e bem-vindos ao Liner Notes. Vou estar com vocês entre as músicas, com as histórias por trás delas.",
  ca: "Bona nit, i benvinguts a Liner Notes. Seré amb vosaltres entre cançó i cançó, amb les històries que hi ha al darrere.",
};

// Recorded once per voice and language, then served from the cache
export async function getPreview(voice: VoiceId, language: Language) {
  "use cache";
  cacheLife("max");
  return (await speak(GREETINGS[language], voice, language)).audioBase64;
}
