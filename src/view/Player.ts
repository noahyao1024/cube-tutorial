import type { CubeState } from '../cube/state';
import { invertMove } from '../cube/notation';
import type { Stage } from './Stage';

/** Plays a list of moves on a stage: play, pause, one step either way, jump. */
export class Player {
  /** Moves finished so far. */
  index = 0;
  /** Move turning right now, or -1. */
  active = -1;
  playing = false;
  ms: number;

  private run = 0;

  constructor(
    private readonly stage: Stage,
    private readonly base: CubeState,
    readonly moves: readonly string[],
    private readonly notify: () => void,
    private readonly onTurn: () => void = () => undefined,
    ms = 480,
  ) {
    this.ms = ms;
    stage.setState(base);
  }

  get atEnd(): boolean {
    return this.index >= this.moves.length;
  }

  private async forward(): Promise<boolean> {
    if (this.atEnd || this.active >= 0) return false;
    this.active = this.index;
    this.notify();
    this.onTurn();
    const ok = await this.stage.turn(this.moves[this.index], this.ms);
    this.active = -1;
    if (ok) this.index++;
    this.notify();
    return ok;
  }

  async next(): Promise<void> {
    this.pause();
    await this.forward();
  }

  async back(): Promise<void> {
    this.pause();
    if (this.index === 0 || this.active >= 0) return;
    this.active = this.index - 1;
    this.notify();
    this.onTurn();
    const ok = await this.stage.turn(invertMove(this.moves[this.index - 1]), this.ms);
    this.active = -1;
    if (ok) this.index--;
    this.notify();
  }

  async play(): Promise<void> {
    if (this.playing) return;
    if (this.atEnd) this.jump(0);
    const run = ++this.run;
    this.playing = true;
    this.notify();
    while (this.playing && run === this.run && !this.atEnd) {
      if (!(await this.forward())) break;
      await new Promise((r) => setTimeout(r, Math.min(180, this.ms / 3)));
    }
    if (run === this.run) {
      this.playing = false;
      this.notify();
    }
  }

  pause(): void {
    if (!this.playing) return;
    this.playing = false;
    this.run++;
    this.notify();
  }

  /** Show the position after `count` moves, with no animation. */
  jump(count: number): void {
    this.playing = false;
    this.run++;
    this.active = -1;
    this.index = Math.max(0, Math.min(this.moves.length, count));
    this.stage.setState(this.base.clone().apply(this.moves.slice(0, this.index)));
    this.notify();
  }

  dispose(): void {
    this.playing = false;
    this.run++;
    this.stage.cancel();
  }
}
