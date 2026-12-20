import { invertAlg } from '../../cube/notation';
import type { AlgPart, Lesson, Scene } from '../types';
import { CASES, STORY } from './cases';

type CaseName = keyof typeof CASES;

/** A scene from a generated example: start `skip` parts in, play the next `count` parts. */
function demo(name: CaseName, skip = 0, count = 1, extra: Partial<Scene> = {}): Scene {
  const c = CASES[name];
  return {
    state: c.state,
    setup: c.parts
      .slice(0, skip)
      .map((p) => p.moves)
      .join(' '),
    alg: c.parts.slice(skip, skip + count).map((p): AlgPart => ({ label: p.title, moves: p.moves })),
    glow: c.pieces,
    ...extra,
  };
}

/** The position after an example has been played to the end. */
const after = (name: CaseName, extra: Partial<Scene> = {}): Scene => ({
  state: CASES[name].state,
  setup: CASES[name].parts.map((p) => p.moves).join(' '),
  ...extra,
});

const story = (level: number, extra: Partial<Scene> = {}): Scene => ({ state: STORY.states[level], ...extra });

const WILD = "R U' F2 L D' R' B U2 F' L2";

const THIN_TILES = ['DF', 'DR', 'DB', 'DL'];
const THIN_CORNERS = ['DFR', 'DFL', 'DBR', 'DBL'];
const MID_EDGES = ['FR', 'FL', 'BR', 'BL'];
const ROOF_EDGES = ['UF', 'UR', 'UB', 'UL'];
const ROOF_CORNERS = ['UFR', 'UFL', 'UBR', 'UBL'];
const FLOOR = ['D', ...THIN_TILES, ...THIN_CORNERS];
const WALLS = ['F', 'R', 'B', 'L'];

const RIGHTY: AlgPart = { label: 'Righty Move', moves: "R U R' U'" };

export const MIRROR_LESSONS: Lesson[] = [
  {
    id: 'meet',
    title: 'Meet the mirror cube',
    blurb: 'No colors, six sizes, three kinds of pieces.',
    minutes: 4,
    picture: { done: [], hot: [] },
    slides: [
      {
        title: 'A cube with no colors',
        body: ['This is a **mirror cube**. Every side is the same shiny gold.', 'Drag the cube to look at it from all around.'],
        scene: { orbit: 'free', spin: true },
      },
      {
        title: 'Twist it and it goes wild',
        body: ['Press play. A few turns, and the smooth cube becomes a spiky pile of blocks.', 'It is still the same cube. The pieces just moved.'],
        scene: { alg: WILD, orbit: 'free', ms: 330 },
      },
      {
        title: 'Your job',
        body: ['Solving it means making it a smooth cube again.', 'No bumps. No holes. Press play and watch.'],
        scene: { setup: WILD, alg: invertAlg(WILD).join(' '), orbit: 'free', ms: 330 },
      },
      {
        title: 'The secret is size',
        body: [
          'On a normal cube you match **colors**. A mirror cube has none, so you match **sizes**.',
          'Each of its six sides has its own thickness, from 9 mm up to 29 mm.',
        ],
        extra: 'sizes',
        scene: { view: 'side' },
      },
      {
        title: 'X-ray goggles',
        body: [
          'Press the **goggles** button on the cube. They show every size as a color.',
          'Use them any time you are not sure which piece is which. Then take them off and find the same piece by its shape.',
        ],
        tip: 'Thin floor is white. Thick roof is yellow. Just like a normal cube held yellow side up.',
        scene: { setup: "R U' F2 L D'", xray: false },
        task: { kind: 'goggles' },
      },
      {
        title: 'Centers',
        body: ['A cube has three kinds of pieces.', '**Centers** sit in the middle of each side. There are 6. They never trade places, so each center tells you what belongs on its side.'],
        scene: { glow: ['centers'], dimRest: true, orbit: 'free', xray: false },
      },
      {
        title: 'Edges',
        body: ['**Edges** sit between two centers. There are 12, and each one shows 2 gold sides.'],
        scene: { glow: ['edges'], dimRest: true, orbit: 'free' },
      },
      {
        title: 'Corners',
        body: ['**Corners** show 3 gold sides. There are 8.', 'Edges only ever go where edges go, and corners where corners go.'],
        scene: { glow: ['corners'], dimRest: true, orbit: 'free' },
      },
      {
        title: 'Floor and roof',
        body: [
          'Find the **thinnest** layer. That is the floor. It is glowing here.',
          'The **thickest** layer is the roof. Hold your cube roof up, floor down. We build it like a house: floor first, roof last.',
        ],
        scene: { glow: ['layer:D'], view: 'side' },
      },
      {
        title: 'Quick check',
        body: ['One question before we start turning.'],
        task: {
          kind: 'quiz',
          question: 'How do you know where a piece belongs on a mirror cube?',
          options: ['By its color', 'By its size and shape', 'By a number printed on it'],
          answer: 1,
          why: 'Every piece has its own size. When it is home, it sits level with its neighbors.',
        },
      },
    ],
  },
  {
    id: 'turns',
    title: 'How to turn it',
    blurb: 'The letters cubers use, and your first trick.',
    minutes: 5,
    picture: { done: [], hot: [] },
    slides: [
      {
        title: 'Six sides, six letters',
        body: ['Cubers write turns as letters.', '**U** is up. **D** is down. **L** is left. **R** is right. **F** is front. **B** is back.'],
        scene: { labels: true, orbit: 'free' },
      },
      {
        title: 'R turns the right side',
        body: ['A letter on its own means: turn that side like a **clock hand**, as if you were looking straight at it.', '`R` turns the right side up and away from you.'],
        scene: { alg: 'R', labels: true },
      },
      {
        title: 'The tick means backwards',
        body: ["`R'` has a little tick. Say “R prime”.", 'It turns the same side the other way: down, toward you.'],
        scene: { setup: 'R', alg: "R'", labels: true },
      },
      {
        title: "U and U'",
        body: ['`U` turns the top to the left.', "`U'` turns it back to the right."],
        scene: { alg: "U U'", labels: true },
      },
      {
        title: "F and F'",
        body: ['`F` turns the front like a clock.', "`F'` turns it the other way."],
        scene: { alg: "F F'", labels: true },
      },
      {
        title: 'L, D and B',
        body: ['The other three sides work the same way. Always imagine looking straight at the side you turn.', 'That is why `L` goes down where `R` goes up.'],
        scene: { alg: "L L' D D' B B'", labels: true, orbit: 'free' },
      },
      {
        title: 'A 2 means twice',
        body: ['`U2` means turn the top two times. That is half way round.'],
        scene: { alg: 'U2 R2 R2 U2', labels: true },
      },
      {
        title: 'Your turn: the Righty Move',
        body: ["Four turns in a row: `R U R' U'`.", 'Swipe the cube with your finger or mouse, or tap the letter buttons.'],
        tip: 'Say it out loud: right up, top left, right down, top right.',
        scene: {},
        task: { kind: 'follow', name: 'Righty Move', alg: "R U R' U'" },
      },
      {
        title: 'A magic trick',
        body: ['Do the Righty Move **6 times** in a row. The cube gets messy, and then it solves itself again.', 'Try it!'],
        scene: {},
        task: { kind: 'follow', name: 'Righty Move', alg: "R U R' U'", times: 6 },
      },
      {
        title: 'The Lefty Move',
        body: ["It is the Righty Move in a mirror: `L' U' L U`.", 'Left up, top right, left down, top left.'],
        scene: {},
        task: { kind: 'follow', name: 'Lefty Move', alg: "L' U' L U" },
      },
      {
        title: 'Turning the whole cube',
        body: ['Sometimes you turn the whole cube in your hands to look at another wall. The roof stays on top.', 'Here the round-arrow buttons do that.'],
        scene: { setup: 'R U', alg: "y y y' y'", labels: true },
      },
      {
        title: 'Quick check',
        body: ['Do you remember the tick?'],
        task: {
          kind: 'quiz',
          question: "What does U' mean?",
          options: ['Turn the top to the left', 'Turn the top to the right', 'Turn the top twice'],
          answer: 1,
          why: "The tick means the other way round. U goes left, so U' goes right.",
        },
      },
    ],
  },
  {
    id: 'tower',
    step: 1,
    title: 'The tower',
    blurb: 'Four thin tiles around the thick center.',
    minutes: 5,
    picture: { done: ['U'], hot: ROOF_EDGES, style: 'top' },
    slides: [
      {
        title: 'Roof on top',
        body: ['Mix up your cube. Now find the **thick center** and hold it on top.', 'It is glowing here. The thin center is now underneath.'],
        scene: story(0, { glow: ['U'] }),
      },
      {
        title: 'What we are building',
        body: ['Find the four **thin tiles**. They are the flattest edge pieces.', 'Put them around the thick center, **flat side up**. One tall tower with four low steps around it.'],
        tip: 'Cubers call this shape the daisy. Put the goggles on to see why!',
        scene: story(1, { glow: THIN_TILES, view: 'top' }),
      },
      {
        title: 'A tile in the middle layer',
        body: ['The glowing tile is in the middle layer.', 'Turn the side it sits on, and it swings up next to the tower.'],
        scene: demo('towerLift'),
      },
      {
        title: 'Do not knock a tile off',
        body: ['Here a tile already sits where the new one wants to land.', 'First turn the top to bring an empty spot. Then lift.'],
        scene: demo('towerRoom', 0, 2),
      },
      {
        title: 'A tile on the floor',
        body: ['This tile is on the floor, flat side down.', 'Turn its side **twice** and it flips up to the top. Check for an empty spot first.'],
        scene: demo('towerFlip', 0, 1, { view: 'front' }),
      },
      {
        title: 'A tile standing up',
        body: ['This tile stands on its thin side.', 'Turn its side once to tip it into the middle layer. Now you know what to do.'],
        scene: demo('towerTip', 0, 2),
      },
      {
        title: 'Your turn',
        body: ['Build the tower on a fresh cube. There is no single right order, so explore!', 'Stuck? The pink arrow shows one good move.'],
        task: { kind: 'practice', stage: 'tower' },
      },
    ],
  },
  {
    id: 'cross',
    step: 2,
    title: 'The thin cross',
    blurb: 'Send each tile down under the wall it matches.',
    minutes: 4,
    picture: { done: ['D', ...WALLS], hot: THIN_TILES },
    slides: [
      {
        title: 'From tower to cross',
        body: ['Now each tile goes down to the floor, to make a **cross** around the thin center.', 'Each tile has to land under the right wall. Here is the finished cross, seen from below.'],
        scene: story(2, { glow: THIN_TILES, view: 'below' }),
      },
      {
        title: 'Match the side wall',
        body: ['Every tile has a side wall. Look at the center just below it.', 'Turn the top until the wall and that center are **level**: the same thickness, with no step between them.'],
        scene: demo('crossAll', 0, 1, { view: 'front' }),
      },
      {
        title: 'Send it down',
        body: ['Now turn that side **twice**. The tile drops to the floor.'],
        scene: demo('crossAll', 1, 1, { view: 'front' }),
      },
      {
        title: 'Three more',
        body: ['Do the same for the other three tiles: match the wall, then two turns.'],
        scene: demo('crossAll', 2, 9, { glow: THIN_TILES }),
      },
      {
        title: 'Check your cross',
        body: ['Tip your cube and look at the floor. You should see a flat plus sign.', 'Every arm of the cross is level with its wall center.'],
        scene: after('crossAll', { glow: THIN_TILES, view: 'below' }),
      },
      {
        title: 'Your turn',
        body: ['The tower is built. Send all four tiles down to make the thin cross.'],
        task: { kind: 'practice', stage: 'cross' },
      },
    ],
  },
  {
    id: 'corners',
    step: 3,
    title: 'Floor corners',
    blurb: 'The Righty Move drops each thin corner in.',
    minutes: 5,
    picture: { done: ['D', ...WALLS, ...THIN_TILES], hot: THIN_CORNERS },
    slides: [
      {
        title: 'Finish the floor',
        body: ['Four thin corners are still missing from the floor.', 'When they are in, the whole bottom layer is one solid slab.'],
        scene: story(3, { glow: THIN_CORNERS, view: 'below' }),
      },
      {
        title: 'Find a thin corner on the roof',
        body: ['Look around the roof for a corner with one very thin side.', 'The glowing piece is one of them.'],
        scene: demo('cornerPark', 0, 0),
      },
      {
        title: 'Park it above its home',
        body: ["A corner's home is between the two walls that match its sides.", 'Turn the top until the corner sits right **above** its home. Hold the cube so that spot is at the **front-right**.'],
        scene: demo('cornerPark', 0, 1),
      },
      {
        title: 'Righty Move',
        body: ["Now the Righty Move: `R U R' U'`.", 'The corner drops into the floor.'],
        scene: demo('cornerPark', 1, 1, { alg: [RIGHTY] }),
      },
      {
        title: 'Not in yet? Again!',
        body: ['Sometimes the corner goes in twisted. Do not worry.', 'Keep doing the Righty Move until it sits flat. It takes 1, 3 or 5 goes.'],
        scene: demo('cornerThree', 0, 1, { alg: [RIGHTY, RIGHTY, RIGHTY] }),
      },
      {
        title: 'A corner stuck in the floor',
        body: ['This thin corner is in the floor already, but twisted or in the wrong spot.', 'Hold it at the front-right and do one Righty Move. It pops up to the roof. Then put it in properly.'],
        scene: demo('cornerPop', 0, 9),
      },
      {
        title: 'Your turn',
        body: ['The cross is done. Put the four thin corners in.'],
        task: { kind: 'practice', stage: 'corners' },
      },
    ],
  },
  {
    id: 'middle',
    step: 4,
    title: 'Middle layer',
    blurb: 'Four edges slide in between the walls.',
    minutes: 5,
    picture: { done: [...FLOOR, ...WALLS], hot: MID_EDGES },
    slides: [
      {
        title: 'The second floor',
        body: ['Four edges belong in the middle layer, between the wall centers.', 'When they are in, two of the three layers are finished.'],
        scene: story(4, { glow: MID_EDGES }),
      },
      {
        title: 'Find an edge with no thick side',
        body: ['Look on the roof. A roof edge has one very thick side. A **middle** edge does not.', 'The glowing edge belongs in the middle layer.'],
        scene: demo('middleAlign', 0, 0),
      },
      {
        title: 'Line it up',
        body: ["Turn the top until the edge's wall is level with the center below it.", 'Hold the cube so that center faces you.'],
        scene: demo('middleAlign', 0, 1),
      },
      {
        title: 'Send it right',
        body: ['Its top side matches the wall on the **right**, so it goes right.', 'Push it away and lift the corner, then tuck both back in.'],
        scene: demo('middleAlign', 1, 1, {
          alg: [
            { label: 'Away and up', moves: "U R U' R'" },
            { label: 'Tuck it in', moves: "U' F' U F" },
          ],
        }),
      },
      {
        title: 'Send it left',
        body: ['When the top side matches the **left** wall, use the same idea in a mirror.'],
        scene: demo('middleLeft', 0, 1, {
          alg: [
            { label: 'Away and up', moves: "U' L' U L" },
            { label: 'Tuck it in', moves: "U F U' F'" },
          ],
        }),
      },
      {
        title: 'A stuck edge',
        body: ['Is an edge in the middle layer, but flipped or in the wrong spot?', 'Hold it at the front-right and do the “send it right” moves. It pops out to the roof. Then put it in properly.'],
        scene: demo('middlePop', 0, 9),
      },
      {
        title: 'Your turn',
        body: ['The floor is done. Fill the middle layer.'],
        task: { kind: 'practice', stage: 'middle' },
      },
    ],
  },
  {
    id: 'topcross',
    step: 5,
    title: 'Roof cross',
    blurb: 'One trick makes a flat cross on top.',
    minutes: 4,
    picture: { done: [...FLOOR, ...WALLS, ...MID_EDGES, 'U'], hot: ROOF_EDGES, style: 'top' },
    slides: [
      {
        title: 'Look at the roof',
        body: ['Two layers are done. Now the roof.', 'First we want a flat **cross**: four roof edges level with the thick center.'],
        scene: story(5, { glow: ROOF_EDGES, view: 'top' }),
      },
      {
        title: 'A line across the roof',
        body: ['One trick does this whole step: `F`, then the Righty Move, then `F\'`.', 'If two flat edges make a line, turn the top so the line goes **left to right**. Then do the trick.'],
        scene: demo('roofLine', 0, 1, { alg: [{ moves: 'F' }, RIGHTY, { moves: "F'" }], view: 'top', glow: ['@UL', '@UR'] }),
      },
      {
        title: 'A corner shape',
        body: ['If two flat edges make a corner shape, turn the top so they are at the **back** and the **left**.', 'Do the trick, and you get a line.'],
        scene: demo('roofBend', 0, 1, { alg: [{ moves: 'F' }, RIGHTY, { moves: "F'" }], view: 'top', glow: ['@UB', '@UL'] }),
      },
      {
        title: 'Nothing flat at all',
        body: ['No flat edges? Do the trick from any side to get the corner shape.', 'Then carry on: corner, line, cross.'],
        scene: demo('roofDot', 0, 9, { view: 'top', glow: ['U'] }),
      },
      {
        title: 'Your turn',
        body: ['Two layers are done. Make the roof cross.'],
        task: { kind: 'practice', stage: 'topcross' },
      },
    ],
  },
  {
    id: 'topedges',
    step: 6,
    title: 'Roof edges',
    blurb: 'Line each arm of the cross up with its wall.',
    minutes: 4,
    picture: { done: [...FLOOR, ...WALLS, ...MID_EDGES, 'U'], hot: ROOF_EDGES },
    slides: [
      {
        title: 'A wall for every edge',
        body: ['The roof cross is flat, but its arms may be above the wrong walls.', 'Each roof edge should be level with the wall center below it.'],
        scene: story(6, { glow: ROOF_EDGES }),
      },
      {
        title: 'Count the matches',
        body: ['Turn the top slowly and count how many roof edges match their wall.', 'You can always find **two** that match. Sometimes all four!'],
        scene: demo('edgesCount', 0, 1, { glow: ROOF_EDGES }),
      },
      {
        title: 'Two next to each other',
        body: ['Hold the cube so the two matching edges are at the **back** and the **right**.', 'These moves swap the other two. One more turn of the top, and all four match.'],
        scene: demo('edgesSwap', 0, 2, { glow: ['@UF', '@UL'] }),
      },
      {
        title: 'Two across from each other',
        body: ['Are the two matching edges opposite each other? Do the moves once from any side.', 'Then count again. Now the matching two are neighbors.'],
        scene: demo('edgesAcross', 0, 9, { glow: ROOF_EDGES }),
      },
      {
        title: 'Your turn',
        body: ['The roof cross is flat. Line its four arms up with the walls.'],
        task: { kind: 'practice', stage: 'topedges' },
      },
    ],
  },
  {
    id: 'topcorners',
    step: 7,
    title: 'Roof corners',
    blurb: 'Shuffle the last four corners into their spots.',
    minutes: 4,
    picture: { done: [...FLOOR, ...WALLS, ...MID_EDGES, 'U', ...ROOF_EDGES], hot: ROOF_CORNERS, style: 'ring' },
    slides: [
      {
        title: 'Four corners to go',
        body: ['Only the roof corners are left. First we put each one in its own spot.', 'It may still be **twisted**. We fix that in the last step.'],
        scene: story(7, { glow: ROOF_CORNERS }),
      },
      {
        title: 'Is a corner home?',
        body: ['A corner is home when its three sizes match the three centers around it, even if it is twisted.', 'The goggles help: its three colors match the roof and the two walls it touches.'],
        scene: demo('cornersOnce', 0, 0),
      },
      {
        title: 'Shuffle the other three',
        body: ['Hold the home corner at the **front-right**.', 'These moves leave it alone and make the other three trade places.'],
        scene: demo('cornersOnce', 0, 1),
      },
      {
        title: 'Still not right? Again',
        body: ['Sometimes the three corners need to go round twice.'],
        scene: demo('cornersTwice', 0, 2),
      },
      {
        title: 'No corner is home',
        body: ['Do the moves once from any side. Then look again: one corner will be home.'],
        scene: demo('cornersNone', 0, 9),
      },
      {
        title: 'Your turn',
        body: ['Put the four roof corners in their own spots.'],
        task: { kind: 'practice', stage: 'topcorners' },
      },
    ],
  },
  {
    id: 'twist',
    step: 8,
    title: 'Final twists',
    blurb: 'Untwist the corners, and the cube is smooth again.',
    minutes: 5,
    picture: { done: [...FLOOR, ...WALLS, ...MID_EDGES, 'U', ...ROOF_EDGES], hot: ROOF_CORNERS },
    slides: [
      {
        title: 'The last step',
        body: ['Every piece is in its spot. Some roof corners are just twisted.', "One small trick untwists them: `R' D' R D`. Call it the Down Move."],
        scene: demo('twistTwo', 0, 0),
      },
      {
        title: 'Twist the front-right corner',
        body: ['Hold a twisted corner at the **front-right** of the roof.', 'Repeat the Down Move until that corner lies flat on top. It takes 2 or 4 goes.'],
        scene: demo('twistTwo', 0, 1),
      },
      {
        title: 'Do not panic',
        body: ['Look! The floor seems broken now. That is normal.', 'Do **not** turn the whole cube. Turn **only the top** to bring the next twisted corner to the front-right.'],
        scene: demo('twistTwo', 1, 1),
      },
      {
        title: 'Twist again',
        body: ['Same trick, same spot, until this corner is flat too.', 'Watch the floor fix itself on the last turn.'],
        scene: demo('twistTwo', 2, 1),
      },
      {
        title: 'One last turn',
        body: ['Turn the top until every wall is level.', 'Smooth on all six sides. Solved!'],
        scene: demo('twistTwo', 3, 1),
      },
      {
        title: 'Your turn',
        body: ['This is it. Untwist the corners and finish the cube.'],
        task: { kind: 'practice', stage: 'twist' },
      },
    ],
  },
];

export const lessonById = (id: string): Lesson | undefined => MIRROR_LESSONS.find((l) => l.id === id);
