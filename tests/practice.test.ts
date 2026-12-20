import { describe, expect, it } from 'vitest';
import { parseAlg } from '../src/cube/notation';
import { Practice } from '../src/cube/practice';
import { STAGES, levelOf, practiceState, randomScramble, seededRandom } from '../src/cube/solver';
import { CubeState } from '../src/cube/state';

describe('practice', () => {
  it('a learner who follows the coach finishes every step', () => {
    const random = seededRandom(5);
    for (const stage of STAGES) {
      for (let n = 0; n < 15; n++) {
        const goal = STAGES.indexOf(stage) + 1;
        const p = new Practice(practiceState(stage, random), { goalLevel: goal });
        let moves = 0;
        while (!p.done && moves < 300) {
          const want = p.expected();
          expect(want).not.toBeNull();
          // Make half turns as two quarter turns, as a swipe would.
          const move = want!.replace('2', '');
          expect(p.tryMove(move).ok).toBe(true);
          moves++;
        }
        expect(p.done).toBe(true);
        expect(levelOf(p.state)).toBeGreaterThanOrEqual(goal);
      }
    }
  });

  it('refuses a move that would break finished work, accepts harmless ones', () => {
    const random = seededRandom(9);
    const p = new Practice(practiceState('middle', random), { goalLevel: 4 });
    expect(p.tryMove('D').reason).toBe('breaks');
    expect(p.tryMove('U').ok).toBe(true);
    expect(p.tryMove('y').ok).toBe(true);
    expect(levelOf(p.state)).toBe(3);
  });

  it('lets the learner explore freely in the first step', () => {
    const p = new Practice(CubeState.from(randomScramble(seededRandom(2))), { goalLevel: 1 });
    for (const move of parseAlg("R U F' L D B2")) expect(p.tryMove(move).ok).toBe(true);
  });

  it('survives random pokes in every step and can still finish', () => {
    const random = seededRandom(21);
    const pad = ['U', "U'", 'R', "R'", 'L', "L'", 'F', "F'", 'D', "D'", 'B', "B'", 'y', "y'"];
    for (const stage of STAGES) {
      const goal = STAGES.indexOf(stage) + 1;
      const p = new Practice(practiceState(stage, random), { goalLevel: goal });
      for (let n = 0; n < 40 && !p.done; n++) {
        if (random() < 0.5) p.tryMove(pad[Math.floor(random() * pad.length)]);
        else p.auto();
        // Finished steps stay finished whenever the coach is between tricks.
      }
      let guard = 0;
      while (!p.done && guard++ < 400) p.auto();
      expect(p.done).toBe(true);
    }
  });

  it('follows a fixed list of moves and undoes', () => {
    const fixed = [{ stage: 'hold' as const, kind: 'follow', title: 'Righty Move', text: '', moves: parseAlg("R U R' U'") }];
    const p = new Practice(CubeState.solved(), { fixed });
    expect(p.tryMove('L').reason).toBe('wrong');
    expect(p.tryMove('R').ok).toBe(true);
    expect(p.expected()).toBe('U');
    expect(p.undo()).toBe('R');
    expect(p.expected()).toBe('R');
    for (const move of parseAlg("R U R' U'")) expect(p.tryMove(move).ok).toBe(true);
    expect(p.done).toBe(true);
  });
});
