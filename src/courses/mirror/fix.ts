// "Fix my cube": a guide for solving a real mirror cube that is already mixed up.
// The page cannot see the learner's cube, so at every step it asks what the cube
// looks like and shows an example of that case, one move at a time.

import type { StageId } from '../../cube/solver';
import type { Scene } from '../types';
import { HOLD, MID_EDGES, RIGHTY, ROOF_CORNERS, ROOF_EDGES, ROOF_TRICK, SEND_LEFT, SEND_RIGHT, THIN_CORNERS, THIN_TILES, demo, standingCornerScene, story } from './scenes';

/** One thing the learner might see on their own cube. */
export interface FixLook {
  id: string;
  /** What they see, in a few words. */
  label: string;
  hint?: string;
  /** What to do about it. **bold** and `R U R' U'` are understood. */
  todo: string[];
  /** Said when the example has been copied: what to look for on the real cube. Every example has one. */
  check?: string;
  /**
   * The looks that can follow, for an example that does not reach the goal. The learner is offered only these,
   * and just "go on" when there is one. An empty list: the goal is reached. Left out: any look, or the goal.
   */
  then?: string[];
  /** The step to go back to when the goal is not reached after all. */
  redo?: number;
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

// Every example below is copied onto a real cube, so it must work on any cube that looks like that,
// not only on the example's own. tests/kid.test.ts follows them all to the letter on random cubes.

const TILE_UP = 'That tile is up, flat side on top! Find the next thin tile. Where is it?';
// A wrong guess between left and right turns the edge around on its way out, so after that it always goes right.
const EDGE_IN = 'Slide a finger across its walls. A bump? Tap C to take it out, then send it to the right. Smooth? It is home! Find the next edge.';
const CROSS_YET = 'Is there a flat cross on the roof? Goal reached! If not, tap what you see.';
const LEVEL_YET = 'Are all four roof edges level with their walls? Goal reached! If not, tap what you see.';
const ALL_HOME = 'All four corners are home. Goal reached!';
const TWIST_ON = 'Keep holding your cube the same way. What does the roof look like now?';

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
        todo: [
          'Its **flat side** shows on one wall. It touches a second wall too: that is the one to turn.',
          'Is another tile sitting above that second wall? Turn the **top** first, to bring an empty spot.',
          'Then turn the second wall. The tile swings up, flat side on top.',
        ],
        check: TILE_UP,
        scene: demo('towerRoom', 0, 2),
      },
      {
        id: 'floor',
        label: 'On the floor',
        hint: 'Lying flat on the bottom',
        todo: ['Is another tile sitting above it? Turn the **top** first, to bring an empty spot.', 'Then turn its side **twice**. It flips up to the top.'],
        check: TILE_UP,
        scene: demo('towerFlipRoom', 0, 2, { view: 'front' }),
      },
      {
        id: 'standing',
        label: 'Standing up on its thin side',
        hint: 'On the floor or on the roof, not lying flat',
        todo: ['Is another tile sitting above it? Turn the **top** first, to bring an empty spot.', 'Turn its side **once**. It tips into the middle layer.'],
        check: 'Now the tile is in the middle layer. Next, lift it to the top.',
        then: ['middle'],
        scene: demo('towerTipRoom', 0, 2, { hold: HOLD.standingTile }),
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
        check: 'That tile is down, level with its wall! Pick the next tile of the tower.',
        scene: demo('crossAll', 0, 2, { view: 'front', glow: ['DF', 'F'] }),
      },
    ],
    repeat: 'Do the same for all four tiles. Then tip your cube and check the floor.',
    lesson: 'cross',
    figure: 'level',
  },
  {
    stage: 'corners',
    title: 'Floor corners',
    goal: 'The whole floor is one flat slab. Slide a finger around its walls: no bumps.',
    goalScene: story(3, { glow: THIN_CORNERS, view: 'below' }),
    ask: 'Find a **thin corner**: a corner with one very thin side. Where is it?',
    looks: [
      {
        id: 'standing',
        label: 'On the roof, standing up',
        hint: 'Its thin side is on a wall',
        todo: [
          'Look at its **other** wall, the one that is not thin. Turn the top until that wall is **level** with the center of that side. Now the corner is right above its home.',
          "Hold it at the **front-right**. Do the Righty Move `R U R' U'` until it drops in flat. It can take up to 5 goes.",
        ],
        check: 'Slide a finger along the two walls next to it. A bump? Tap C. Smooth? It is home! Find the next corner.',
        scene: standingCornerScene(),
      },
      {
        id: 'flat',
        label: 'On the roof, lying flat',
        hint: 'Its thin side is on top',
        todo: [
          'Turn the top until it is above a floor spot that is **not done** yet. Hold that spot at the **front-right**.',
          'Do the Righty Move **twice**. Now the corner is back on the roof, standing up.',
        ],
        check: 'Now the corner stands up on the roof. Next, put it in its home.',
        then: ['standing'],
        scene: demo('cornerThree', 0, 1, { alg: [RIGHTY, RIGHTY], hold: HOLD.openSpot }),
      },
      {
        id: 'stuck',
        label: 'In the floor, but not right',
        hint: 'It is twisted, or a wall next to it has a bump',
        todo: ['Hold it at the **front-right** and do one Righty Move. It pops up to the roof.', 'Look at it again up there: is it standing up, or lying flat?'],
        check: 'Now it is up on the roof. Is it standing up, or lying flat?',
        then: ['standing', 'flat'],
        scene: demo('cornerWrong'),
      },
    ],
    repeat: 'One corner at a time, until all four are in.',
    lesson: 'corners',
    figure: 'level',
  },
  {
    stage: 'middle',
    title: 'Middle layer',
    goal: 'Four edges fill the middle layer. Slide a finger around: two smooth layers!',
    goalScene: story(4, { glow: MID_EDGES }),
    ask: 'Find a roof edge with **no thick side**. Turn the top until its wall is level with the center below. Which wall is just as thick as its top side?',
    looks: [
      {
        id: 'right',
        label: 'The wall on the right',
        todo: ['Hold that center facing you.', 'Push it away and up, then tuck it in.'],
        check: EDGE_IN,
        scene: demo('middleRight', 0, 1, { alg: SEND_RIGHT, hold: HOLD.levelEdge }),
      },
      {
        id: 'left',
        label: 'The wall on the left',
        todo: ['Hold that center facing you.', 'The same idea, in a mirror.'],
        check: EDGE_IN,
        scene: demo('middleLeft', 0, 1, { alg: SEND_LEFT, hold: HOLD.levelEdge }),
      },
      {
        id: 'stuck',
        label: 'One is stuck in the middle layer',
        hint: 'A wall has a bump, or the roof has no edge like that',
        todo: ['Hold the stuck edge at the **front-right** and do the “wall on the right” moves. It pops up to the roof.', 'Then look for it on the roof, and put it in properly.'],
        check: 'Now the edge is up on the roof. Turn the top until its wall is level. Which wall is as thick as its top side?',
        then: ['right', 'left'],
        scene: demo('middlePop'),
      },
    ],
    repeat: 'One edge at a time, until all four are in. Not sure which wall? Try one, then feel for a bump.',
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
        check: CROSS_YET,
        scene: demo('roofLine', 0, 1, { alg: ROOF_TRICK, view: 'top', glow: ['@UL', '@UR'] }),
      },
      {
        id: 'bend',
        label: 'Two make a corner shape',
        todo: ['Turn the top so they are at the **back** and the **left**.', 'Do the same trick. Now you have a line.'],
        check: 'Now the two flat edges make a line. Next, turn the line into a cross.',
        then: ['line'],
        scene: demo('roofBend', 0, 1, { alg: ROOF_TRICK, view: 'top', glow: ['@UB', '@UL'] }),
      },
      {
        id: 'dot',
        label: 'None of them',
        hint: 'Just the center',
        todo: ['Do the trick from any side. Then go on: corner shape, line, cross.'],
        check: CROSS_YET,
        scene: demo('roofDot', 0, 9, { view: 'top', glow: ['U'], hold: HOLD.anyWall }),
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
        check: LEVEL_YET,
        scene: demo('edgesSwap', 0, 2, { glow: ['@UB', '@UR'], hold: HOLD.twoLevelEdges }),
      },
      {
        id: 'across',
        label: 'Across from each other',
        todo: ['Do the same moves once from any side.', 'Count again. Now the matching two are next to each other.'],
        check: LEVEL_YET,
        scene: demo('edgesAcross', 0, 9, { glow: ROOF_EDGES, hold: HOLD.anyWall }),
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
    ask: 'Every roof corner has one thick side. When its **other two** sides are as thick as the two centers next to it, it is **home**, even if it is twisted. How many are home?',
    looks: [
      {
        id: 'one',
        label: 'Just one',
        todo: ['Hold the home corner at the **front-right**.', "Do `U R U' L' U R' U' L`. Not done? Do it once more."],
        check: ALL_HOME,
        then: [],
        scene: demo('cornersOnce', 0, 1, { hold: HOLD.homeCorner }),
      },
      {
        id: 'none',
        label: 'None',
        todo: ['Do the moves once from any side. Then look again: one corner will be home.'],
        check: ALL_HOME,
        then: [],
        scene: demo('cornersNone', 0, 9, { hold: HOLD.anyWall }),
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
        check: TWIST_ON,
        then: ['next', 'last'],
        scene: demo('twistTwo', 0, 1, { glow: ['@UFR'], hold: HOLD.twistedCorner }),
      },
      {
        id: 'next',
        label: 'Another roof corner is still twisted',
        hint: 'The floor looks broken, and that is normal',
        todo: [
          'Do **not** turn the whole cube.',
          'Turn **only the top** until the next twisted corner is at the front-right.',
          'Then the Down Move again, until it lies flat too.',
        ],
        check: TWIST_ON,
        then: ['next', 'last'],
        scene: demo('twistTwo', 1, 2, { hold: HOLD.keep }),
      },
      {
        id: 'last',
        label: 'Every roof corner lies flat',
        hint: 'The top may not line up yet',
        todo: ['Turn the top until everything lines up. Solved!', 'Still a bump on a wall? Then a corner is not home yet: go back to step 7.'],
        check: 'Smooth on all six sides? You did it! Still a bump on a wall? Then a corner is not home yet: go back to step 7.',
        then: [],
        redo: 7,
        scene: demo('twistTwo', 3, 1, { glow: [], hold: HOLD.keep }),
      },
    ],
    lesson: 'twist',
  },
];
