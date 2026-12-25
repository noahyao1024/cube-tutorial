// Copying an example onto a real cube, one small step at a time.
//
// The screen cannot see the learner's cube. So it shows one thing to do, waits
// for "done", and now and then asks what the learner's cube looks like:
//
//   ready  -> hold your cube like the one on the screen
//   move   -> one turn of a fixed trick: copy it exactly
//   adjust -> "turn the top until…": the example shows one way, yours may differ
//   ask    -> "is the corner flat now?"  yes: go on.  no: the same moves again
//   done
//
// Pure: no drawing and no React, so it can be tested on its own.

import type { MoveGroup } from './scene';

export type CopyStep =
  | { kind: 'ready' }
  /** Copy the move at index `at` (counted over all groups). */
  | { kind: 'move'; group: number; at: number }
  | { kind: 'adjust'; group: number }
  | { kind: 'ask'; group: number }
  | { kind: 'done' };

const sameGroup = (a: MoveGroup, b: MoveGroup): boolean =>
  a.label === b.label && a.until === b.until && !!a.adjust === !!b.adjust && a.moves.join(' ') === b.moves.join(' ');

export class CopyPlan {
  /** Index of each group's first move, counted over all groups. */
  readonly starts: number[];
  readonly moves: string[];

  constructor(readonly groups: readonly MoveGroup[]) {
    let n = 0;
    this.starts = groups.map((g) => {
      const start = n;
      n += g.moves.length;
      return start;
    });
    this.moves = groups.flatMap((g) => g.moves);
  }

  /** The first step of a group; past the last group, done. */
  enter(group: number): CopyStep {
    if (group >= this.groups.length) return { kind: 'done' };
    return this.groups[group].adjust ? { kind: 'adjust', group } : { kind: 'move', group, at: this.starts[group] };
  }

  /** Is this one of this plan's steps? A saved place can come from an older version of the example. */
  has(step: CopyStep): boolean {
    if (step.kind === 'ready' || step.kind === 'done') return true;
    const g = this.groups[step.group];
    if (!g) return false;
    if (step.kind === 'adjust') return !!g.adjust;
    if (step.kind === 'ask') return !!g.until;
    return step.kind === 'move' && !g.adjust && step.at >= this.starts[step.group] && step.at < this.starts[step.group] + g.moves.length;
  }

  /** The last step of a group, for going back into it. */
  private last(group: number): CopyStep {
    if (group < 0) return { kind: 'ready' };
    const g = this.groups[group];
    return g.adjust ? { kind: 'adjust', group } : { kind: 'move', group, at: this.starts[group] + g.moves.length - 1 };
  }

  private after(group: number): CopyStep {
    return this.groups[group].until ? { kind: 'ask', group } : this.enter(group + 1);
  }

  /** The learner did this step. */
  next(step: CopyStep): CopyStep {
    switch (step.kind) {
      case 'ready':
        return this.enter(0);
      case 'move':
        return step.at + 1 < this.starts[step.group] + this.groups[step.group].moves.length ? { ...step, at: step.at + 1 } : this.after(step.group);
      case 'adjust':
        return this.after(step.group);
      default:
        return step;
    }
  }

  /**
   * The answer to an "is your cube there yet?" question.
   * Yes skips any more rounds the example has. No goes on into the example's next round,
   * or, when the example has no more, does the same round again (`again`).
   */
  answer(step: Extract<CopyStep, { kind: 'ask' }>, yes: boolean): { step: CopyStep; again: boolean } {
    const g = step.group;
    const same = (n: number) => n < this.groups.length && sameGroup(this.groups[n], this.groups[g]);
    if (yes) {
      let n = g + 1;
      while (same(n)) n++;
      return { step: this.enter(n), again: false };
    }
    if (same(g + 1)) return { step: this.enter(g + 1), again: false };
    return { step: this.enter(g), again: true };
  }

  /** The step that copies move `n` (counted over all groups), for tapping a keycap. */
  at(n: number): CopyStep {
    if (n >= this.moves.length) return { kind: 'done' };
    let group = this.groups.length - 1;
    while (group > 0 && this.starts[group] > n) group--;
    return this.groups[group].adjust ? { kind: 'adjust', group } : { kind: 'move', group, at: Math.max(n, this.starts[group]) };
  }

  /** One step back. Questions are skipped on the way back. */
  back(step: CopyStep): CopyStep {
    switch (step.kind) {
      case 'move':
        return step.at > this.starts[step.group] ? { ...step, at: step.at - 1 } : this.last(step.group - 1);
      case 'adjust':
        return this.last(step.group - 1);
      case 'ask':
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
      case 'adjust':
        return this.starts[step.group];
      case 'ask':
        return this.starts[step.group] + this.groups[step.group].moves.length;
      case 'done':
        return this.moves.length;
    }
  }

  /** The moves to show turning at this step. */
  showing(step: CopyStep): string[] {
    if (step.kind === 'move') return [this.moves[step.at]];
    if (step.kind === 'adjust') return [...this.groups[step.group].moves];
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

  /** Where a step sits in its group, for "move 2 of 4". */
  place(step: Extract<CopyStep, { kind: 'move' }>): { index: number; of: number } {
    return { index: step.at - this.starts[step.group] + 1, of: this.groups[step.group].moves.length };
  }
}
