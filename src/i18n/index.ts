// Two languages: English and Simplified Chinese.
// Short interface text sits next to its English in the components, as t('English', '中文').
// Longer course text lives in *.zh.ts files next to the English it translates.

import type { StageId } from '../cube/solver';
import { STAGE_NAMES } from '../cube/solver';
import { chantWord, moveWords } from '../cube/words';
import type { Face } from '../cube/state';
import type { Lang } from '../lib/lang';
import { settings, useStore } from '../lib/store';
import { CHANT_ZH, MOVE_WORDS_ZH, PHRASES_ZH, SIDE_WORDS_ZH } from './zh';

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

const SIDES_EN: Record<Face, string> = { U: 'Top', D: 'Bottom', L: 'Left', R: 'Right', F: 'Front', B: 'Back' };
const SIDES_ZH: Record<Face, string> = { U: '上', D: '下', L: '左', R: '右', F: '前', B: '后' };
const LETTERS: Record<Face, string> = { U: 'U', D: 'D', L: 'L', R: 'R', F: 'F', B: 'B' };

/** Names for the six sides: words, or the letters cubers use. */
export const sideNames = (kind: 'words' | 'letters', lang: Lang): Record<Face, string> => (kind === 'letters' ? LETTERS : lang === 'zh' ? SIDES_ZH : SIDES_EN);

/** Plain words for a move, such as "Right side goes up". */
export function moveWordsIn(move: string, lang: Lang): string {
  if (lang !== 'zh') return moveWords(move);
  if (MOVE_WORDS_ZH[move]) return MOVE_WORDS_ZH[move];
  if (move.includes('2') && SIDE_WORDS_ZH[move[0]]) return `${SIDE_WORDS_ZH[move[0]]}转两下`;
  return move;
}

/** A trick as something to say out loud: "up, left, down, right" or “上，左，下，右”. */
export const chantOf = (moves: readonly string[], lang: Lang): string =>
  lang === 'zh' ? moves.map((m) => CHANT_ZH[m] ?? moveWordsIn(m, 'zh')).join('，') : moves.map(chantWord).join(', ');
