// Copying an example onto a real cube, one small step at a time.
//
// The screen cannot see the learner's cube. So it shows one thing to do, waits
// for "done", and now and then asks what the learner's cube looks like:
//
//   ready  -> hold your cube with the tall center on top
//   move   -> one turn of a fixed trick: copy it exactly
//   trick  -> a whole trick on one card, for a learner who knows it by heart
//   adjust -> "turn the top until…": the example shows one way, yours may differ
//   ask    -> "is the corner flat now?"  yes: go on.  no: the same moves again
//   lost   -> still no, after more rounds than it can take: a turn went wrong
//   done
//
// Pure: no drawing and no React, so it can be tested on its own.

import type { MoveGroup } from './scene';

export type CopyStep =
  | { kind: 'ready' }
  /** Copy the move at index `at` (counted over all groups). `round` counts the "no" answers so far, from 1. */
  | { kind: 'move'; group: number; at: number; round?: number }
  | { kind: 'trick'; group: number; round?: number }
  | { kind: 'adjust'; group: number }
  | { kind: 'ask'; group: number; round?: number }
  | { kind: 'lost'; group: number }
  | { kind: 'done' };

/** Turned the wrong way? These turns put it right: the first one takes it back, the second one does it. */
export const afterWrongWay = (move: string): string[] => [move, move];

const sameGroup = (a: MoveGroup, b: MoveGroup): boolean => a.label === b.label && a.until === b.until && !!a.adjust === !!b.adjust && a.moves.join(' ') === b.moves.join(' ');

export class CopyPlan {
  /** Index of each group's first move, counted over all groups. */
  readonly starts: number[];
  readonly moves: string[];

  /** `known`: the names of the tricks this learner does without looking at every turn. */
  constructor(
    readonly groups: readonly MoveGroup[],
    private readonly known: ReadonlySet<string> = new Set(),
  ) {
    let n = 0;
    this.starts = groups.map((g) => {
      const start = n;
      n += g.moves.length;
      return start;
    });
    this.moves = groups.flatMap((g) => g.moves);
  }

  /** The first step of a group; past the last group, done. */
  enter(group: number, round?: number): CopyStep {
    if (group >= this.groups.length) return { kind: 'done' };
    const g = this.groups[group];
    if (g.adjust) return { kind: 'adjust', group };
    const again = round && round > 1 ? { round } : {};
    if (g.trick && this.known.has(g.label ?? '')) return { kind: 'trick', group, ...again };
    return { kind: 'move', group, at: this.starts[group], ...again };
  }

  /** Is this one of this plan's steps? A saved place can come from an older version of the example. */
  has(step: CopyStep): boolean {
    if (step.kind === 'ready' || step.kind === 'done') return true;
    const g = this.groups[step.group];
    if (!g) return false;
    switch (step.kind) {
      case 'adjust':
        return !!g.adjust;
      case 'ask':
      case 'lost':
        return !!g.until;
      case 'trick':
        return !!g.trick;
      case 'move':
        return !g.adjust && step.at >= this.starts[step.group] && step.at < this.starts[step.group] + g.moves.length;
      default:
        return false;
    }
  }

  /** The last step of a group, for going back into it. */
  private last(group: number): CopyStep {
    if (group < 0) return { kind: 'ready' };
    const first = this.enter(group);
    return first.kind === 'move' ? { ...first, at: this.starts[group] + this.groups[group].moves.length - 1 } : first;
  }

  private after(step: Extract<CopyStep, { group: number }>): CopyStep {
    const { group } = step;
    if (!this.groups[group].until) return this.enter(group + 1);
    const round = 'round' in step ? step.round : undefined;
    return round ? { kind: 'ask', group, round } : { kind: 'ask', group };
  }

  /** The learner did this step. */
  next(step: CopyStep): CopyStep {
    switch (step.kind) {
      case 'ready':
        return this.enter(0);
      case 'move':
        return step.at + 1 < this.starts[step.group] + this.groups[step.group].moves.length ? { ...step, at: step.at + 1 } : this.after(step);
      case 'trick':
      case 'adjust':
        return this.after(step);
      default:
        return step;
    }
  }

  /**
   * The answer to an "is your cube there yet?" question. No means the same moves once more,
   * until that has been tried as often as it can take.
   */
  answer(step: Extract<CopyStep, { kind: 'ask' }>, yes: boolean): CopyStep {
    if (yes) return this.enter(step.group + 1);
    const round = step.round ?? 1;
    return round < (this.groups[step.group].most ?? 1) ? this.enter(step.group, round + 1) : { kind: 'lost', group: step.group };
  }

  /** One step back. Questions are skipped on the way back. */
  back(step: CopyStep): CopyStep {
    switch (step.kind) {
      case 'move':
        return step.at > this.starts[step.group] ? { ...step, at: step.at - 1 } : this.last(step.group - 1);
      case 'trick':
      case 'adjust':
        return this.last(step.group - 1);
      case 'ask':
      case 'lost':
        return this.last(step.group);
      case 'done':
        return this.last(this.groups.length - 1);
      default:
        return step;
    }
  }

  /** How many moves come before this step: where the cube should be when it starts. */
  movesBefore(step: CopyStep): number {
    switch (step.kind) {
      case 'ready':
        return 0;
      case 'move':
        return step.at;
      case 'trick':
      case 'adjust':
        return this.starts[step.group];
      case 'ask':
      case 'lost':
        return this.starts[step.group] + this.groups[step.group].moves.length;
      case 'done':
        return this.moves.length;
    }
  }

  /** The moves to show turning at this step. */
  showing(step: CopyStep): string[] {
    if (step.kind === 'move') return [this.moves[step.at]];
    if (step.kind === 'adjust' || step.kind === 'trick') return [...this.groups[step.group].moves];
    return [];
  }

  /** Which round of a repeated trick this group is: 2 of 6 for the Righty Move done six times in a row. */
  round(group: number): { index: number; of: number } {
    let first = group;
    while (first > 0 && sameGroup(this.groups[first - 1], this.groups[group])) first--;
    let end = group + 1;
    while (end < this.groups.length && sameGroup(this.groups[end], this.groups[group])) end++;
    return { index: group - first + 1, of: end - first };
  }

  /** Where a step sits in its trick: turn 2 of 4, the first time of two. */
  place(step: Extract<CopyStep, { kind: 'move' }>): { index: number; of: number; time: number; times: number } {
    const g = this.groups[step.group];
    const times = g.times ?? 1;
    const of = g.moves.length / times;
    const n = step.at - this.starts[step.group];
    return { index: (n % of) + 1, of, time: Math.floor(n / of) + 1, times };
  }
}
