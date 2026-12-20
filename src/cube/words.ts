// Plain words for each move, for learners who do not know the letters yet.

const WORDS: Record<string, string> = {
  R: 'Right side up',
  "R'": 'Right side down',
  L: 'Left side down',
  "L'": 'Left side up',
  U: 'Top to the left',
  "U'": 'Top to the right',
  D: 'Bottom to the right',
  "D'": 'Bottom to the left',
  F: 'Front like a clock',
  "F'": 'Front the other way',
  B: 'Back like a clock (seen from behind)',
  "B'": 'Back the other way',
  y: 'Whole cube to the left',
  "y'": 'Whole cube to the right',
  x: 'Tip the whole cube back',
  "x'": 'Tip the whole cube forward',
  z: 'Roll the whole cube to the right',
  "z'": 'Roll the whole cube to the left',
};

const FACES: Record<string, string> = { R: 'right side', L: 'left side', U: 'top', D: 'bottom', F: 'front', B: 'back', x: 'whole cube', y: 'whole cube', z: 'whole cube' };

export function moveWords(move: string): string {
  if (WORDS[move]) return WORDS[move];
  if (move.includes('2')) return `Turn the ${FACES[move[0]] ?? 'layer'} twice`;
  return move;
}
