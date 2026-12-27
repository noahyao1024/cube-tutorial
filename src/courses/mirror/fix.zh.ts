// Simplified Chinese for the "Fix my cube" guide in fix.ts. A test checks that the two match.

import type { StageId } from '../../cube/solver';

export interface FixStepZh {
  title: string;
  goal: string;
  test: string;
  ask: string;
  yes: string;
  tip?: string;
  looks: Record<string, { label: string; hint?: string; check: string }>;
}

const NEXT_TILE = '这个薄片上去了！找下一个。转动整个魔方，让它平的大面对着你。和哪张图一样？';
const NEXT_CORNER = '这个角块到家了！找下一个薄角块。它在哪里？';
const NEXT_EDGE = '这个边块到家了！再看看顶层。还有边块和最高的中心块不一样平吗？';

export const FIX_ZH: Record<StageId, FixStepZh> = {
  tower: {
    title: '搭高塔',
    goal: '四个薄片平躺在最高的中心块周围。',
    test: '看看顶层。最高的中心块周围，是不是平躺着四个薄片？',
    ask: '找一个**薄片**，就像图里粉色的那块。转动整个魔方，让它**平的大面**对着你。和哪张图一样？',
    looks: {
      right: { label: '薄片在右边', check: NEXT_TILE },
      left: { label: '薄片在左边', check: NEXT_TILE },
      standing: { label: '薄片站在中间', hint: '在上面或者在下面', check: '它平的大面还是对着你。现在薄片在哪里？' },
      under: { label: '平的大面朝下', hint: '薄片躺在魔方底下', check: NEXT_TILE },
    },
    yes: '四个都上去了！',
  },
  cross: {
    title: '底层十字',
    goal: '底层有一个平平的十字，每条边都和侧面一样平。',
    test: '看看魔方底下。是不是有一个平平的十字，每条边都和侧面一样平？',
    ask: '现在把薄片一个一个送到底层，送到和它相配的侧面下面。顶层还有薄片吗？',
    looks: { tile: { label: '有，还有薄片', check: '这个薄片下去了！顶层还有薄片吗？' } },
    yes: '没有了，四个都下去了！',
  },
  corners: {
    title: '底层角块',
    goal: '整个底层都是平的。用手指沿着侧面摸一圈：没有台阶。',
    test: '整个底层是不是平的，用手指摸一圈也没有台阶？',
    ask: '找一个还没到家的**薄角块**，它像一本小书。它在哪里？',
    looks: {
      standing: { label: '在顶层，立着', hint: '像书立在书架上', check: '你的角块就在自己家的正上方。它在哪一边？' },
      flat: { label: '在顶层，平躺着', hint: '像书平放在桌上', check: '现在你的角块立起来了，像书立在书架上。' },
      stuck: { label: '在底层，但是不对', hint: '它是歪的，或者摸到台阶', check: '现在你的角块在顶层了。它是什么样子？' },
      right: { label: '在右边', check: NEXT_CORNER },
      left: { label: '在左边', check: NEXT_CORNER },
    },
    yes: '四个都进去了！',
  },
  middle: {
    title: '中间层',
    goal: '四个边块填满中间层。用手指摸一圈：两层都平平的！',
    test: '用手指摸一圈中间层。是不是都没有台阶？',
    ask: '看看顶层的四个边块。有没有一个和最高的中心块**不一样平**？',
    looks: {
      found: { label: '有，找到一个', hint: '它们中间有一个台阶', check: '哪边的中心块凸出来的，和你的边块一样高？不确定？随便试一边！' },
      stuck: { label: '没有，但是中间层有台阶', hint: '有一个边块卡在那里', check: '这个边块现在在顶层了。接下来送它回家。' },
      right: { label: '右边的中心块', check: NEXT_EDGE },
      left: { label: '左边的中心块', check: NEXT_EDGE },
      wrongRight: { label: '它的家在左边', check: NEXT_EDGE },
      wrongLeft: { label: '它的家在右边', check: NEXT_EDGE },
    },
    yes: '中间层全平了！',
  },
  topcross: {
    title: '顶层十字',
    goal: '顶层有一个平平的十字。',
    test: '看看顶层。是不是有一个平平的十字？',
    ask: '从上往下看顶层。哪些边块是**平的**，和最高的中心块一样高？',
    looks: {
      dot: { label: '一个都没有', check: '现在有两个平的边块，拼成一个拐角。' },
      bend: { label: '两个，拼成拐角', check: '现在两个平的边块连成一条线了。' },
      line: { label: '两个，连成一条线', check: '现在有一个平平的十字了！' },
    },
    yes: '四个都平：是十字！',
  },
  topedges: {
    title: '对齐十字',
    goal: '十字的每条边都和侧面一样平。',
    test: '转一转顶层。十字的四条边是不是可以都和侧面一样平？',
    ask: '慢慢转顶层。看到十字有**两条**边和侧面一样平就停下来，也可能四条都平。你看到什么？',
    looks: {
      next: { label: '两条，挨在一起', check: '四条边都和侧面一样平了！' },
      across: { label: '两条，面对面', check: '现在再慢慢转顶层，直到挨在一起的两条边都平。' },
    },
    yes: '四条都平了！',
  },
  twist: {
    title: '角块转平',
    goal: '整个顶层都是平的，角块也一样。',
    test: '整个顶层是不是都平了，角块也一样？',
    ask: '看看顶层的四个角块。有没有**矮下去**的？',
    looks: {
      corner: { label: '有，有一个矮下去了', hint: '可能不止一个', check: '这个角块平了！底层现在看起来乱了，这很正常。还有矮下去的角块吗？' },
      flat: { label: '没有，顶层全是平的', check: '顶层都平了，底层也变回来了！' },
    },
    yes: '都平了！',
    tip: '在对着你的那一面贴一张小贴纸。这样你一直知道哪边是前面，休息一下再回来也不会忘。',
  },
  topcorners: {
    title: '角块回家',
    goal: '六个面都平平整整。还原成功！',
    test: '整个魔方是不是都平了？',
    ask: '用手指摸摸顶层的每个角块，两边都摸。**没有台阶**的角块就到家了。有几个到家了？',
    looks: {
      one: { label: '只有一个', check: '六个面都平平整整。你做到了！' },
      none: { label: '一个都没有', check: '再摸一摸四个角块。现在有一个到家了。' },
    },
    yes: '四个都到家，还原了！',
  },
};
