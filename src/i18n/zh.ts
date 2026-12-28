// Simplified Chinese for the short texts the solver and the examples use.
// Words used everywhere: 镜面魔方 mirror cube, 中心块 center, 边块 edge, 角块 corner, 薄片 thin tile,
// 顶层 top, 底层 bottom, 中间层 middle layer, 侧面 side, 平 smooth, 台阶 bump, 到家 home,
// 右手口诀 Righty Move, 左手口诀 Lefty Move, 转角口诀 Down Move, 十字口诀 Cross Trick, 换边口诀 Arm Swap, 换角口诀 Corner Swap.

/** English text → Chinese, for coach steps, example labels and step names. */
export const PHRASES_ZH: Record<string, string> = {
  // The eight steps
  'The tower': '搭高塔',
  'The bottom cross': '底层十字',
  'Bottom corners': '底层角块',
  'Middle layer': '中间层',
  'The top cross': '顶层十字',
  'Match the cross': '对齐十字',
  'Flat corners': '角块转平',
  'Last corners': '角块回家',

  // Tricks with a name
  'Righty Move': '右手口诀',
  'Lefty Move': '左手口诀',
  'Down Move': '转角口诀',
  'Cross Trick': '十字口诀',
  'Arm Swap': '换边口诀',
  'Corner Swap': '换角口诀',

  // Questions about the learner's own cube, asked while copying a trick onto it
  'Slide a finger over your corner, on both sides. Is it smooth?': '用手指摸摸你的角块，两边都摸一摸。是平的，没有台阶吗？',
  'Slide a finger over your edge, on both sides. Is it smooth?': '用手指摸摸你的边块，两边都摸一摸。是平的，没有台阶吗？',
  'Is the corner at the front right flat now?': '右前方的角块现在平躺着了吗？',
  'Is the whole cube smooth now?': '现在整个魔方都平了吗？',
  'Never smooth? Then this edge belongs on top. Pick another one.': '怎么都对不平？那它就是顶层的边块。换一个试试。',
  'Keep your cube just the way it is.': '魔方保持现在的样子，不要动。',

  // Getting ready
  'Tall center on top': '最高的中心块朝上',
  'Hold the cube with the tall center on top.': '拿好魔方，让最高的中心块朝上。',

  // Step 1
  'Make room': '腾出空位',
  'Is there a tile on top, on the right? Turn the top until that spot is free.': '顶层的右边有薄片吗？转顶层，直到那个位置空出来。',
  'Is there a tile on top, on the left? Turn the top until that spot is free.': '顶层的左边有薄片吗？转顶层，直到那个位置空出来。',
  'Is there a tile on top, at the front? Turn the top until that spot is free.': '顶层的前面有薄片吗？转顶层，直到那个位置空出来。',
  'Is there another tile above it? Turn the top until that spot is free.': '它上面还有别的薄片吗？转顶层，直到那个位置空出来。',
  'Tile to the front': '薄片转到前面',
  'Turn the whole cube until the tile is at the front.': '转动整个魔方，让这个薄片在前面。',
  'Flip it up': '翻上去',
  'Turn the front twice. The tile lands flat on top.': '前面转两下。薄片就平躺在顶层了。',
  'Flat face to you': '大面对着你',
  "Turn the whole cube until the tile's flat face looks at you.": '转动整个魔方，让薄片平的大面对着你。',
  'Tip it over': '转到旁边',
  'The tile is standing up. Turn the front once, and it moves to the side.': '薄片是站着的。前面转一下，它就到旁边去了。',
  'Lift the tile': '翻上薄片',
  'The tile is on the right. Turn the right side up, and it lands flat on top.': '薄片在右边。右边往上转，它就平躺在顶层了。',
  'The tile is on the left. Turn the left side up, and it lands flat on top.': '薄片在左边。左边往上转，它就平躺在顶层了。',

  // Step 2
  'Next tile': '下一个薄片',
  'Turn the whole cube until a tile is on top, in front of you.': '转动整个魔方，让顶层的一个薄片在你面前。',
  'Line it up': '对齐',
  'Hold the top still. Turn everything under it until the center in front is smooth with your tile. No bump!':
    '按住顶层不动，转下面的两层，直到前面的中心块和你的薄片一样平，没有台阶！',
  'Send it down': '送下去',
  'Turn the front twice. The tile goes down to the bottom.': '前面转两下。薄片就到底层去了。',

  // Step 3
  'Stuck corner to the front right': '卡住的角块转到右前方',
  'Turn the whole cube until the stuck corner is at the front right.': '转动整个魔方，让卡住的角块在右前方。',
  'Pop it out': '让它跳出来',
  'One Righty Move, and the corner pops up to the top.': '做一次右手口诀，角块就跳到顶层。',
  'Corner to the front right': '角块转到右前方',
  'Turn the whole cube until the corner is at the front right.': '转动整个魔方，让角块在右前方。',
  'Find a free spot': '找一个空位',
  'Hold the top still. Turn everything under it until the corner spot below yours is not done yet.':
    '按住顶层不动，转下面的两层，直到你的角块下面那个位置还没放好。',
  'Two Righty Moves, and the corner stands up.': '做两次右手口诀，角块就立起来了。',
  'Corner to you': '角块对着你',
  'Turn the whole cube until the corner is in front of you and its flat face points to the side.': '转动整个魔方，让角块在你面前，它平的大面朝着旁边。',
  'Hold the top still. Turn everything under it until the center in front sticks out just as far as your corner.':
    '按住顶层不动，转下面的两层，直到前面的中心块和你的角块凸出来一样多。',
  'The corner is on the right. One Righty Move, and it drops in.': '角块在右边。做一次右手口诀，它就进去了。',
  'The corner is on the left. One Lefty Move, and it drops in.': '角块在左边。做一次左手口诀，它就进去了。',

  // Step 4
  'Stuck edge to the front right': '卡住的边块转到右前方',
  'Turn the whole cube until the stuck edge is in front of you, on the right.': '转动整个魔方，让卡住的边块在你面前的右边。',
  'The same moves as “Send it right”. The stuck edge comes out on top.': '和“往右送”的转法一样。卡住的边块就到顶层来了。',
  'Edge to you': '边块对着你',
  'Turn the whole cube until your edge is on top, in front of you.': '转动整个魔方，让你的边块在顶层，在你面前。',
  'Hold the top still. Turn everything under it until the center in front is smooth with your edge. No bump!':
    '按住顶层不动，转下面的两层，直到前面的中心块和你的边块一样平，没有台阶！',
  'Send it right': '往右送',
  'The center on the right sticks out as far as your edge is tall. So it goes to the right.': '右边的中心块凸出来多少，你的边块就有多高。所以它要往右走。',
  'Send it left': '往左送',
  'The center on the left sticks out as far as your edge is tall. So it goes to the left.': '左边的中心块凸出来多少，你的边块就有多高。所以它要往左走。',
  'Your edge comes out on top.': '你的边块到顶层来了。',
  'And in again, on the other side.': '再从另一边放进去。',

  // Step 5
  'Turn the top': '转顶层',
  'Two flat edges make a line. Turn the top until the line goes from left to right.': '两个平的边块连成一条线。转顶层，让这条线横着，从左到右。',
  'Two flat edges make an L. Turn the top until they are at the back and on the left.': '两个平的边块拼成一个拐角。转顶层，让它们在后面和左边。',
  'The line turns into a cross!': '一条线变成十字！',
  'The L turns into a line.': '拐角变成一条线。',
  'No edge is flat yet. After this trick, two are.': '还没有平的边块。做完这个口诀，就有两个了。',

  // Step 6
  'Find the smooth arms': '找平的边',
  'Turn the top until all four arms of the cross are smooth with their sides.': '转顶层，直到十字的四条边都和侧面一样平。',
  'Turn the top until two arms of the cross are smooth with their sides.': '转顶层，直到十字有两条边和侧面一样平。',
  'Hold it this way': '这样拿',
  'Turn the whole cube until the two smooth arms are at the back and on the right.': '转动整个魔方，让平的两条边在后面和右边。',
  'The front arm and the left arm trade places.': '前面和左边的两条边交换位置。',
  'The smooth arms are across from each other. Do the Arm Swap once from here, then look again.': '平的两条边面对面。从这里做一次换边口诀，然后再看。',

  // Step 7
  'Line up the top': '对齐顶层',
  'All four corners are flat. Turn the top until the cross is smooth with the sides.': '四个角块都平躺着了。转顶层，直到十字和侧面一样平。',
  'Next corner': '下一个角块',
  'Turn only the top until a corner that is not flat is at the front right. Do not turn the whole cube!': '只转顶层，把一个还没平的角块转到右前方。不要转整个魔方！',
  'Do the Down Move until this corner lies flat. The bottom looks broken now. That is normal!': '做转角口诀，直到这个角块平躺着。底层现在看起来乱了，这很正常！',

  // Step 8
  'Smooth corner to the front right': '到家的角块转到右前方',
  'One corner is smooth already. Turn the whole cube until it is at the front right.': '有一个角块已经没有台阶了。转动整个魔方，让它在右前方。',
  'The corner at the front right stays. The other three trade places.': '右前方的角块不动，另外三个交换位置。',
  'Every corner still has a bump. Do the Corner Swap once from here, then look again.': '每个角块都还有台阶。从这里做一次换角口诀，然后再看。',
};

/** Plain words for each single move, as seen by someone holding the cube in front of them. */
export const MOVE_WORDS_ZH: Record<string, string> = {
  R: '右边往上转',
  "R'": '右边往下转',
  L: '左边往下转',
  "L'": '左边往上转',
  U: '顶层往左转',
  "U'": '顶层往右转',
  D: '底层往右转',
  "D'": '底层往左转',
  d: '顶层不动，下面往右转',
  "d'": '顶层不动，下面往左转',
  F: '前面往右转，像方向盘',
  "F'": '前面往左转，像方向盘',
  B: '后面往左转，像方向盘',
  "B'": '后面往右转，像方向盘',
  y: '整个魔方往左转',
  "y'": '整个魔方往右转',
  x: '整个魔方往后翻',
  "x'": '整个魔方往前翻',
  z: '整个魔方往右滚',
  "z'": '整个魔方往左滚',
};

/** For "… turns twice". */
export const SIDE_WORDS_ZH: Record<string, string> = {
  R: '右边',
  L: '左边',
  U: '顶层',
  D: '底层',
  d: '顶层不动，下面',
  F: '前面',
  B: '后面',
  x: '整个魔方',
  y: '整个魔方',
  z: '整个魔方',
};

/** One word or two for each turn, to say a trick out loud: 上，左，下，右. */
export const CHANT_ZH: Record<string, string> = {
  R: '上',
  "R'": '下',
  L: '下',
  "L'": '上',
  U: '左',
  "U'": '右',
  U2: '左，左',
  D: '右',
  "D'": '左',
  F: '前面往右',
  "F'": '前面往左',
  B2: '后面两下',
  L2: '下，下',
};
