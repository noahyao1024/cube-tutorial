// Simplified Chinese for the short texts the solver and the examples use.
// Words used everywhere: 镜面魔方 mirror cube, 中心块 center, 棱块 edge, 角块 corner,
// 薄片 thin tile, 底层 floor, 顶层 roof, 侧面 wall, 右手公式 Righty Move, 转角公式 Down Move.

/** English text → Chinese, for coach steps, example labels and step names. */
export const PHRASES_ZH: Record<string, string> = {
  // The eight steps
  'The tower': '搭高塔',
  'The thin cross': '底层十字',
  'Floor corners': '底层角块',
  'Middle layer': '中间层',
  'Roof cross': '顶层十字',
  'Roof edges': '顶层棱块',
  'Roof corners': '顶层角块',
  'Final twists': '最后转角',

  // Named move groups
  'Righty Move': '右手公式',
  'Lefty Move': '左手公式',
  'Down Move': '转角公式',
  'Away and up': '推开抬起',
  'Tuck it in': '塞回去',

  // Questions about the learner's own cube, asked while copying a trick onto it.
  'Is the corner sitting flat in the floor now?': '角块现在平平地落进底层了吗？',
  'Is the front-right corner lying flat on top now?': '右前方的角块现在平躺在顶上了吗？',
  'Are all four roof corners home now? Twisted is fine.': '四个顶层角块现在都到家了吗？歪着也没关系。',

  // How to hold your own cube before copying
  'Hold your cube with the thick center on top. Any wall can face you.': '拿好魔方，让厚中心块朝上。哪个侧面对着你都行。',
  'Hold your cube with the thick center on top and the standing tile at the front. It can be on the floor or on the roof.':
    '拿好魔方，让厚中心块朝上，站着的薄片在前面。它在底层或者顶层都可以。',
  'Hold your cube with the thick center on top. Find a thin corner on the roof that stands up, like the glowing corner.':
    '拿好魔方，让厚中心块朝上。在顶层找一个站着的薄角块，就像发光的那个角块。',
  'Turn the top until your corner is above a floor spot that is not done yet. Then turn the whole cube until that spot is at the front-right.':
    '转顶层，让你的角块停在一个还没放好的底层位置上面。然后转动整个魔方，让这个位置在右前方。',
  'Turn the whole cube until your edge is at the front, level with the center below it.': '转动整个魔方，让你的棱块在前面，和下面的中心块一样平。',
  'Turn the whole cube until a twisted corner is at the front-right of the roof.': '转动整个魔方，让一个歪的角块在顶层的右前方。',
  'Keep holding your cube the same way as before. Do not turn the whole cube!': '像刚才一样拿着魔方，不要转整个魔方！',

  // Getting ready
  'Roof on top': '顶层朝上',
  'Hold the cube with the thick center on top.': '拿好魔方，让厚中心块朝上。',

  // Step 1
  'Make room': '腾出空位',
  'Its flat side shows on one wall. Turn the top until no tile sits above the other wall it touches.':
    '它平的大面露在一个侧面上。转顶层，直到它挨着的另一个侧面上面没有薄片。',
  'Turn the top to bring an empty spot above this tile.': '转顶层，在这个薄片上面换一个空位置。',
  'Turn the top so no other tile sits above this one.': '转顶层，让这个薄片上面没有别的薄片。',
  'Lift the tile': '翻上薄片',
  'Its flat side shows on one wall. Turn the other wall it touches, and the tile swings up flat.': '它平的大面露在一个侧面上。转它挨着的另一个侧面，薄片就平平地翻上来。',
  'Flip it up': '翻上来',
  'This thin tile is on the floor. Turn its side twice to bring it to the top.': '这个薄片在底层。把它那一面转两下，让它翻到顶上。',
  'Tip it over': '把它放倒',
  'This tile is standing up. Turn its side once to tip it into the middle layer.': '这个薄片是站着的。把它那一面转一下，让它倒进中间层。',

  // Step 2
  'Match the side': '对齐侧面',
  "Turn the top until this tile's side wall is level with the center below it.": '转顶层，直到这个薄片的侧面和下面的中心块一样平。',
  'Send it down': '送下去',
  'Turn that side twice. The tile drops to the floor.': '把那一面转两下。薄片就掉到底层了。',

  // Step 3
  'Face the stuck corner': '对准卡住的角块',
  'This thin corner is in the floor, but twisted or in the wrong spot. Turn the whole cube so it is at the front-right.':
    '这个薄角块在底层，但是是歪的，或者位置不对。转动整个魔方，让它在右前方。',
  "Face the corner's home": '对准角块的家',
  "Turn the whole cube so this corner's home is at the front-right.": '转动整个魔方，让这个角块的家在右前方。',
  'Pop it out': '把它弹出来',
  'One Righty Move lifts it up to the roof.': '做一次右手公式，它就跳到顶层。',
  'Park it above': '停在上面',
  'Turn the top until the thin corner sits right above its home.': '转顶层，让薄角块正好停在它家的上面。',
  'Turn the top until the wall that is not thin is level with the center of that side. Now the corner is right above its home.':
    '转顶层，直到它不薄的那个侧面，和那一面的中心块一样平。现在角块就在自己家的正上方。',
  'Turn the cube': '转魔方',
  'Turn the whole cube until that corner is at the front-right.': '转动整个魔方，让这个角块在右前方。',
  'Do the Righty Move until the corner drops in flat.': '做右手公式，直到角块平平地落进去。',

  // Step 4
  'Face the stuck edge': '对准卡住的棱块',
  'This edge is in the middle layer, but flipped or in the wrong spot. Turn the whole cube so it is at the front-right.':
    '这个棱块在中间层，但是反了，或者位置不对。转动整个魔方，让它在右前方。',
  'Use the "send it right" moves. They push the stuck edge up to the roof.': '用“往右送”的转法，它会把卡住的棱块推到顶层。',
  'Face its center': '对准它的中心块',
  'Turn the whole cube so the center that matches this edge is in front.': '转动整个魔方，让和这个棱块相配的中心块在前面。',
  'Line it up': '对齐',
  "Turn the top until the edge's wall is level with the center below it.": '转顶层，直到这个棱块的侧面和下面的中心块一样平。',
  'Send it right': '往右送',
  'This edge belongs on the right. Push it away, then bring it down.': '这个棱块属于右边。先把它推开，再把它带下来。',
  'Send it left': '往左送',
  'This edge belongs on the left. Push it away, then bring it down.': '这个棱块属于左边。先把它推开，再把它带下来。',

  // Step 5
  'Turn the roof': '转顶层',
  'Two flat edges make a line. Turn the top until the line goes from left to right.': '两个平的棱块连成一条线。转顶层，让这条线从左到右横着。',
  'Two flat edges make a corner shape. Turn the top until they are at the back and the left.': '两个平的棱块拼成一个拐角。转顶层，让它们在后面和左边。',
  'Line to cross': '一字变十字',
  'Corner to line': '拐角变一字',
  'Dot to corner': '点变拐角',
  "F, then the Righty Move, then F'.": "F，然后右手公式，然后 F'。",
  "No roof edge is flat yet. F, then the Righty Move, then F'.": "顶层还没有平的棱块。F，然后右手公式，然后 F'。",

  // Step 6
  'Count the matches': '数一数对齐了几个',
  'Turn the top until all four roof edges are level with their side centers.': '转顶层，直到四个顶层棱块都和侧面中心块一样平。',
  'Turn the top until two roof edges are level with their side centers.': '转顶层，直到有两个顶层棱块和侧面中心块一样平。',
  'Hold it right': '拿对方向',
  'Turn the whole cube so the two matching edges are at the back and the right.': '转动整个魔方，让对齐的两个棱块在后面和右边。',
  'Swap two edges': '交换两个棱块',
  'These moves swap the front and left roof edges.': '这串转法会交换前面和左边的顶层棱块。',
  'The matching edges are across from each other. Do the moves once from here, then count again.': '对齐的棱块在对面。从这里做一次这串转法，然后再数一次。',

  // Step 7
  'Find the corner that is home': '找到到家的角块',
  'One corner is already in its own spot. Turn the whole cube so it is at the front-right.': '有一个角块已经在自己的位置上了。转动整个魔方，让它在右前方。',
  'Shuffle three corners': '交换三个角块',
  'The front-right corner stays. The other three trade places.': '右前方的角块不动，另外三个换位置。',
  'No corner is home yet. Do the moves once from any side, then look again.': '还没有角块到家。从哪一面做一次这串转法都行，然后再看。',

  // Step 8
  "Repeat R' D' R D until this corner lies flat on top. The rest of the cube looks broken for a while. That is normal!":
    "重复 R' D' R D，直到这个角块在顶上变平。魔方其他地方会乱一会儿，这很正常！",
  'Next corner': '下一个角块',
  'Turn only the top until a twisted corner is at the front-right. Do not turn the whole cube.': '只转顶层，把一个歪的角块转到右前方。不要转整个魔方。',
  'Last turn': '最后一下',
  'Turn the top until everything lines up. Solved!': '转顶层，直到全部对齐。还原成功！',
};

/** Plain words for each single move. */
export const MOVE_WORDS_ZH: Record<string, string> = {
  R: '右边往上转',
  "R'": '右边往下转',
  L: '左边往下转',
  "L'": '左边往上转',
  U: '顶层往左转',
  "U'": '顶层往右转',
  D: '底层往右转',
  "D'": '底层往左转',
  F: '前面像钟表指针一样转',
  "F'": '前面反着转',
  B: '后面像钟表指针一样转（从后面看）',
  "B'": '后面反着转',
  y: '整个魔方往左转',
  "y'": '整个魔方往右转',
  x: '整个魔方往后翻',
  "x'": '整个魔方往前翻',
  z: '整个魔方往右滚',
  "z'": '整个魔方往左滚',
};

/** For "turn … twice". */
export const FACE_WORDS_ZH: Record<string, string> = {
  R: '右边',
  L: '左边',
  U: '顶层',
  D: '底层',
  F: '前面',
  B: '后面',
  x: '整个魔方',
  y: '整个魔方',
  z: '整个魔方',
};
