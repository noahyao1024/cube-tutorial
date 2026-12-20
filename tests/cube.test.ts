import { describe, expect, it } from 'vitest';
import { invertAlg, parseMove, repeatAlg, turnToMove } from '../src/cube/notation';
import { cellFromName, pieceIndex, pieceName } from '../src/cube/pieces';
import { INV, MUL, ROT_COUNT, ROT_ID } from '../src/cube/rot';
import { ALG, STAGES, levelOf, practiceState, randomScramble, seededRandom, solve, stageIndex } from '../src/cube/solver';
import { CubeState, FACE_VEC } from '../src/cube/state';

const top = (side: keyof typeof FACE_VEC) => cellFromName(`U${side}`);

describe('rotations', () => {
  it('has 24 rotations with inverses', () => {
    expect(ROT_COUNT).toBe(24);
    for (let r = 0; r < 24; r++) expect(MUL[r][INV[r]]).toBe(ROT_ID);
  });
});

describe('notation', () => {
  it('round-trips every move', () => {
    for (const letter of 'UDLRFBMESxyzudlrfb') {
      for (const suffix of ['', "'", '2']) {
        const move = letter + suffix;
        expect(turnToMove(parseMove(move))).toBe(move);
      }
    }
  });

  it('inverts algorithms', () => {
    expect(invertAlg("R U2 F'")).toEqual(['F', 'U2', "R'"]);
  });
});

describe('cube state', () => {
  it('starts solved and returns after four turns', () => {
    for (const move of ['R', 'L', 'U', 'D', 'F', 'B', 'M', 'E', 'S']) {
      const s = CubeState.from([move, move, move, move]);
      expect(s.equals(CubeState.solved())).toBe(true);
    }
  });

  it('moves pieces the way the letters say', () => {
    // R carries the front-top-right corner to the back-top-right.
    expect(CubeState.from('R').pos(pieceIndex('UFR'))).toEqual(cellFromName('UBR'));
    // U carries the front edge to the left.
    expect(CubeState.from('U').pos(pieceIndex('UF'))).toEqual(cellFromName('UL'));
    // F carries the top edge to the right.
    expect(CubeState.from('F').pos(pieceIndex('UF'))).toEqual(cellFromName('FR'));
    // x brings the front center to the top; y brings the right center to the front.
    expect(CubeState.from('x').pos(pieceIndex('F'))).toEqual(cellFromName('U'));
    expect(CubeState.from('y').pos(pieceIndex('R'))).toEqual(cellFromName('F'));
  });

  it('knows famous facts about the tricks', () => {
    expect(CubeState.from(repeatAlg(ALG.righty, 6)).isSolved()).toBe(true);
    expect(CubeState.from(repeatAlg(ALG.lefty, 6)).isSolved()).toBe(true);
    expect(CubeState.from(repeatAlg(ALG.swapEdges, 6)).isSolved()).toBe(true);
    expect(CubeState.from(repeatAlg(ALG.cycleCorners, 3)).isSolved()).toBe(true);
    expect(CubeState.from(repeatAlg(ALG.twist, 6)).isSolved()).toBe(true);
    expect(CubeState.from('R U').isSolved()).toBe(false);
  });

  it('is solved however it is held', () => {
    expect(CubeState.from('x y2 z').isSolved()).toBe(true);
    expect(CubeState.from("x R x'").isSolved()).toBe(false);
  });

  it('serialises', () => {
    const s = CubeState.from("R U F' D2 L B x y");
    expect(CubeState.parse(s.serialize()).equals(s)).toBe(true);
  });
});

describe('the taught tricks do what the lessons say', () => {
  it('send it right / left drops the roof-front edge into the middle layer', () => {
    const right = CubeState.from(invertAlg(ALG.goRight));
    expect(right.pos(pieceIndex('FR'))).toEqual(cellFromName('UF'));
    expect(levelOf(right)).toBe(3);
    const left = CubeState.from(invertAlg(ALG.goLeft));
    expect(left.pos(pieceIndex('FL'))).toEqual(cellFromName('UF'));
    expect(levelOf(left)).toBe(3);
  });

  it('roof cross: dot -> corner -> line -> cross', () => {
    const flat = (s: CubeState) => (['F', 'R', 'B', 'L'] as const).filter((side) => s.colorAt(top(side), FACE_VEC.U) === 'U');
    // Start from a cross and undo the trick: that is the "line" case, left to right.
    const line = CubeState.from(invertAlg(ALG.roofCross));
    expect(flat(line)).toEqual(['R', 'L']);
    // Undo it again from the line, the other way round, to get a corner shape at back-left.
    const bend = CubeState.from(invertAlg(`${ALG.roofCross} ${ALG.roofCross}`));
    expect(flat(bend).sort()).toEqual(['B', 'L']);
    expect(flat(bend.clone().apply(ALG.roofCross)).sort()).toEqual(['L', 'R']);
  });

  it('swap edges: with matches at the back and right, front and left trade places', () => {
    const s = CubeState.from(`${ALG.swapEdges} U`);
    expect(s.pos(pieceIndex('UB'))).toEqual(cellFromName('UB'));
    expect(s.pos(pieceIndex('UR'))).toEqual(cellFromName('UR'));
    expect(s.pos(pieceIndex('UF'))).toEqual(cellFromName('UL'));
    expect(s.pos(pieceIndex('UL'))).toEqual(cellFromName('UF'));
  });

  it('shuffle corners keeps the front-right corner and every edge', () => {
    const s = CubeState.from(ALG.cycleCorners);
    expect(s.pos(pieceIndex('UFR'))).toEqual(cellFromName('UFR'));
    expect(levelOf(s)).toBe(6);
  });

  it('the down move twice twists the front-right roof corner in place', () => {
    const s = CubeState.from(repeatAlg(ALG.twist, 2));
    expect(s.pos(pieceIndex('UFR'))).toEqual(cellFromName('UFR'));
    expect(s.isHome(pieceIndex('UFR'))).toBe(false);
    for (const name of ['UFL', 'UBR', 'UBL', 'UF', 'UR', 'UB', 'UL']) expect(s.isHome(pieceIndex(name))).toBe(true);
  });
});

describe('solver', () => {
  it('solves 600 random scrambles, one step after another', () => {
    const random = seededRandom(7);
    let total = 0;
    let longest = 0;
    for (let n = 0; n < 600; n++) {
      const s = CubeState.from(randomScramble(random));
      if (n % 3 === 1) s.apply(['x', 'y', "z'", 'x2'][n % 4]);
      const chunks = solve(s);
      let last = -1;
      let count = 0;
      for (const chunk of chunks) {
        const index = stageIndex(chunk.stage);
        expect(index).toBeGreaterThanOrEqual(last);
        // When a new step starts, everything before it is finished.
        if (index > last && index > 0) expect(levelOf(s)).toBeGreaterThanOrEqual(index);
        last = index;
        s.apply(chunk.moves);
        count += chunk.moves.length;
      }
      expect(s.isSolved()).toBe(true);
      expect(levelOf(s)).toBe(8);
      total += count;
      longest = Math.max(longest, count);
    }
    console.log(`average ${Math.round(total / 600)} moves, longest ${longest}`);
  });

  it('has nothing to do on a solved cube', () => {
    expect(solve(CubeState.solved())).toEqual([]);
  });

  it('holds matching roof edges at the back and right before swapping', () => {
    const random = seededRandom(11);
    let seen = 0;
    for (let n = 0; n < 300; n++) {
      const s = CubeState.from(randomScramble(random));
      for (const chunk of solve(s)) {
        if (chunk.kind === 'swap') {
          seen++;
          for (const side of ['B', 'R'] as const) expect(s.colorAt(top(side), FACE_VEC[side])).toBe(s.centerColor(FACE_VEC[side]));
          for (const side of ['F', 'L'] as const) expect(s.colorAt(top(side), FACE_VEC[side])).not.toBe(s.centerColor(FACE_VEC[side]));
        }
        s.apply(chunk.moves);
      }
    }
    expect(seen).toBeGreaterThan(50);
  });

  it('builds practice positions for every step', () => {
    const random = seededRandom(3);
    for (const stage of STAGES) {
      for (let n = 0; n < 20; n++) {
        const s = practiceState(stage, random);
        expect(levelOf(s)).toBe(STAGES.indexOf(stage));
        const first = solve(s).find((chunk) => chunk.stage !== 'hold');
        expect(first?.stage).toBe(stage);
      }
    }
  });

  it('names pieces', () => {
    expect(pieceName(pieceIndex('UFR'))).toBe('UFR');
    expect(pieceName(pieceIndex('RF'))).toBe('FR');
  });
});
