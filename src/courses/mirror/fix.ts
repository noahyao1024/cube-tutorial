// "Fix my cube": a guide for solving a real mirror cube that is already mixed up.
// The page cannot see the learner's cube, so at every step it asks what the cube
// looks like and shows an example of that case, one small thing at a time.
//
// Every example is copied onto a real cube, so it must work on any cube that looks like that,
// not only on the example's own. tests/kid.test.ts follows them all to the letter on random cubes.

import type { StageId } from '../../cube/solver';
import type { Scene } from '../types';
import { ALL_SMOOTH, CORNER_FLAT, CORNER_IN, EDGE_IN, MID_EDGES, THIN_CORNERS, THIN_TILES, TOP_CORNERS, TOP_EDGES, demo, glowAt, lastPart, story, withCenter } from './scenes';

/** In a list of answers: "the goal of this step is reached". */
export const GOAL = 'goal';

/** One thing the learner might see on their own cube. */
export interface FixLook {
  id: string;
  /** What they see, in a few words. */
  label: string;
  hint?: string;
  /** Said when the example has been copied. It ends in the question that the next answers answer. */
  check: string;
  /** The answers that can follow, GOAL among them. Left out: every answer of the step, and GOAL. Only one: just "go on". */
  then?: string[];
  /** The example to copy. */
  scene: Scene;
  /** Only offered after another answer, never as the first answer of a step. */
  later?: boolean;
}

export interface FixStep {
  stage: StageId;
  title: string;
  /** What the step builds, in one line. */
  goal: string;
  goalScene: Scene;
  /** Is the goal there? A yes-or-no question, for "Check my cube". */
  test: string;
  /** The question that leads to the looks. */
  ask: string;
  looks: FixLook[];
  /** The answer that means "goal reached". */
  yes: string;
  /** The goal cannot be the first answer: the step has a last thing to do. */
  notYet?: boolean;
  /** The lesson that teaches this step in full. */
  lesson: string;
  /** A picture for the notebook: what "smooth" looks like. */
  figure?: 'smooth';
  /** A sticky note for the notebook. */
  tip?: string;
}

const NEXT_TILE = 'That tile is up! Find the next one. Turn the whole cube until its flat face looks at you. Which picture looks like yours?';
const NEXT_CORNER = 'That corner is home! Find the next thin corner. Where is it?';
const NEXT_EDGE = 'That edge is home! Look at the top again. Is one of the edges not smooth with the tall center?';

export const FIX_READY_SCENE: Scene = story(0, { glow: ['U'], dimRest: true, view: 'top' });
export const FIX_SOLVED_SCENE: Scene = { spin: true, xray: false };

export const FIX_STEPS: FixStep[] = [
  {
    stage: 'tower',
    title: 'The tower',
    goal: 'Four thin tiles lie flat around the tall center.',
    goalScene: story(1, { glow: THIN_TILES, view: 'top' }),
    test: 'Look at the top. Do four thin tiles lie flat around the tall center?',
    ask: 'Find a **thin tile**, like the pink ones here. Turn the whole cube until its **flat face** looks at you. Which picture looks like yours?',
    looks: [
      { id: 'right', label: 'The tile is on the right', check: NEXT_TILE, scene: demo('towerRight', 0, 2) },
      { id: 'left', label: 'The tile is on the left', check: NEXT_TILE, scene: demo('towerLeft', 0, 2, { view: 'left' }) },
      {
        id: 'standing',
        label: 'The tile stands in the middle',
        hint: 'At the top or at the bottom',
        check: 'Its flat face still looks at you. Where is the tile now?',
        then: ['right', 'left'],
        scene: (() => {
          const scene = demo('towerStanding', 0, 2);
          const [room, tip] = scene.alg as { moves: string }[];
          return { ...scene, alg: [{ ...room, hint: 'Is there another tile above it? Turn the top until that spot is free.' }, tip] } as Scene;
        })(),
      },
      { id: 'under', label: 'Its flat face looks down', hint: 'The tile lies under the cube', check: NEXT_TILE, scene: demo('towerUnder', 0, 3, { view: 'below', end: 'home' }) },
    ],
    yes: 'All four are up!',
    lesson: 'tower',
  },
  {
    stage: 'cross',
    title: 'The bottom cross',
    goal: 'A flat cross on the bottom. Every arm is smooth with its side.',
    goalScene: story(2, { glow: THIN_TILES, view: 'below' }),
    test: 'Look under your cube. Is there a flat cross, and is every arm smooth with its side?',
    ask: 'Now each tile goes down to the bottom, under the side it fits. Is there a thin tile on top?',
    looks: [
      {
        id: 'tile',
        label: 'Yes, there is a tile',
        check: 'That tile is down! Is there another tile on top?',
        scene: withCenter(glowAt(demo('crossAll', 2, 3, { view: 'front' }), 'UF')),
      },
    ],
    yes: 'No, all four are down!',
    lesson: 'cross',
    figure: 'smooth',
  },
  {
    stage: 'corners',
    title: 'Bottom corners',
    goal: 'The whole bottom is flat. Slide a finger around its sides: no bumps.',
    goalScene: story(3, { glow: THIN_CORNERS, view: 'below' }),
    test: 'Is the whole bottom flat, and smooth all the way around?',
    ask: 'Find a **thin corner** that is not home yet. It looks like a little book. Where is it?',
    looks: [
      {
        id: 'standing',
        label: 'On top, standing up',
        hint: 'Like a book on a shelf',
        check: 'Your corner is right above its home. Where is it?',
        then: ['right', 'left'],
        scene: withCenter(demo('cornerRight', 0, 2)),
      },
      {
        id: 'flat',
        label: 'On top, lying flat',
        hint: 'Like a book on a table',
        check: 'Now your corner stands up, like a book on a shelf.',
        then: ['standing'],
        scene: demo('cornerFlat', 0, 3),
      },
      {
        id: 'stuck',
        label: 'In the bottom, but not right',
        hint: 'It is twisted, or you feel a bump',
        check: 'Now your corner is on top. How does it sit?',
        then: ['standing', 'flat'],
        scene: demo('cornerStuck', 0, 2),
      },
      { id: 'right', label: 'On the right', later: true, check: NEXT_CORNER, scene: lastPart(demo('cornerRight', 2, 1), { until: CORNER_IN, no: 'stuck' }) },
      { id: 'left', label: 'On the left', later: true, check: NEXT_CORNER, scene: lastPart(demo('cornerLeft', 2, 1, { view: 'left' }), { until: CORNER_IN, no: 'stuck' }) },
    ],
    yes: 'All four are in!',
    lesson: 'corners',
    figure: 'smooth',
  },
  {
    stage: 'middle',
    title: 'Middle layer',
    goal: 'Four edges fill the middle. Slide a finger around: two smooth layers!',
    goalScene: story(4, { glow: MID_EDGES, view: 'low' }),
    test: 'Slide a finger around the middle layer. Is it smooth all the way around?',
    ask: 'Look at the four edges on top. Is one of them **not** smooth with the tall center?',
    looks: [
      {
        id: 'found',
        label: 'Yes, I found one',
        hint: 'You feel a bump between them',
        check: 'Which center sticks out as far as your edge is tall? Not sure? Just try one!',
        then: ['right', 'left'],
        scene: withCenter(lastPart(demo('edgeRight', 0, 2), { never: 'Never smooth? Then this edge belongs on top. Pick another one.' })),
      },
      {
        id: 'stuck',
        label: 'No, but the middle has a bump',
        hint: 'An edge is stuck there',
        check: 'That edge is on top now. Next, it goes home.',
        then: ['found'],
        scene: demo('edgeStuck', 0, 2),
      },
      { id: 'right', label: 'The center on the right', later: true, check: NEXT_EDGE, scene: withCenter(lastPart(demo('edgeRight', 2, 1), { until: EDGE_IN, no: 'wrongRight' }), 'R') },
      { id: 'left', label: 'The center on the left', later: true, check: NEXT_EDGE, scene: withCenter(lastPart(demo('edgeLeft', 2, 1, { view: 'left' }), { until: EDGE_IN, no: 'wrongLeft' }), 'L') },
      // Guessed wrong: the same moves the other way round, twice. Once takes it out, once more takes it home.
      { id: 'wrongRight', label: 'It belongs on the left', later: true, check: NEXT_EDGE, scene: lastPart(demo('edgeSentRight', 0, 2, { view: 'left' }), { until: EDGE_IN }) },
      { id: 'wrongLeft', label: 'It belongs on the right', later: true, check: NEXT_EDGE, scene: lastPart(demo('edgeSentLeft', 0, 2), { until: EDGE_IN }) },
    ],
    yes: 'The middle is smooth!',
    lesson: 'middle',
    figure: 'smooth',
  },
  {
    stage: 'topcross',
    title: 'The top cross',
    goal: 'A flat cross on top.',
    goalScene: story(5, { glow: TOP_EDGES, view: 'top' }),
    test: 'Look at the top. Is there a flat cross?',
    ask: 'Look down on the top. Which edges are **flat**, as high as the tall center?',
    looks: [
      { id: 'dot', label: 'None', check: 'Now two edges are flat, like an L.', then: ['bend'], scene: demo('topDot', 0, 1, { view: 'top', glow: ['U'], poster: { glow: [] } }) },
      { id: 'bend', label: 'Two, like an L', check: 'Now two flat edges make a line.', then: ['line'], scene: glowAt(demo('topL', 0, 2, { view: 'top' }), 'UB', 'UL') },
      { id: 'line', label: 'Two, in a line', check: 'Now you have a flat cross!', then: [GOAL], scene: glowAt(demo('topLine', 0, 2, { view: 'top' }), 'UL', 'UR') },
    ],
    yes: 'All four: a cross!',
    lesson: 'topcross',
  },
  {
    stage: 'topedges',
    title: 'Match the cross',
    goal: 'Every arm of the cross is smooth with its side.',
    goalScene: story(6, { glow: TOP_EDGES, view: 'top' }),
    test: 'Turn the top. Can all four arms of the cross be smooth with their sides?',
    ask: 'Turn the top slowly. Stop when **two** arms of the cross are smooth with their sides, or all four. What do you see?',
    looks: [
      { id: 'next', label: 'Two, next to each other', check: 'All four arms are smooth with their sides!', then: [GOAL], scene: { ...glowAt(demo('armsNext', 1, 3), 'UB', 'UR'), poster: { view: 'top', start: true } } },
      {
        id: 'across',
        label: 'Two, across from each other',
        check: 'Now turn the top slowly again, until two arms next to each other are smooth.',
        then: ['next'],
        scene: demo('armsAcross', 1, 1, { glow: ['@UR', '@UL'], poster: { view: 'top' } }),
      },
    ],
    yes: 'All four are smooth!',
    lesson: 'topedges',
    figure: 'smooth',
  },
  {
    stage: 'twist',
    title: 'Flat corners',
    goal: 'The whole top is flat, corners too.',
    goalScene: story(7, { glow: TOP_CORNERS }),
    test: 'Is the whole top flat, corners too?',
    ask: 'Look at the four corners on top. Is one of them **too low**?',
    looks: [
      {
        id: 'corner',
        label: 'Yes, one is too low',
        hint: 'Or more than one',
        check: 'That corner is flat! The bottom looks broken now. That is normal. Is another corner too low?',
        then: ['corner', 'flat'],
        scene: glowAt(lastPart(demo('twistTwo', 0, 2), { until: CORNER_FLAT, most: 2 }), 'UFR'),
      },
      { id: 'flat', label: 'No, the whole top is flat', check: 'All flat on top, and the bottom is whole again!', then: [GOAL], scene: demo('twistTwo', 4, 1, { glow: TOP_EDGES, poster: { glow: TOP_CORNERS } }) },
    ],
    yes: 'All flat!',
    notYet: true,
    lesson: 'twist',
    tip: 'Put a small sticker on the side that faces you. Then you always know where the front is, also after a break.',
  },
  {
    stage: 'topcorners',
    title: 'Last corners',
    goal: 'Smooth on all six sides. Solved!',
    goalScene: { xray: false },
    test: 'Is the whole cube smooth?',
    ask: 'Slide a finger over each corner on top, on both sides. A corner with **no bump** is home. How many are home?',
    looks: [
      { id: 'one', label: 'Just one', check: 'Smooth on all six sides. You did it!', then: [GOAL], scene: glowAt(lastPart(demo('lastOnce', 0, 2), { until: ALL_SMOOTH, most: 2 }), 'UFR') },
      { id: 'none', label: 'None', check: 'Now feel all four corners again. One of them is home.', then: ['one'], scene: demo('lastNone', 0, 1, { glow: TOP_CORNERS, poster: { glow: [] } }) },
    ],
    yes: 'All four. It is solved!',
    lesson: 'topcorners',
    figure: 'smooth',
  },
];

/** The answers a step starts with: ids of looks, and GOAL. */
export const firstAnswers = (step: FixStep): string[] => [...step.looks.filter((l) => !l.later).map((l) => l.id), ...(step.notYet ? [] : [GOAL])];

/** The answers after an example. */
export const nextAnswers = (step: FixStep, look: FixLook): string[] => look.then ?? firstAnswers(step);

/**
 * "Check my cube" asks about the goals from the bottom up. The first one that is not there is the step to do.
 * It starts with the second: building the cross takes the tower apart, so the tower only counts when there is no cross.
 */
export const CHECK_FIRST = 2;

/** After an answer: the step whose goal to ask about next, or the step to go to (one past the last: solved). */
export function checkAfter(step: number, yes: boolean): { ask: number } | { go: number } {
  if (step === 1) return { go: yes ? 2 : 1 };
  if (step === 2 && !yes) return { ask: 1 };
  if (!yes) return { go: step };
  return step === FIX_STEPS.length ? { go: step + 1 } : { ask: step + 1 };
}
