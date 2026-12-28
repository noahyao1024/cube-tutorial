// Plain words for every turn. Left, right, up and down are always as seen by someone
// who holds the cube in front of them, also for the back.

const WORDS: Record<string, string> = {
  R: 'Right side goes up',
  "R'": 'Right side goes down',
  L: 'Left side goes down',
  "L'": 'Left side goes up',
  U: 'Top goes left',
  "U'": 'Top goes right',
  D: 'Bottom goes right',
  "D'": 'Bottom goes left',
  d: 'Everything under the top goes right',
  "d'": 'Everything under the top goes left',
  F: 'Front turns right, like a steering wheel',
  "F'": 'Front turns left, like a steering wheel',
  B: 'Back turns left, like a steering wheel',
  "B'": 'Back turns right, like a steering wheel',
  y: 'Whole cube turns left',
  "y'": 'Whole cube turns right',
  x: 'Whole cube tips away from you',
  "x'": 'Whole cube tips toward you',
  z: 'Whole cube rolls to the right',
  "z'": 'Whole cube rolls to the left',
};

const SIDES: Record<string, string> = {
  R: 'Right side',
  L: 'Left side',
  U: 'Top',
  D: 'Bottom',
  d: 'Everything under the top',
  F: 'Front',
  B: 'Back',
  x: 'Whole cube',
  y: 'Whole cube',
  z: 'Whole cube',
};

export function moveWords(move: string): string {
  if (WORDS[move]) return WORDS[move];
  if (move.includes('2')) return `${SIDES[move[0]] ?? 'Layer'} turns twice`;
  return move;
}

/** One word or two, to say a trick out loud: "up, left, down, right". */
const CHANT: Record<string, string> = {
  R: 'up',
  "R'": 'down',
  L: 'down',
  "L'": 'up',
  U: 'left',
  "U'": 'right',
  U2: 'left, left',
  D: 'right',
  "D'": 'left',
  F: 'front right',
  "F'": 'front left',
  B2: 'back twice',
  L2: 'down, down',
};

export const chantWord = (move: string): string => CHANT[move] ?? moveWords(move).toLowerCase();
