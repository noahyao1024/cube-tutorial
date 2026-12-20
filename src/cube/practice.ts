// A practice session: the learner turns the cube, a coach follows along.
//
// The coach keeps a plan (from the solver, or a fixed list of moves). A move
// that is next in the plan ticks it off. Any other move is fine as long as it
// does not undo an earlier, finished step; then the coach simply re-plans.
// A move that would break finished work is a slip, and is refused.

import { isHalfTurn, parseMove } from './notation';
import { type Chunk, levelOf, solve, stageIndex } from './solver';
import type { CubeState } from './state';

export interface MoveResult {
  ok: boolean;
  /** "wrong": not the move asked for. "breaks": would undo a finished step. */
  reason?: 'wrong' | 'breaks';
}

interface Snapshot {
  state: CubeState;
  plan: Chunk[];
  progress: number;
  half: string | null;
  move: string;
}

export interface PracticeOptions {
  /** Finished when the cube reaches this level (see levelOf). Ignored for a fixed plan. */
  goalLevel?: number;
  /** Follow exactly these moves, in order. */
  fixed?: Chunk[];
  /** Refuse moves that undo finished steps. Default true. */
  protect?: boolean;
}

const sameTurn = (a: string, b: string): boolean => {
  const x = parseMove(a);
  const y = parseMove(b);
  return x.axis === y.axis && x.mask === y.mask && ((x.q - y.q) % 4 + 4) % 4 === 0;
};

const sameLayers = (a: string, b: string): boolean => {
  const x = parseMove(a);
  const y = parseMove(b);
  return x.axis === y.axis && x.mask === y.mask;
};

export class Practice {
  state: CubeState;
  /** What is left to do. plan[0] is the current reason-and-moves. */
  plan: Chunk[];
  /** Moves of plan[0] already made. */
  progress = 0;
  /** First quarter of a half turn already made, if any. */
  half: string | null = null;

  private readonly fixed: boolean;
  /** Refuse moves that undo an earlier step. Can be switched while playing. */
  protect: boolean;
  private readonly goalLevel: number;
  private history: Snapshot[] = [];

  constructor(state: CubeState, options: PracticeOptions = {}) {
    this.state = state.clone();
    this.fixed = !!options.fixed;
    this.protect = options.protect ?? true;
    this.goalLevel = options.goalLevel ?? 8;
    this.plan = options.fixed ? options.fixed.map((c) => ({ ...c })) : this.makePlan(this.state);
  }

  private makePlan(state: CubeState): Chunk[] {
    if (levelOf(state) >= this.goalLevel) return [];
    return solve(state).filter((chunk) => stageIndex(chunk.stage) < this.goalLevel);
  }

  get done(): boolean {
    return this.fixed ? this.plan.length === 0 : levelOf(this.state) >= this.goalLevel;
  }

  get current(): Chunk | null {
    return this.plan[0] ?? null;
  }

  /** The next move the coach hopes for, or null when there is no plan left. */
  expected(): string | null {
    if (this.half) return this.half;
    return this.plan[0]?.moves[this.progress] ?? null;
  }

  get canUndo(): boolean {
    return this.history.length > 0;
  }

  private planStage(plan: Chunk[]): number {
    const first = plan.find((chunk) => chunk.stage !== 'hold');
    return first ? stageIndex(first.stage) : 99;
  }

  private remember(move: string): void {
    this.history.push({ state: this.state.clone(), plan: this.plan.slice(), progress: this.progress, half: this.half, move });
    if (this.history.length > 400) this.history.shift();
  }

  private advance(): void {
    this.half = null;
    this.progress++;
    if (this.plan[0] && this.progress >= this.plan[0].moves.length) {
      this.plan = this.plan.slice(1);
      this.progress = 0;
    }
  }

  /** The learner made a move. Is it accepted? If so the session has moved on. */
  tryMove(move: string): MoveResult {
    const want = this.plan[0]?.moves[this.progress] ?? null;

    if (want && !this.half && sameTurn(move, want)) {
      this.remember(move);
      this.state.apply(move);
      this.advance();
      return { ok: true };
    }

    // A half turn may be made as two quarter turns, either way round.
    if (want && isHalfTurn(want) && !isHalfTurn(move) && sameLayers(move, want)) {
      this.remember(move);
      this.state.apply(move);
      if (this.half === null) this.half = move;
      else if (this.half === move) this.advance();
      else this.half = null; // turned back again
      return { ok: true };
    }

    if (this.fixed) return { ok: false, reason: 'wrong' };

    const next = this.state.clone().apply(move);
    const plan = this.makePlan(next);
    const before = this.plan.length ? this.planStage(this.plan) : -1;
    if (this.protect && this.plan.length && this.planStage(plan) < before) return { ok: false, reason: 'breaks' };

    this.remember(move);
    this.state = next;
    this.plan = plan;
    this.progress = 0;
    this.half = null;
    return { ok: true };
  }

  /** Make the expected move for the learner. Returns the move, or null. */
  auto(): string | null {
    const move = this.expected();
    if (!move) return null;
    this.tryMove(move);
    return move;
  }

  /** Take back the last move. Returns the move that was undone, or null. */
  undo(): string | null {
    const last = this.history.pop();
    if (!last) return null;
    this.state = last.state;
    this.plan = last.plan;
    this.progress = last.progress;
    this.half = last.half;
    return last.move;
  }
}
