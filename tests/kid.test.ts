// Can a child fix any real cube by following the cards to the letter? The child is in kid.ts.

import { describe, expect, it } from 'vitest';
import { levelOf, practiceState, seededRandom } from '../src/cube/solver';
import { FIX_STEPS } from '../src/courses/mirror/fix';
import { type Kid, doStep, pickUp } from './kid';

// Generous limits: four pieces a step, each looked at a few times.
const LIMITS = [30, 4, 30, 30, 4, 4, 4, 6];

describe('a child who follows "Fix my cube" to the letter', () => {
  it('solves any cube, and every step ends with its goal reached', () => {
    const random = seededRandom(2026);
    for (let cube = 0; cube < 400; cube++) {
      const k = pickUp(random);
      FIX_STEPS.forEach((step, i) => {
        doStep(k, i, LIMITS[i]);
        expect(levelOf(k.s), `cube ${cube} after ${step.stage}`).toBeGreaterThanOrEqual(i + 1);
      });
      expect(k.s.isSolved(), `cube ${cube}`).toBe(true);
    }
  });

  it('gets the middle layer right even when guessing left or right, because a bump gives a wrong one away', () => {
    const random = seededRandom(5);
    for (let cube = 0; cube < 150; cube++) {
      const k: Kid = { s: practiceState('middle', random), piece: 0, random, unsure: true };
      doStep(k, 3, 80);
      expect(levelOf(k.s), `cube ${cube}`).toBeGreaterThanOrEqual(4);
    }
  });

  it('can go back to step 7 when a corner was not home after all, and still finishes', () => {
    const random = seededRandom(6);
    for (let cube = 0; cube < 150; cube++) {
      const k: Kid = { s: practiceState('topcorners', random), piece: 0, random };
      expect(doStep(k, 7, LIMITS[7])).toBe(7); // thought all four were home: the last card sends them back to step 7
      expect(k.s.isSolved()).toBe(false);
      doStep(k, 6, LIMITS[6]);
      doStep(k, 7, LIMITS[7]);
      expect(k.s.isSolved(), `cube ${cube}`).toBe(true);
    }
  });
});
