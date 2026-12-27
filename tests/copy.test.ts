import { describe, expect, it } from 'vitest';
import { STAGES, practiceState, randomScramble, seededRandom, solve } from '../src/cube/solver';
import { invertMove } from '../src/cube/notation';
import { CubeState } from '../src/cube/state';
import { CopyPlan, type CopyStep, afterWrongWay } from '../src/courses/copy';
import { CASES } from '../src/courses/mirror/cases';
import { FIX_STEPS, GOAL, firstAnswers, nextAnswers } from '../src/courses/mirror/fix';
import { MIRROR_LESSONS } from '../src/courses/mirror/lessons';
import { ADJUST_TITLES, CORNER_FLAT, FIXED_TITLES, TRICKS, partsOf } from '../src/courses/mirror/scenes';
import { type MoveGroup, sceneMoves } from '../src/courses/scene';
import type { Scene } from '../src/courses/types';
import { sayable } from '../src/lib/speech';

const group = (moves: string, extra: Partial<MoveGroup> = {}): MoveGroup => ({ moves: moves.split(' '), ...extra });
const lineUp = group('U', { label: 'Line it up', adjust: true });
const righty = (extra: Partial<MoveGroup> = {}) => group("R U R' U'", { label: 'Righty Move', trick: true, ...extra });

/** Press "done" (or answer) until the end, collecting the steps on the way. */
function walk(plan: CopyPlan, answers: boolean[] = []): CopyStep[] {
  const seen: CopyStep[] = [];
  let step: CopyStep = { kind: 'ready' };
  for (let guard = 0; guard < 200 && step.kind !== 'done' && step.kind !== 'lost'; guard++) {
    seen.push(step);
    if (step.kind === 'ask') {
      const yes = answers.shift();
      expect(yes, 'an answer for every question').toBeDefined();
      step = plan.answer(step, yes!);
    } else step = plan.next(step);
  }
  seen.push(step);
  return seen;
}

const kinds = (steps: CopyStep[]) => steps.map((s) => s.kind);

describe('copying moves onto a real cube', () => {
  it('a trick is copied one turn at a time, and back goes back the same way', () => {
    const plan = new CopyPlan([righty()]);
    const steps = walk(plan);
    expect(kinds(steps)).toEqual(['ready', 'move', 'move', 'move', 'move', 'done']);
    expect(steps.map((s) => plan.movesBefore(s))).toEqual([0, 0, 1, 2, 3, 4]);
    expect(steps.map((s) => plan.showing(s).join(' '))).toEqual(['', 'R', 'U', "R'", "U'", '']);
    let step: CopyStep = { kind: 'done' };
    const back: number[] = [];
    while (step.kind !== 'ready') {
      step = plan.back(step);
      back.push(plan.movesBefore(step));
    }
    expect(back).toEqual([3, 2, 1, 0, 0]);
  });

  it('a trick the learner knows by heart is one card, and so is going back over it', () => {
    const plan = new CopyPlan([lineUp, righty()], new Set(['Righty Move']));
    expect(kinds(walk(plan))).toEqual(['ready', 'adjust', 'trick', 'done']);
    expect(plan.showing({ kind: 'trick', group: 1 })).toEqual(['R', 'U', "R'", "U'"]);
    expect(plan.back({ kind: 'done' })).toEqual({ kind: 'trick', group: 1 });
    expect(plan.back({ kind: 'trick', group: 1 })).toEqual({ kind: 'adjust', group: 0 });
    // Only tricks: the same moves without a name are still shown one by one.
    expect(kinds(walk(new CopyPlan([group("R U R' U'")], new Set(['Righty Move']))))).toEqual(['ready', 'move', 'move', 'move', 'move', 'done']);
  });

  it('a "turn until" step is one card that shows its turns, and the question comes after the trick', () => {
    const plan = new CopyPlan([lineUp, righty({ until: CORNER_FLAT })]);
    expect(kinds(walk(plan, [true]))).toEqual(['ready', 'adjust', 'move', 'move', 'move', 'move', 'ask', 'done']);
    expect(plan.showing({ kind: 'adjust', group: 0 })).toEqual(['U']);
    const ask = { kind: 'ask', group: 1 } as const;
    expect(plan.movesBefore(ask)).toBe(5);
    // Back from the question returns to the trick's last move, not to the question.
    expect(plan.back(ask)).toEqual({ kind: 'move', group: 1, at: 4 });
  });

  it('"no" does the trick once more, but only as often as it can take: after that a turn went wrong', () => {
    const plan = new CopyPlan([righty({ until: CORNER_FLAT, most: 2 }), lineUp]);
    // Yes the first time, yes the second time, and never.
    expect(kinds(walk(plan, [true])).filter((k) => k === 'move')).toHaveLength(4);
    expect(kinds(walk(plan, [false, true])).filter((k) => k === 'move')).toHaveLength(8);
    const lost = walk(plan, [false, false]);
    expect(lost.at(-1)).toEqual({ kind: 'lost', group: 0 });
    expect(kinds(lost).filter((k) => k === 'move')).toHaveLength(8);
    // The second round is remembered on the way, so a page that is opened again does not start counting from one.
    expect(plan.answer({ kind: 'ask', group: 0 }, false)).toEqual({ kind: 'move', group: 0, at: 0, round: 2 });
    expect(plan.next({ kind: 'move', group: 0, at: 3, round: 2 })).toEqual({ kind: 'ask', group: 0, round: 2 });
    // Without `most`, one try is all there is.
    expect(new CopyPlan([righty({ until: CORNER_FLAT })]).answer({ kind: 'ask', group: 0 }, false)).toEqual({ kind: 'lost', group: 0 });
    expect(plan.back({ kind: 'lost', group: 0 })).toEqual({ kind: 'move', group: 0, at: 3 });
  });

  it('"Oops": after a turn the wrong way, what the page says puts the cube right', () => {
    const mixed = CubeState.from(randomScramble(seededRandom(8)));
    for (const move of ['U', 'D', 'L', 'R', 'F', 'B', 'd', 'y'].flatMap((m) => [m, `${m}'`])) {
      const wrongWay = mixed.clone().apply(invertMove(move));
      expect(wrongWay.apply(afterWrongWay(move)).equals(mixed.clone().apply(move)), move).toBe(true);
    }
  });

  it('knows its own steps, so a saved place from an older version is not trusted', () => {
    const plan = new CopyPlan([lineUp, righty({ until: CORNER_FLAT })]);
    for (const step of [...walk(plan, [true]), ...walk(plan, [false])]) expect(plan.has(step), JSON.stringify(step)).toBe(true);
    const wrong: CopyStep[] = [
      { kind: 'move', group: 0, at: 0 }, // a "turn until" step now
      { kind: 'adjust', group: 1 },
      { kind: 'trick', group: 0 },
      { kind: 'ask', group: 0 },
      { kind: 'lost', group: 0 },
      { kind: 'move', group: 1, at: 5 },
      { kind: 'move', group: 2, at: 5 },
      { kind: 'move', group: -1, at: 0 },
    ];
    for (const step of wrong) expect(plan.has(step), JSON.stringify(step)).toBe(false);
  });

  it('says which turn it is, and which time a trick is done', () => {
    const six = new CopyPlan(Array.from({ length: 6 }, () => righty()));
    expect(six.round(0)).toEqual({ index: 1, of: 6 });
    expect(six.round(4)).toEqual({ index: 5, of: 6 });
    expect(six.place({ kind: 'move', group: 1, at: 6 })).toEqual({ index: 3, of: 4, time: 1, times: 1 });
    const twice = new CopyPlan([group("R' D' R D R' D' R D", { label: 'Down Move', trick: true, times: 2 })]);
    expect(twice.place({ kind: 'move', group: 0, at: 5 })).toEqual({ index: 2, of: 4, time: 2, times: 2 });
  });
});

describe('what the examples ask of someone copying them', () => {
  const titles = new Set<string>();
  const random = seededRandom(11);
  for (let i = 0; i < 150; i++) for (const c of solve(CubeState.solved().apply(randomScramble(random, 25)))) titles.add(c.title);
  for (const stage of STAGES) for (let i = 0; i < 20; i++) for (const c of solve(practiceState(stage, random))) titles.add(c.title);
  for (const c of Object.values(CASES)) for (const p of c.parts) titles.add(p.title);

  const scenes: Scene[] = [];
  for (const lesson of MIRROR_LESSONS) for (const slide of lesson.slides) if (slide.scene) scenes.push(slide.scene);
  for (const step of FIX_STEPS) for (const look of step.looks) scenes.push(look.scene);
  const groups = scenes.flatMap((s) => sceneMoves(s));

  it('every step the solver can give is either a fixed trick or a "turn until" step', () => {
    const unsorted = [...titles].map((t) => t.replace(/ ×\d+$/, '')).filter((t) => !ADJUST_TITLES.has(t) && !FIXED_TITLES.has(t));
    expect(unsorted).toEqual([]);
    for (const t of ADJUST_TITLES) expect(FIXED_TITLES.has(t), t).toBe(false);
  });

  it('long moves are cut into the tricks they are made of, keeping every turn', () => {
    const names = (parts: { title: string; text: string; moves: string }[]) => partsOf(parts).map((p) => `${p.label}${p.times ? ` ×${p.times}` : ''}: ${p.moves}`);
    expect(names([{ title: 'Send it right', text: '', moves: "U R U R' U' y L' U' L U" }])).toEqual([
      'Send it right: U',
      "Righty Move: R U R' U'",
      'Send it right: y',
      "Lefty Move: L' U' L U",
    ]);
    expect(names([{ title: 'Cross Trick', text: '', moves: "F R U R' U' F'" }])).toEqual(['Cross Trick: F', "Righty Move: R U R' U'", "Cross Trick: F'"]);
    expect(names([{ title: 'Down Move ×4', text: '', moves: Array(4).fill("R' D' R D").join(' ') }])).toEqual([`Down Move ×4: ${Array(4).fill("R' D' R D").join(' ')}`]);
    for (const c of Object.values(CASES)) {
      expect(partsOf(c.parts).map((p) => p.moves).join(' ')).toBe(c.parts.map((p) => p.moves).join(' '));
      for (const p of partsOf(c.parts)) if (p.trick) expect(p.moves).toBe(Array(p.times ?? 1).fill(TRICKS[p.label!]).join(' '));
    }
  });

  it('reads steps aloud in words, never in letters', () => {
    expect(sayable("Down Move ×2. Do the **Righty Move**: `R U R' U'`", 'en')).toBe('Down Move, 2 times. Do the Righty Move: up, left, down, right');
    expect(sayable("转角口诀 ×2。做右手口诀：`R U R' U'`", 'zh')).toBe('转角口诀，两次。做右手口诀：上，左，下，右');
    expect(sayable('右手口诀 ×3', 'zh')).toBe('右手口诀，3 次');
  });

  it('every example in the guide leads on to answers that exist, and no answer is out of reach', () => {
    for (const step of FIX_STEPS) {
      const ids = [...step.looks.map((l) => l.id), GOAL];
      const reached = new Set(firstAnswers(step));
      for (const look of step.looks) {
        const where = `${step.stage}/${look.id}`;
        const next = nextAnswers(step, look);
        expect(next.length, where).toBeGreaterThan(0);
        expect(ids, where).toEqual(expect.arrayContaining(next));
        for (const id of next) reached.add(id);
        for (const g of sceneMoves(look.scene)) {
          if (!g.no) continue;
          expect(ids, where).toContain(g.no);
          reached.add(g.no);
        }
      }
      expect([...reached].sort(), step.stage).toEqual([...ids].sort());
    }
  });

  it('every "turn until" step in the lessons and the guide says what to look for', () => {
    expect(groups.filter((g) => g.adjust && !g.hint).map((g) => g.label)).toEqual([]);
    expect(groups.some((g) => g.adjust)).toBe(true);
    expect(groups.some((g) => g.until)).toBe(true);
  });
});
