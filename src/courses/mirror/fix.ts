// "Fix my cube": a guide for solving a real mirror cube that is already mixed up.
// The page cannot see the learner's cube, so at every step it asks what the cube
// looks like and shows an example of that case, one move at a time.

import type { StageId } from '../../cube/solver';
import type { Scene } from '../types';
import { CASES } from './cases';
import { MID_EDGES, ROOF_CORNERS, ROOF_EDGES, ROOF_TRICK, SEND_LEFT, SEND_RIGHT, THIN_CORNERS, THIN_TILES, demo, partsOf, story } from './scenes';

/** One thing the learner might see on their own cube. */
export interface FixLook {
  id: string;
  /** What they see, in a few words. */
  label: string;
  hint?: string;
  /** What to do about it. **bold** and `R U R' U'` are understood. */
  todo: string[];
  /** The example to copy. None when this look means the step is already done. */
  scene?: Scene;
  /** Picking this means the step is finished. */
  done?: boolean;
}

export interface FixStep {
  stage: StageId;
  title: string;
  /** What the step builds, in one line. */
  goal: string;
  goalScene: Scene;
  /** The question that leads to the looks. */
  ask: string;
  looks: FixLook[];
  /** Said under the looks, for steps that go piece by piece. */
  repeat?: string;
  /** The lesson that teaches this step in full. */
  lesson: string;
  /** A picture under the question: what "level" looks like. */
  figure?: 'level';
}

const middleRight = CASES.middleAlign.parts;

export const FIX_READY_SCENE: Scene = story(0, { glow: ['U'], dimRest: true, view: 'top' });
export const FIX_SOLVED_SCENE: Scene = { spin: true, xray: false };

export const FIX_STEPS: FixStep[] = [
  {
    stage: 'tower',
    title: 'The tower',
    goal: 'Four thin tiles around the thick center, flat side up.',
    goalScene: story(1, { glow: THIN_TILES, view: 'top' }),
    ask: 'Find a **thin tile**: one of the flattest edge pieces. Where is it?',
    looks: [
      {
        id: 'middle',
        label: 'In the middle layer',
        hint: 'Between the roof and the floor',
        todo: ['Turn the side it sits on. The tile swings up next to the thick center.'],
        scene: demo('towerLift'),
      },
      {
        id: 'taken',
        label: 'Its spot on top is taken',
        hint: 'Another tile is already there',
        todo: ['First turn the **top** to bring an empty spot. Then lift the tile.'],
        scene: demo('towerRoom', 0, 2),
      },
      {
        id: 'floor',
        label: 'On the floor',
        hint: 'Lying flat on the bottom',
        todo: ['Check that the spot above it is empty.', 'Then turn its side **twice**. It flips up to the top.'],
        scene: demo('towerFlip', 0, 1, { view: 'front' }),
      },
      {
        id: 'standing',
        label: 'Standing up on its thin side',
        hint: 'On a side, not lying flat',
        todo: ['Turn its side **once**. It tips into the middle layer.', 'Now it is in the middle layer. Lift it up.'],
        scene: demo('towerTip', 0, 2),
      },
    ],
    repeat: 'One tile at a time, until all four are up around the thick center.',
    lesson: 'tower',
  },
  {
    stage: 'cross',
    title: 'The thin cross',
    goal: 'A flat plus sign on the floor, every arm level with its wall.',
    goalScene: story(2, { glow: THIN_TILES, view: 'below' }),
    ask: 'Pick any tile of the tower.',
    looks: [
      {
        id: 'tile',
        label: 'A tile in the tower',
        hint: 'Any of the four',
        todo: ['Turn the top until the tile’s side wall is **level** with the center below it.', 'Then turn that side **twice**. The tile drops to the floor.'],
        scene: demo('crossAll', 0, 2, { view: 'front', glow: ['DF'] }),
      },
    ],
    repeat: 'Do the same for all four tiles. Then tip your cube and check the floor.',
    lesson: 'cross',
    figure: 'level',
  },
  {
    stage: 'corners',
    title: 'Floor corners',
    goal: 'The whole floor is one flat slab.',
    goalScene: story(3, { glow: THIN_CORNERS, view: 'below' }),
    ask: 'Find a **thin corner**: a corner with one very thin side. Where is it?',
    looks: [
      {
        id: 'roof',
        label: 'Up on the roof',
        todo: ['Turn the top until it sits right **above** its home. Hold that spot at the **front-right**.', "Do the Righty Move `R U R' U'` until the corner drops in flat."],
        scene: demo('cornerPark', 0, 2),
      },
      {
        id: 'twisted',
        label: 'It went in, but twisted',
        hint: 'After a Righty Move',
        todo: ['Keep going! Do the Righty Move again until it sits flat. It takes 1, 3 or 5 goes.'],
        scene: demo('cornerThree', 0, 1),
      },
      {
        id: 'stuck',
        label: 'Stuck in the wrong floor spot',
        todo: ['Hold it at the **front-right** and do one Righty Move. It pops up to the roof.', 'Now it is on the roof. Put it in properly.'],
        scene: demo('cornerPop', 0, 9),
      },
    ],
    repeat: 'One corner at a time, until all four are in.',
    lesson: 'corners',
  },
  {
    stage: 'middle',
    title: 'Middle layer',
    goal: 'Four edges fill the middle layer. Two layers done!',
    goalScene: story(4, { glow: MID_EDGES }),
    ask: 'Find a roof edge with **no thick side**. Turn the top until its wall is level with the center below. Which wall does its top side match?',
    looks: [
      {
        id: 'right',
        label: 'The wall on the right',
        todo: ['Hold that center facing you.', 'Push it away and up, then tuck it in.'],
        scene: demo('middleAlign', 0, 2, { alg: [...partsOf([middleRight[0]]), ...SEND_RIGHT] }),
      },
      {
        id: 'left',
        label: 'The wall on the left',
        todo: ['Hold that center facing you.', 'The same idea, in a mirror.'],
        scene: demo('middleLeft', 0, 1, { alg: SEND_LEFT }),
      },
      {
        id: 'stuck',
        label: 'No edge like that on the roof',
        hint: 'One is stuck in the middle layer',
        todo: ['Hold the stuck edge at the **front-right** and do the “wall on the right” moves. It pops up to the roof.', 'Now it is on the roof. Put it in properly.'],
        scene: demo('middlePop', 0, 9),
      },
    ],
    repeat: 'One edge at a time, until all four are in.',
    lesson: 'middle',
    figure: 'level',
  },
  {
    stage: 'topcross',
    title: 'Roof cross',
    goal: 'A flat cross on the roof.',
    goalScene: story(5, { glow: ROOF_EDGES, view: 'top' }),
    ask: 'Look down on the roof. Which edges are **flat**, level with the thick center?',
    looks: [
      {
        id: 'line',
        label: 'Two make a line',
        todo: ['Turn the top so the line goes **left to right**.', "Do `F`, then the Righty Move, then `F'`."],
        scene: demo('roofLine', 0, 1, { alg: ROOF_TRICK, view: 'top', glow: ['@UL', '@UR'] }),
      },
      {
        id: 'bend',
        label: 'Two make a corner shape',
        todo: ['Turn the top so they are at the **back** and the **left**.', 'Do the same trick. Now you have a line.'],
        scene: demo('roofBend', 0, 1, { alg: ROOF_TRICK, view: 'top', glow: ['@UB', '@UL'] }),
      },
      {
        id: 'dot',
        label: 'None of them',
        hint: 'Just the center',
        todo: ['Do the trick from any side. Then go on: corner shape, line, cross.'],
        scene: demo('roofDot', 0, 9, { view: 'top', glow: ['U'] }),
      },
      { id: 'done', label: 'All four: a cross!', todo: ['This step is done already.'], done: true },
    ],
    lesson: 'topcross',
  },
  {
    stage: 'topedges',
    title: 'Roof edges',
    goal: 'Every arm of the roof cross is level with its wall.',
    goalScene: story(6, { glow: ROOF_EDGES }),
    ask: 'Turn the top slowly until **two** roof edges are level with their walls. Where are those two?',
    looks: [
      {
        id: 'next',
        label: 'Next to each other',
        todo: ['Hold the cube so they are at the **back** and the **right**.', "Do `R U R' U R U2 R'`. Then turn the top until all four match."],
        scene: demo('edgesSwap', 0, 2, { glow: ['@UB', '@UR'] }),
      },
      {
        id: 'across',
        label: 'Across from each other',
        todo: ['Do the same moves once from any side.', 'Count again. Now the matching two are next to each other.'],
        scene: demo('edgesAcross', 0, 9, { glow: ROOF_EDGES }),
      },
      { id: 'done', label: 'All four match!', todo: ['This step is done already.'], done: true },
    ],
    lesson: 'topedges',
    figure: 'level',
  },
  {
    stage: 'topcorners',
    title: 'Roof corners',
    goal: 'Every roof corner in its own spot. Twisted is fine.',
    goalScene: story(7, { glow: ROOF_CORNERS }),
    ask: 'A corner is **home** when its three sizes match the three centers around it, even if it is twisted. How many are home?',
    looks: [
      {
        id: 'one',
        label: 'Just one',
        todo: ['Hold the home corner at the **front-right**.', "Do `U R U' L' U R' U' L`. Not done? Do it once more."],
        scene: demo('cornersOnce', 0, 1),
      },
      {
        id: 'none',
        label: 'None',
        todo: ['Do the moves once from any side. Then look again: one corner will be home.'],
        scene: demo('cornersNone', 0, 9),
      },
      { id: 'done', label: 'All four', todo: ['This step is done already.'], done: true },
    ],
    lesson: 'topcorners',
  },
  {
    stage: 'twist',
    title: 'Final twists',
    goal: 'Smooth on all six sides. Solved!',
    goalScene: { xray: false },
    ask: 'Some roof corners are **twisted**: they stick up instead of lying flat. Where are you?',
    looks: [
      {
        id: 'first',
        label: 'Starting: the floor is still flat',
        hint: 'No corner untwisted yet',
        todo: [
          'Turn the whole cube so a twisted corner is at the **front-right** of the roof.',
          "Do the Down Move `R' D' R D` until that corner lies flat. It takes 2 or 4 goes.",
          'The floor looks broken now. That is normal!',
        ],
        scene: demo('twistTwo', 0, 1),
      },
      {
        id: 'next',
        label: 'The floor looks broken',
        hint: 'One corner is flat, another is still twisted',
        todo: [
          'Do **not** turn the whole cube.',
          'Turn **only the top** until the next twisted corner is at the front-right.',
          'Then the Down Move again, until it lies flat too.',
        ],
        scene: demo('twistTwo', 1, 2),
      },
      {
        id: 'last',
        label: 'Every roof corner lies flat',
        hint: 'The top may not line up yet',
        todo: ['Turn the top until everything lines up. Solved!'],
        scene: demo('twistTwo', 3, 1),
      },
    ],
    lesson: 'twist',
  },
];
