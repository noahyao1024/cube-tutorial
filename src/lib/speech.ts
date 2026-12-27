// Reading instructions aloud with the browser's own voices. Nothing to download.
// Silent when the browser has no voice for the language, or when voice is off.

import { useEffect, useState } from 'react';
import { parseAlg } from '../cube/notation';
import { chantOf } from '../i18n';
import type { Lang } from './lang';
import { settings } from './store';

const synth = (): SpeechSynthesis | null => (typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null);

/** The best voice for a language: one that runs on the device, in Mainland Chinese for zh. */
function voiceFor(lang: Lang): SpeechSynthesisVoice | null {
  const voices = synth()?.getVoices() ?? [];
  const tag = (v: SpeechSynthesisVoice) => v.lang.replace('_', '-').toLowerCase();
  const fits = voices.filter((v) => (lang === 'zh' ? tag(v).startsWith('zh') : tag(v).startsWith('en')));
  const score = (v: SpeechSynthesisVoice) =>
    (lang === 'zh' ? (/^zh-(cn|hans)/.test(tag(v)) ? 4 : 0) : /^en-(us|gb)/.test(tag(v)) ? 4 : 0) + (v.localService ? 2 : 0) + (v.default ? 1 : 0);
  return fits.sort((a, b) => score(b) - score(a))[0] ?? null;
}

/** Text as it should sound: no markdown, and turns in words. Nobody has to know the letters. */
export function sayable(text: string, lang: Lang): string {
  return text
    .replace(/\*\*/g, '')
    .replace(/`([^`]+)`/g, (_, alg: string) => chantOf(parseAlg(alg), lang))
    .replace(/\s?×(\d+)/g, (_, n: string) => (lang === 'zh' ? (n === '2' ? '，两次' : `，${n} 次`) : `, ${n} times`));
}

/** Say something now, cutting off whatever was being said. Call it from a tap the first time: phones insist. */
export function speak(text: string, lang: Lang): void {
  const s = synth();
  const voice = voiceFor(lang);
  if (!s || !voice || !settings.get().voice || !text) return;
  // Some browsers drop the next sentence after a cancel that had nothing to stop.
  if (s.speaking || s.pending) s.cancel();
  const u = new SpeechSynthesisUtterance(sayable(text, lang));
  u.voice = voice;
  u.lang = voice.lang;
  u.rate = 0.9;
  u.pitch = 1.05;
  s.speak(u);
}

export function hush(): void {
  synth()?.cancel();
}

/** Can this browser read aloud in this language? Voices often arrive a moment after the page loads. */
export function useCanSpeak(lang: Lang): boolean {
  const [ok, setOk] = useState(() => !!voiceFor(lang));
  useEffect(() => {
    const s = synth();
    if (!s) return;
    const update = () => setOk(!!voiceFor(lang));
    update();
    s.addEventListener('voiceschanged', update);
    return () => s.removeEventListener('voiceschanged', update);
  }, [lang]);
  return ok;
}
