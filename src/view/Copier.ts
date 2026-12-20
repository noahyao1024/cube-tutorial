import type { CubeState } from '../cube/state';
import type { Stage } from './Stage';

const wait = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Shows one step of a copy-along on a stage. The turn plays over and over,
 * so a learner who looks up from their own cube at any moment sees it.
 */
export class Copier {
  ms = 700;
  private run = 0;

  constructor(
    private readonly stage: Stage,
    private readonly base: CubeState,
    private readonly moves: readonly string[],
  ) {}

  /**
   * Put the cube where it is after `count` moves, point the arrow at the first of `turning`,
   * and, if `loop`, play those turns again and again.
   */
  show(count: number, turning: readonly string[], loop: boolean): void {
    const run = ++this.run;
    const from = this.base.clone().apply(this.moves.slice(0, count));
    this.stage.setState(from);
    this.stage.setArrow(turning[0] ?? null);
    if (!loop || turning.length === 0) return;
    void (async () => {
      for (;;) {
        await wait(650);
        for (const move of turning) {
          if (run !== this.run) return;
          this.stage.setArrow(move);
          if (!(await this.stage.turn(move, this.ms)) || run !== this.run) return;
          if (turning.length > 1) await wait(220);
        }
        await wait(1300);
        if (run !== this.run) return;
        this.stage.setState(from);
        this.stage.setArrow(turning[0]);
      }
    })();
  }

  dispose(): void {
    this.run++;
    this.stage.cancel();
    this.stage.setArrow(null);
  }
}
