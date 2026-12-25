import { describe, expect, it } from 'vitest';
import { STAGES, practiceState, randomScramble, seededRandom, solve } from '../src/cube/solver';
import { CubeState } from '../src/cube/state';
import { CopyPlan, type CopyStep } from '../src/courses/copy';
import { CASES } from '../src/courses/mirror/cases';
import { FIX_STEPS } from '../src/courses/mirror/fix';
import { MIRROR_LESSONS } from '../src/courses/mirror/lessons';
import { ADJUST_TITLES, CORNERS_HOME, CORNER_FLAT, FIXED_TITLES, TWIST_FLAT, partsOf } from '../src/courses/mirror/scenes';
import { type MoveGroup, sceneMoves } from '../src/courses/scene';
import type { Scene } from '../src/courses/types';
import { sayable } from '../src/lib/speech';

const group = (moves: string, extra: Partial<MoveGroup> = {}): MoveGroup => ({ moves: moves.split(' '), ...extra });

/** Press "done" (or answer) until the end, collecting the steps on the way. */
function walk(plan: CopyPlan, answers: boolean[] = []): CopyStep[] {
  const seen: CopyStep[] = [];
  let step: CopyStep = { kind: 'ready' };
  for (let guard = 0; guard < 200 && step.kind !== 'done'; guard++) {
    seen.push(step);
    if (step.kind === 'ask') {
      const yes = answers.shift();
      expect(yes, 'an answer for every question').toBeDefined();
      step = plan.answer(step, yes!).step;
    } else step = plan.next(step);
  }
  seen.push(step);
  return seen;
}

describe('copying moves onto a real cube', () => {
  it('a fixed trick is copied one move at a time, and back goes back the same way', () => {
    const plan = new CopyPlan([group("R U R' U'", { label: 'Righty Move' })]);
    const steps = walk(plan);
    expect(steps.map((s) => s.kind)).toEqual(['ready', 'move', 'move', 'move', 'move', 'done']);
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

  it('a "turn until" step is one step that shows its turns, and the question comes after the trick', () => {
    const plan = new CopyPlan([group('U', { label: 'Park it above', adjust: true }), group("R U R' U'", { label: 'Righty Move', until: CORNER_FLAT })]);
    expect(walk(plan, [true]).map((s) => s.kind)).toEqual(['ready', 'adjust', 'move', 'move', 'move', 'move', 'ask', 'done']);
    expect(plan.showing({ kind: 'adjust', group: 0 })).toEqual(['U']);
    expect(plan.movesBefore({ kind: 'ask', group: 1 })).toBe(5);
    // Not flat yet, and the example has no more rounds: the same trick again.
    const ask = { kind: 'ask', group: 1 } as const;
    expect(plan.answer(ask, false)).toEqual({ step: { kind: 'move', group: 1, at: 1 }, again: true });
    // Back from the question returns to the trick's last move, not to the question.
    expect(plan.back(ask)).toEqual({ kind: 'move', group: 1, at: 4 });
  });

  it('follows the example for as many rounds as the learner needs, and skips the rest when done early', () => {
    const round = group("R U R' U'", { label: 'Righty Move', until: CORNER_FLAT });
    const plan = new CopyPlan([round, round, round, group('U', { label: 'Last turn', adjust: true })]);
    // Flat after the first round: the other two are skipped.
    expect(walk(plan, [true]).filter((s) => s.kind === 'move')).toHaveLength(4);
    // Flat after three rounds, like the example.
    expect(walk(plan, [false, false, true]).filter((s) => s.kind === 'move')).toHaveLength(12);
    // A fifth round: the example has run out, so the last round is done again.
    const ask = { kind: 'ask', group: 2 } as const;
    expect(plan.answer(ask, false)).toEqual({ step: { kind: 'move', group: 2, at: 8 }, again: true });
    expect(plan.answer(ask, true).step).toEqual({ kind: 'adjust', group: 3 });
  });

  it('knows its own steps, so a saved place from an older version is not trusted', () => {
    const plan = new CopyPlan([group('U', { label: 'Park it above', adjust: true }), group("R U R' U'", { label: 'Righty Move', until: CORNER_FLAT })]);
    for (const step of walk(plan, [true])) expect(plan.has(step), JSON.stringify(step)).toBe(true);
    const wrong: CopyStep[] = [
      { kind: 'move', group: 0, at: 0 }, // a "turn until" step now
      { kind: 'adjust', group: 1 },
      { kind: 'ask', group: 0 },
      { kind: 'move', group: 1, at: 5 },
      { kind: 'move', group: 2, at: 5 },
      { kind: 'move', group: -1, at: 0 },
    ];
    for (const step of wrong) expect(plan.has(step), JSON.stringify(step)).toBe(false);
  });

  it('counts rounds of a repeated trick', () => {
    const plan = new CopyPlan(Array.from({ length: 6 }, () => group("R U R' U'", { label: 'Righty Move' })));
    expect(plan.round(0)).toEqual({ index: 1, of: 6 });
    expect(plan.round(4)).toEqual({ index: 5, of: 6 });
    expect(plan.place({ kind: 'move', group: 1, at: 6 })).toEqual({ index: 3, of: 4 });
  });
});

describe('what the examples ask of someone copying them', () => {
  const titles = new Set<string>();
  const random = seededRandom(11);
  for (let i = 0; i < 150; i++) for (const c of solve(CubeState.solved().apply(randomScramble(random, 25)))) titles.add(c.title);
  for (const stage of STAGES) for (let i = 0; i < 20; i++) for (const c of solve(practiceState(stage, random))) titles.add(c.title);
  for (const c of Object.values(CASES)) for (const p of c.parts) titles.add(p.title);

  it('every step the solver can give is either a fixed trick or a "turn until" step', () => {
    const unsorted = [...titles].map((t) => t.replace(/ ×\d+$/, '')).filter((t) => !ADJUST_TITLES.has(t) && !FIXED_TITLES.has(t));
    expect(unsorted).toEqual([]);
    for (const t of ADJUST_TITLES) expect(FIXED_TITLES.has(t), t).toBe(false);
  });

  it('repeated tricks are split into rounds, each followed by a question, keeping every move', () => {
    const three = partsOf(CASES.cornerThree.parts);
    expect(three.map((p) => [p.label, p.moves, p.until])).toEqual(Array.from({ length: 3 }, () => ['Righty Move', "R U R' U'", CORNER_FLAT]));
    const twist = partsOf(CASES.twistTwo.parts);
    expect(twist.map((p) => p.label)).toEqual(['Down Move ×2', 'Next corner', 'Down Move ×2', 'Down Move ×2', 'Last turn']);
    expect(twist.filter((p) => p.until).every((p) => p.until === TWIST_FLAT && p.moves.split(' ').length === 8)).toBe(true);
    for (const c of Object.values(CASES)) {
      expect(partsOf(c.parts).map((p) => p.moves).join(' ')).toBe(c.parts.map((p) => p.moves).join(' '));
    }
    // Shuffling with a home corner may need a second go. Without one, it is done once and then you look again.
    expect(partsOf(CASES.cornersNone.parts).map((p) => p.until)).toEqual([undefined, undefined, CORNERS_HOME]);
    // A count that does not make whole rounds stays one part, with every move.
    const odd = partsOf([{ title: 'Down Move ×3', text: '', moves: "R' D' R D R' D' R D R' D' R D" }]);
    expect(odd.map((p) => [p.label, p.moves.split(' ').length, p.until])).toEqual([['Down Move ×3', 12, undefined]]);
  });

  it('reads steps aloud the way the lessons say them', () => {
    expect(sayable("Down Move ×2. Do **R'** then `U2`", 'en')).toBe("Down Move, 2 times. Do R prime then U two");
    expect(sayable('转角公式 ×2。右边往下转', 'zh')).toBe('转角公式，两次。右边往下转');
    expect(sayable('右手公式 ×3', 'zh')).toBe('右手公式，3 次');
  });

  it('every example in the guide ends with what to look for, and leads on to an answer that exists', () => {
    for (const step of FIX_STEPS) {
      for (const look of step.looks) {
        const where = `${step.stage}/${look.id}`;
        expect(!!look.scene, where).toBe(!look.done);
        expect(!!look.check, where).toBe(!!look.scene);
        if (look.then) expect(step.looks.filter((l) => l.scene).map((l) => l.id), where).toEqual(expect.arrayContaining(look.then));
      }
    }
  });

  it('every "turn until" step in the lessons and the guide says what to look for', () => {
    const scenes: Scene[] = [];
    for (const lesson of MIRROR_LESSONS) for (const slide of lesson.slides) if (slide.scene) scenes.push(slide.scene);
    for (const step of FIX_STEPS) for (const look of step.looks) if (look.scene) scenes.push(look.scene);
    const groups = scenes.flatMap((s) => sceneMoves(s));
    expect(groups.filter((g) => g.adjust && !g.hint).map((g) => g.label)).toEqual([]);
    expect(groups.some((g) => g.adjust)).toBe(true);
    expect(groups.some((g) => g.until)).toBe(true);
  });
});
