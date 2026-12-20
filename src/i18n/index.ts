// Two languages: English and Simplified Chinese.
// Short interface text sits next to its English in the components, as t('English', '中文').
// Longer course text lives in *.zh.ts files next to the English it translates.

import type { StageId } from '../cube/solver';
import { STAGE_NAMES } from '../cube/solver';
import { moveWords } from '../cube/words';
import type { Lang } from '../lib/lang';
import { settings, useStore } from '../lib/store';
import { FACE_WORDS_ZH, MOVE_WORDS_ZH, PHRASES_ZH } from './zh';

export type { Lang };

export const useLang = (): Lang => useStore(settings).lang;

export type T = (en: string, zh: string) => string;

const pickEn: T = (en) => en;
const pickZh: T = (_en, zh) => zh;

export const translator = (lang: Lang): T => (lang === 'zh' ? pickZh : pickEn);

/** t('Start', '开始') gives the text for the current language. */
export const useT = (): T => translator(useLang());

/** A coach or example text from the solver ("Lift the tile", "Righty Move ×3"), in the given language. */
export function phrase(text: string, lang: Lang): string {
  if (lang !== 'zh' || !text) return text;
  if (PHRASES_ZH[text]) return PHRASES_ZH[text];
  const times = /^(.*) ×(\d+)$/.exec(text);
  if (times && PHRASES_ZH[times[1]]) return `${PHRASES_ZH[times[1]]} ×${times[2]}`;
  return text;
}

/** Has this text a Chinese version? */
export const hasPhrase = (text: string): boolean => phrase(text, 'zh') !== text;

export const stageName = (stage: StageId, lang: Lang): string => phrase(STAGE_NAMES[stage], lang);

/** Plain words for a move, such as "Right side up". */
export function moveWordsIn(move: string, lang: Lang): string {
  if (lang !== 'zh') return moveWords(move);
  if (MOVE_WORDS_ZH[move]) return MOVE_WORDS_ZH[move];
  if (move.includes('2') && FACE_WORDS_ZH[move[0]]) return `${FACE_WORDS_ZH[move[0]]}转两下`;
  return move;
}
