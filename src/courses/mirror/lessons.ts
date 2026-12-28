import { invertAlg } from '../../cube/notation';
import type { Lesson } from '../types';
import { CASES } from './cases';
import {
  ALL_SMOOTH,
  BOTTOM,
  CORNER_FLAT,
  CORNER_IN,
  EDGE_IN,
  KEEP,
  MID_EDGES,
  SIDES,
  THIN_CORNERS,
  THIN_TILES,
  TOP_CORNERS,
  TOP_EDGES,
  WILD,
  after,
  demo,
  glowAt,
  lastPart,
  story,
  withCenter,
} from './scenes';

export const MIRROR_LESSONS: Lesson[] = [
  {
    id: 'meet',
    title: 'Meet the mirror cube',
    blurb: 'No colors. You feel where a piece belongs.',
    minutes: 5,
    picture: { done: [], hot: [] },
    slides: [
      {
        title: 'A cube with no colors',
        body: ['This is a **mirror cube**. Every side is the same shiny gold.', 'Drag the cube to look at it from all around.'],
        scene: { orbit: 'free', spin: true },
      },
      {
        title: 'Turn it and it goes wild',
        body: ['Press play. A few turns, and the smooth cube is a spiky pile of blocks.', 'It is still the same cube. The pieces just moved.'],
        scene: { alg: WILD, orbit: 'free', ms: 330 },
      },
      {
        title: 'Your job',
        body: ['Make it a smooth cube again. No bumps, no holes.', 'Press play and watch.'],
        scene: { setup: WILD, alg: invertAlg(WILD).join(' '), orbit: 'free', ms: 330 },
      },
      {
        title: 'The secret is size',
        body: ['On a normal cube you match **colors**. Here you match **sizes**.', 'Some pieces are thin and some are tall. Each of the six sides has its own size.'],
        extra: 'sizes',
        scene: { view: 'side' },
      },
      {
        title: 'Smooth or a bump?',
        body: ['Slide a finger from one piece to the next one.', 'No bump? Then the two pieces fit together. We call that **smooth**.'],
        extra: 'smooth',
        scene: { setup: 'U', view: 'home' },
      },
      {
        title: 'Centers',
        body: ['A cube has three kinds of pieces.', '**Centers** sit in the middle of each side. There are 6. They never trade places.'],
        scene: { glow: ['centers'], dimRest: true, orbit: 'free', xray: false },
      },
      {
        title: 'Edges',
        body: ['**Edges** sit between two centers. There are 12.', 'An edge shows 2 gold faces.'],
        scene: { glow: ['edges'], dimRest: true, orbit: 'free' },
      },
      {
        title: 'Corners',
        body: ['**Corners** show 3 gold faces. There are 8.', 'An edge never goes to a corner spot, and a corner never to an edge spot.'],
        scene: { glow: ['corners'], dimRest: true, orbit: 'free' },
      },
      {
        title: 'The tall center is the top',
        body: ['On a mixed cube, find the center that sticks out the most. That is the **tall center**. It is pink here.', 'Hold your cube with the tall center on **top**. It stays there the whole time.'],
        scene: story(0, { glow: ['U'], view: 'home' }),
      },
      {
        title: 'X-ray goggles',
        body: ['Not sure which piece is which? Press the **goggles** button on the cube. Every size gets its own color.', 'Take them off again, and find the same piece by its shape.'],
        scene: { setup: "R U' F2 L D'", xray: false },
        task: { kind: 'goggles' },
      },
      {
        title: 'Quick check',
        body: ['One question before we start turning.'],
        scene: { xray: false },
        task: {
          kind: 'quiz',
          question: 'How do you know that a piece is in the right place?',
          options: ['By its color', 'It is smooth with the pieces next to it', 'By a number printed on it'],
          answer: 1,
          why: 'Every piece has its own size. When it is home, your finger feels no bump.',
        },
      },
    ],
  },
  {
    id: 'turns',
    title: 'How to turn it',
    blurb: 'A picture for every turn, and your first trick.',
    minutes: 6,
    picture: { done: [], hot: [] },
    slides: [
      {
        title: 'Six sides you can turn',
        body: ['Top, bottom, left, right, front and back.', 'Drag the cube and read the names.'],
        scene: { labels: 'words', orbit: 'free' },
      },
      {
        title: 'A picture for every turn',
        body: ['The **gold** part is the part you turn. The arrow shows which way.', '`R` The right side goes **up**.', "`R'` The right side goes **down**."],
        scene: { alg: "R R'", labels: 'words' },
      },
      {
        title: 'The left side',
        body: ["`L'` The left side goes **up**.", '`L` The left side goes **down**.'],
        scene: { alg: "L' L", labels: 'words', view: 'left' },
      },
      {
        title: 'The top',
        body: ['`U` The top goes **left**.', "`U'` The top goes **right**."],
        scene: { alg: "U U'", labels: 'words' },
      },
      {
        title: 'The front',
        body: ['The front turns like a **steering wheel**.', '`F` To the right.', "`F'` To the left."],
        scene: { alg: "F F'", labels: 'words', view: 'front' },
      },
      {
        title: 'Two times',
        body: ['`F2` The little **×2** means: turn it two times, the same way.'],
        scene: { alg: 'F2 F2', labels: 'words', view: 'front' },
      },
      {
        title: 'Your turn: the Righty Move',
        body: ["Four turns in a row: `R U R' U'`", 'Say it out loud: **up, left, down, right**.', 'Do it on the cube on the screen, or on your own cube.'],
        scene: {},
        task: { kind: 'follow', name: 'Righty Move', alg: "R U R' U'" },
      },
      {
        title: 'A magic trick',
        body: ['Do the Righty Move **6 times** in a row. The cube gets messy, and then it is smooth again!'],
        tip: 'Now your fingers know the Righty Move. You will use it a lot.',
        scene: {},
        task: { kind: 'follow', name: 'Righty Move', alg: "R U R' U'", times: 6 },
      },
      {
        title: 'The Lefty Move',
        body: ["The same trick with your left hand: `L' U' L U`", 'Say it out loud: **up, right, down, left**.'],
        scene: { view: 'left' },
        task: { kind: 'follow', name: 'Lefty Move', alg: "L' U' L U" },
      },
      {
        title: 'Turn the whole cube',
        body: ['Everything is gold? Then turn the **whole cube** in your hands.', '`y` To the left.', "`y'` To the right.", 'The tall center stays on top.'],
        scene: story(0, { alg: "y y'", glow: ['U'] }),
      },
      {
        title: 'Hold the top still',
        body: ['Hold the top with one hand. Turn **everything under it** with the other hand.', '`d` To the right.', "`d'` To the left.", 'That is how you line pieces up.'],
        scene: story(0, { alg: "d d'", glow: ['U'] }),
      },
      {
        title: 'Quick check',
        body: ['Do you know the pictures?'],
        scene: { labels: 'words' },
        task: {
          kind: 'quiz',
          question: 'The top goes left. Which picture is it?',
          options: ["`U'`", '`U`', "`L'`"],
          answer: 1,
          why: 'The top is gold, and the arrow points left.',
        },
      },
      {
        title: 'Secret letters',
        body: ['Cubers around the world write every turn as a letter.', 'You do **not** need the letters here. Curious? Switch them on, and they show up under the pictures.'],
        extra: 'letters',
        scene: { labels: 'letters', orbit: 'free' },
      },
    ],
  },
  {
    id: 'tower',
    step: 1,
    title: 'The tower',
    blurb: 'Four thin tiles around the tall center.',
    minutes: 5,
    picture: { done: ['U'], hot: TOP_EDGES, style: 'top' },
    slides: [
      {
        title: 'Four thin tiles',
        body: ['Four of the edges are very **thin**. We call them tiles. They are pink here.', 'A tile has one big **flat face**. Find the four tiles on your own cube.'],
        scene: story(0, { glow: THIN_TILES }),
      },
      {
        title: 'What we build',
        body: ['Put the four tiles around the tall center, with the **flat face up**.', 'It looks like a tower with four low steps.'],
        scene: story(1, { glow: THIN_TILES, view: 'top' }),
      },
      {
        title: 'The tile is on the right',
        body: ['First turn the whole cube until the flat face of a tile **looks at you**.', 'This one is on the right. Turn the right side **up**. The tile lands flat on top.'],
        tip: 'Is another tile in the way? Turn the top first, until that spot is free.',
        scene: demo('towerRight', 0, 2),
      },
      {
        title: 'The tile is on the left',
        body: ['This one is on the left. Turn the left side **up**.'],
        scene: demo('towerLeft', 0, 2, { view: 'left' }),
      },
      {
        title: 'The tile stands in the middle',
        body: ['This tile is standing up, at the top or at the bottom.', 'Turn the front **one** time. Now the tile is on the side, and you know what to do.'],
        scene: demo('towerStanding', 0, 2),
      },
      {
        title: 'The tile lies under the cube',
        body: ['The flat face looks down.', 'Turn the front **two** times. The tile flips up to the top.'],
        scene: demo('towerUnder', 0, 3, { view: 'below', end: 'home' }),
      },
      {
        title: 'Your turn',
        body: ['Build the tower. Start with any tile you like.', 'Stuck? The pink arrow shows a good turn.'],
        task: { kind: 'practice', stage: 'tower' },
      },
    ],
  },
  {
    id: 'cross',
    step: 2,
    title: 'The bottom cross',
    blurb: 'Each tile goes down under the side it fits.',
    minutes: 4,
    picture: { done: ['D', ...SIDES], hot: THIN_TILES },
    slides: [
      {
        title: 'From tower to cross',
        body: ['Now the tiles go down to the bottom. There they make a flat **cross**.', 'A cross has four **arms**. Each arm must be smooth with its side. This is how it looks from below.'],
        scene: story(2, { glow: THIN_TILES, view: 'below' }),
      },
      {
        title: 'Line it up',
        body: ['Take the tile in front of you. Hold the top still, and turn **everything under it**.', 'Stop when the center in front is smooth with the tile.'],
        extra: 'smooth',
        scene: withCenter(demo('crossAll', 0, 1, { view: 'front', glow: ['@UF'] })),
      },
      {
        title: 'Send it down',
        body: ['Turn the front **two** times. The tile goes down to the bottom.'],
        scene: withCenter(demo('crossAll', 1, 1, { view: 'front', glow: ['@UF'], hold: KEEP })),
      },
      {
        title: 'Three more',
        body: ['Do the same with the other three tiles.', 'Take the next tile, line it up, send it down.'],
        scene: demo('crossAll', 2, 9, { view: 'front', glow: THIN_TILES, hold: KEEP }),
      },
      {
        title: 'Look under your cube',
        body: ['You see a flat cross. Every arm is smooth with its side.'],
        scene: after('crossAll', { glow: THIN_TILES, view: 'below' }),
      },
      {
        title: 'Your turn',
        body: ['The tower is ready. Send all four tiles down.'],
        task: { kind: 'practice', stage: 'cross' },
      },
    ],
  },
  {
    id: 'corners',
    step: 3,
    title: 'Bottom corners',
    blurb: 'A Righty or a Lefty Move drops each corner in.',
    minutes: 6,
    picture: { done: ['D', ...SIDES, ...THIN_TILES], hot: THIN_CORNERS },
    slides: [
      {
        title: 'Four thin corners',
        body: ['Four corners are very **thin**. They look like little books.', 'They go into the bottom, next to the cross. Then the whole bottom is flat.'],
        scene: story(3, { glow: THIN_CORNERS, view: 'below' }),
      },
      {
        title: 'Like a book on a shelf',
        body: ['This corner is on top, **standing up**, like a book on a shelf.', 'Turn the whole cube until the corner is in front of you and its flat face points to the side.'],
        scene: demo('cornerRight', 0, 1),
      },
      {
        title: 'Line it up',
        body: ['Hold the top still. Turn everything under it.', 'Stop when the center in front sticks out just as far as the corner. Now the corner is right above its home.'],
        extra: 'smooth',
        scene: withCenter(demo('cornerRight', 1, 1, { hold: KEEP })),
      },
      {
        title: 'On the right? Righty Move!',
        body: ["The corner is on the **right**. Do the Righty Move: `R U R' U'`", 'One time, and the corner drops in.'],
        scene: lastPart(demo('cornerRight', 2, 1, { hold: KEEP }), { until: CORNER_IN }),
      },
      {
        title: 'On the left? Lefty Move!',
        body: ["This corner is on the **left**. So do the Lefty Move: `L' U' L U`"],
        scene: lastPart(demo('cornerLeft', 0, 3, { view: 'left' }), { until: CORNER_IN }),
      },
      {
        title: 'Like a book on a table',
        body: ['This corner is **lying flat**, like a book on a table.', 'Hold it above a spot that is not done yet. Do **two** Righty Moves, and it stands up.'],
        scene: demo('cornerFlat', 0, 3),
      },
      {
        title: 'Stuck in the bottom',
        body: ['This corner is in the bottom, but you feel a **bump**. It is in the wrong place.', 'One Righty Move takes it out. Then put it in again.'],
        scene: demo('cornerStuck', 0, 2),
      },
      {
        title: 'Your turn',
        body: ['The cross is ready. Put the four thin corners in.'],
        task: { kind: 'practice', stage: 'corners' },
      },
    ],
  },
  {
    id: 'middle',
    step: 4,
    title: 'Middle layer',
    blurb: 'Four edges go in from the top.',
    minutes: 6,
    picture: { done: [...BOTTOM, ...SIDES], hot: MID_EDGES },
    slides: [
      {
        title: 'The second layer',
        body: ['Four edges belong in the middle layer.', 'When they are in, two of the three layers are done!'],
        scene: story(4, { glow: MID_EDGES, view: 'low' }),
      },
      {
        title: 'Find one',
        body: ['Look at the four edges on top. Find one that is **not** smooth with the tall center.', 'That edge belongs in the middle.'],
        scene: demo('edgeRight', 0, 0, { glow: [...CASES.edgeRight.pieces, 'U'] }),
      },
      {
        title: 'Line it up',
        body: ['Take the edge in front of you. Hold the top still, and turn everything under it.', 'Stop when the center in front is smooth with the edge.'],
        extra: 'smooth',
        scene: withCenter(demo('edgeRight', 0, 2)),
      },
      {
        title: 'Right or left?',
        body: ['Look at the center on the right and the center on the left. One of them sticks out as far as your edge is **tall**.', 'That is the way your edge goes.'],
        tip: 'Not sure? Just try one. If you feel a bump after it, do the moves for the other side two times.',
        scene: withCenter(demo('edgeRight', 2, 0), 'R'),
      },
      {
        title: 'Send it right',
        body: ["The top goes left, then the Righty Move: `U` `R U R' U'`", "Turn the whole cube left, then the Lefty Move: `y` `L' U' L U`"],
        scene: lastPart(demo('edgeRight', 2, 1, { hold: KEEP }), { until: EDGE_IN }),
      },
      {
        title: 'Send it left',
        body: ["The same, but the other way round. First the Lefty Move: `U'` `L' U' L U`", "Then the whole cube right, and the Righty Move: `y'` `R U R' U'`"],
        scene: lastPart(demo('edgeLeft', 0, 3, { view: 'left' }), { until: EDGE_IN }),
      },
      {
        title: 'A stuck edge',
        body: ['This edge is in the middle, but you feel a **bump**. It is in the wrong place.', 'Hold it on the right and do the moves for “Send it right”. It comes out on top.'],
        scene: demo('edgeStuck', 0, 2),
      },
      {
        title: 'Your turn',
        body: ['The bottom is ready. Fill the middle layer.'],
        task: { kind: 'practice', stage: 'middle' },
      },
    ],
  },
  {
    id: 'topcross',
    step: 5,
    title: 'The top cross',
    blurb: 'One trick makes a flat cross on top.',
    minutes: 4,
    picture: { done: [...BOTTOM, ...SIDES, ...MID_EDGES, 'U'], hot: TOP_EDGES, style: 'top' },
    slides: [
      {
        title: 'Look at the top',
        body: ['Two layers are done. Now the top.', 'First we make a flat **cross**: four edges as high as the tall center.'],
        scene: story(5, { glow: TOP_EDGES, view: 'top' }),
      },
      {
        title: 'Two flat edges in a line',
        body: ['Turn the top until the line goes from **left to right**.', "Then the Cross Trick: `F` `R U R' U'` `F'`", 'The front goes right, then a Righty Move, then the front goes back.'],
        scene: glowAt(demo('topLine', 0, 2, { view: 'top' }), 'UL', 'UR'),
      },
      {
        title: 'Two flat edges like an L',
        body: ['Turn the top until they are at the **back** and on the **left**.', 'Do the Cross Trick. Now you have a line.'],
        scene: glowAt(demo('topL', 0, 2, { view: 'top' }), 'UB', 'UL'),
      },
      {
        title: 'No flat edge at all',
        body: ['Do the Cross Trick from any side. Now two edges are flat, like an L.', 'Then go on: L, line, cross.'],
        scene: demo('topDot', 0, 9, { view: 'top', glow: ['U'] }),
      },
      {
        title: 'Your turn',
        body: ['Two layers are ready. Make the cross on top.'],
        task: { kind: 'practice', stage: 'topcross' },
      },
    ],
  },
  {
    id: 'topedges',
    step: 6,
    title: 'Match the cross',
    blurb: 'Every arm of the cross gets the side it fits.',
    minutes: 4,
    picture: { done: [...BOTTOM, ...SIDES, ...MID_EDGES, 'U'], hot: TOP_EDGES },
    slides: [
      {
        title: 'Every arm has a side',
        body: ['The cross on top is flat. But some arms are above the wrong side, and you feel a bump.', 'We want every arm smooth with the side under it.'],
        scene: story(6, { glow: TOP_EDGES, view: 'top' }),
      },
      {
        title: 'Find two smooth arms',
        body: ['Turn the top slowly. Stop when **two** arms are smooth with their sides.', 'You can always find two. Sometimes it is all four!'],
        extra: 'smooth',
        scene: demo('armsNext', 0, 1, { glow: TOP_EDGES }),
      },
      {
        title: 'Two next to each other',
        body: ['Hold the cube so that they are at the **back** and on the **right**.', "Then the Arm Swap: `R U R' U R U2 R'`", 'The other two arms trade places.'],
        scene: glowAt(demo('armsNext', 1, 3, { hold: KEEP }), 'UB', 'UR'),
      },
      {
        title: 'Two across from each other',
        body: ['Do the Arm Swap one time, from any side.', 'Then turn the top again. Now two smooth arms are next to each other.'],
        scene: demo('armsAcross', 1, 9, { glow: TOP_EDGES }),
      },
      {
        title: 'Your turn',
        body: ['The cross on top is flat. Make all four arms smooth with their sides.'],
        task: { kind: 'practice', stage: 'topedges' },
      },
    ],
  },
  {
    id: 'twist',
    step: 7,
    title: 'Flat corners',
    blurb: 'One small trick turns every corner flat.',
    minutes: 5,
    picture: { done: [...BOTTOM, ...SIDES, ...MID_EDGES, 'U', ...TOP_EDGES], hot: TOP_CORNERS, style: 'top' },
    slides: [
      {
        title: 'Four corners to go',
        body: ['Only the four corners on top are left. First we make the whole top **flat**.', 'The corners may still be in the wrong place. That comes last.'],
        scene: story(7, { glow: TOP_CORNERS }),
      },
      {
        title: 'The Down Move',
        body: ['This corner is **too low**. Hold it at the **front right**.', "Then the Down Move: `R' D' R D`", 'Say it out loud: **down, left, up, right**. Do it two times. Not flat yet? Two more times.'],
        scene: glowAt(lastPart(demo('twistTwo', 0, 2), { until: CORNER_FLAT, most: 2 }), 'UFR'),
      },
      {
        title: 'Do not worry!',
        body: ['The bottom looks broken now. That is normal.', 'Do **not** turn the whole cube. Turn **only the top**, until the next low corner is at the front right.'],
        tip: 'Put a small sticker on the side that faces you. Then you always know where the front is.',
        scene: glowAt(demo('twistTwo', 2, 1, { hold: KEEP }), 'UFR'),
      },
      {
        title: 'The same trick again',
        body: ['Do the Down Move until this corner is flat too.', 'Watch the bottom. It comes back all by itself!'],
        scene: lastPart(demo('twistTwo', 3, 1, { glow: ['@UFR'], hold: KEEP }), { until: CORNER_FLAT, most: 2 }),
      },
      {
        title: 'Line up the top',
        body: ['The whole top is flat. Turn it until the cross is smooth with the sides.'],
        scene: demo('twistTwo', 4, 1, { glow: TOP_EDGES, hold: KEEP }),
      },
      {
        title: 'Your turn',
        body: ['Make the whole top flat.'],
        task: { kind: 'practice', stage: 'twist' },
      },
    ],
  },
  {
    id: 'topcorners',
    step: 8,
    title: 'Last corners',
    blurb: 'Three corners trade places, and the cube is solved.',
    minutes: 4,
    picture: { done: [...BOTTOM, ...SIDES, ...MID_EDGES, 'U', ...TOP_EDGES], hot: TOP_CORNERS },
    slides: [
      {
        title: 'Which corner is home?',
        body: ['The top is flat. Now slide a finger over each corner on top, on both sides.', 'A corner with **no bump** is home.'],
        extra: 'smooth',
        scene: demo('lastOnce', 0, 0, { glow: TOP_CORNERS }),
      },
      {
        title: 'The Corner Swap',
        body: ['Hold the corner that is home at the **front right**. It stays there.', "Then the Corner Swap: `L F' L B2 L' F L B2 L2`", 'The other three corners trade places.'],
        scene: glowAt(lastPart(demo('lastOnce', 0, 2), { until: ALL_SMOOTH, most: 2 }), 'UFR'),
      },
      {
        title: 'Still a bump?',
        body: ['Then do the Corner Swap one more time. Hold the cube the same way.'],
        scene: glowAt(lastPart(demo('lastTwice', 0, 3), { until: ALL_SMOOTH }), 'UFR'),
      },
      {
        title: 'No corner is home',
        body: ['Do the Corner Swap one time, from any side.', 'Feel the corners again. Now one of them is home.'],
        scene: lastPart(demo('lastNone', 0, 9, { glow: TOP_CORNERS }), { until: ALL_SMOOTH, most: 2 }),
      },
      {
        title: 'Your turn',
        body: ['This is it! Swap the last corners, and your cube is solved.'],
        task: { kind: 'practice', stage: 'topcorners' },
      },
    ],
  },
];

export const lessonById = (id: string): Lesson | undefined => MIRROR_LESSONS.find((l) => l.id === id);
