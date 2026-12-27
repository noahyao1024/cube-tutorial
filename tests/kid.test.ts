// Can a child fix any real cube by following the cards to the letter? The child is in kid.ts.

import { describe, expect, it } from 'vitest';
import { levelOf, practiceState, seededRandom } from '../src/cube/solver';
import { FIX_STEPS } from '../src/courses/mirror/fix';
import { TRICKS } from '../src/courses/mirror/scenes';
import { type Kid, checkUp, doStep, pickUp, solveAll } from './kid';

// How many examples a step may take: four pieces, each looked at a few times.
const LIMITS = [30, 5, 30, 60, 5, 5, 6, 4];

const middle = (counts: number[]): number => [...counts].sort((a, b) => a - b)[Math.floor(counts.length / 2)];

describe('a child who follows "Fix my cube" to the letter', () => {
  it('solves any cube, and every step ends with its goal reached', () => {
    const random = seededRandom(2026);
    const cards: number[] = [];
    for (let cube = 0; cube < 400; cube++) {
      const k = pickUp(random);
      FIX_STEPS.forEach((step, i) => {
        expect(doStep(k, i, LIMITS[i]), `cube ${cube}`).toBe(i + 1);
        expect(levelOf(k.s), `cube ${cube} after ${step.stage}`).toBeGreaterThanOrEqual(i + 1);
      });
      expect(k.s.isSolved(), `cube ${cube}`).toBe(true);
      cards.push(k.cards);
    }
    // A cube is a lot of cards already. A change that adds more should be a decision, not an accident.
    expect(middle(cards)).toBeLessThan(230);
    expect(Math.max(...cards)).toBeLessThan(330);
  });

  it('needs half as many cards once the tricks are known by heart', () => {
    const random = seededRandom(2027);
    const cards: number[] = [];
    for (let cube = 0; cube < 100; cube++) {
      const k = pickUp(random, { known: new Set(Object.keys(TRICKS)) });
      solveAll(k, LIMITS);
      expect(k.s.isSolved(), `cube ${cube}`).toBe(true);
      cards.push(k.cards);
    }
    expect(middle(cards)).toBeLessThan(125);
  });

  it('gets the middle layer right even when guessing left or right, because a bump gives a wrong one away', () => {
    const random = seededRandom(5);
    for (let cube = 0; cube < 200; cube++) {
      const k = pickUp(random, { s: practiceState('middle', random), unsure: true });
      expect(doStep(k, 3, LIMITS[3])).toBe(4);
      expect(levelOf(k.s), `cube ${cube}`).toBeGreaterThanOrEqual(4);
    }
  });

  it('makes a wrong turn now and then without noticing, and still gets there', () => {
    const random = seededRandom(8);
    let sentBack = 0;
    for (let cube = 0; cube < 150; cube++) {
      const k: Kid = pickUp(random, { slips: 0.01 });
      if (solveAll(k, LIMITS) > 0) sentBack++;
      expect(k.s.isSolved(), `cube ${cube}`).toBe(true);
    }
    // Most of them have to go back a step at least once, so this does test finding the way back.
    expect(sentBack).toBeGreaterThan(50);
  });

  it('"Check my cube" finds the step to do, before every step and after the last', () => {
    const random = seededRandom(3);
    for (let cube = 0; cube < 60; cube++) {
      const k = pickUp(random);
      FIX_STEPS.forEach((step, i) => {
        // Sometimes a step is done by luck, and then the check goes past it.
        expect(checkUp(k), `cube ${cube} before ${step.stage}`).toBe(levelOf(k.s) + 1);
        doStep(k, i, LIMITS[i]);
      });
      expect(checkUp(k)).toBe(9);
    }
  });
});
