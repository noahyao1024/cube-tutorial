import type { StageId } from '../cube/solver';
import type { OrbitMode, ViewName } from '../view/Stage';

/** A named group of moves, shown together under one label. */
export interface AlgPart {
  label?: string;
  moves: string;
  /** What these moves are for, in a sentence. */
  hint?: string;
  /**
   * The moves depend on the learner's own cube ("turn the top until…"). The example shows one way;
   * someone copying it onto a real cube is told what to look for, not to copy the exact turns.
   */
  adjust?: boolean;
  /** For a "turn until" step that may never come true: what that means. The learner then starts the step's question again. */
  never?: string;
  /** A trick with a name, always the same turns. Someone who knows it by heart gets it on one card. */
  trick?: boolean;
  /** `moves` holds the trick this many times. */
  times?: number;
  /** A question about the learner's own cube, asked after these moves. "No" means: the same moves again. */
  until?: string;
  /** How many rounds it can take, at most. After that a "no" means that a turn went wrong. Default 1. */
  most?: number;
  /** In the "Fix my cube" guide: the answer to go on with after that "no". */
  no?: string;
}

/** What the 3D cube shows on a slide. */
export interface Scene {
  /** Start position as text (CubeState.serialize). Default: solved. */
  state?: string;
  /** Moves made instantly before the slide starts. */
  setup?: string;
  /** Moves the learner can play, pause and step through. */
  alg?: string | AlgPart[];
  /** Pieces to light up: home names ("DF"), "@UF" for whatever sits there, or "centers", "edges", "corners", "layer:D". */
  glow?: string[];
  /** Gray out every piece that is not glowing. */
  dimRest?: boolean;
  /** How to hold your own cube before copying the moves, when "like the one on the screen" would be wrong. */
  hold?: string;
  /** Force the X-ray colors on or off when the slide opens. */
  xray?: boolean;
  /** Name the six sides around the cube, in words or with the letters cubers use. */
  labels?: 'words' | 'letters';
  view?: ViewName;
  /** From where to look once the moves are made, when the piece has gone out of sight. */
  end?: ViewName;
  /** What a small picture of the scene shows, where that is not what the big cube shows once it is lined up. */
  poster?: { view?: ViewName; glow?: string[]; /** As the scene starts, before anything is lined up. */ start?: boolean };
  orbit?: OrbitMode;
  autoplay?: boolean;
  /** Milliseconds per turn, when the slide wants its own pace. */
  ms?: number;
  spin?: boolean;
}

export type Task =
  /** Make exactly these moves, `times` times over. */
  | { kind: 'follow'; name: string; alg: string; times?: number }
  /** Solve one step on a fresh cube, with the coach. */
  | { kind: 'practice'; stage: StageId }
  | { kind: 'quiz'; question: string; options: string[]; answer: number; why: string }
  /** Switch the X-ray goggles on. */
  | { kind: 'goggles' };

export interface Slide {
  title: string;
  /** Short paragraphs. **bold** and `R U R' U'` are understood. */
  body: string[];
  /** A sticky note from Mira. */
  tip?: string;
  scene?: Scene;
  task?: Task;
  /** Extra under the text: the six sizes, what "smooth" looks like, or the switch for the letters. */
  extra?: 'sizes' | 'smooth' | 'letters';
}

/** How the little step picture is drawn: which pieces are done, which are this step's. */
export interface StepPicture {
  done: string[];
  hot: string[];
  /** "fill": solved. "top": only the upward surface matters. "ring": in place but maybe twisted. */
  style?: 'fill' | 'top' | 'ring';
}

export interface Lesson {
  id: string;
  /** Step number in the method, for the eight solving steps. */
  step?: number;
  title: string;
  blurb: string;
  minutes: number;
  picture: StepPicture;
  slides: Slide[];
}
