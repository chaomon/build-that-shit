import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GRID_SIZE,
  STOREHOUSE,
  TripleTownEngine,
  getDailyChallengeConfig,
  isPlayable,
  mergeRequirement
} from '../src/engine.ts';

function makeSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

test('initial board has no pre-existing 3-matches and storehouse is empty', () => {
  for (let seed = 1; seed <= 25; seed++) {
    const engine = new TripleTownEngine(makeSeededRng(seed));
    const board = engine.getBoard();
    assert.equal(board[STOREHOUSE.r][STOREHOUSE.c], null);
    let count = 0;
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const cell = board[r][c];
        if (!cell) continue;
        count += 1;
        assert.ok(isPlayable(r, c));
        // Count orthogonal same-kind component using BFS
        const visited = new Set<string>([`${r},${c}`]);
        const q = [{ r, c }];
        while (q.length > 0) {
          const cur = q.shift()!;
          for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
            const nr = cur.r + dr;
            const nc = cur.c + dc;
            const key = `${nr},${nc}`;
            if (isPlayable(nr, nc) && !visited.has(key) && board[nr][nc]?.kind === cell.kind) {
              visited.add(key);
              q.push({ r: nr, c: nc });
            }
          }
        }
        assert.ok(
          visited.size < mergeRequirement(cell.kind),
          `Seed ${seed} spawned illegal match at (${r},${c}) for ${cell.kind}`
        );
      }
    }
    assert.equal(count, 6);
  }
});

test('3-match merges onto placed cell; 4-match creates Super (2x); Super merges with normal', () => {
  const engine = new TripleTownEngine(() => 0.1);
  engine.setBoardForTest(
    [
      { r: 2, c: 2, kind: 'b1' },
      { r: 2, c: 4, kind: 'b1' }
    ],
    'b1'
  );
  const res3 = engine.interact(2, 3);
  assert.equal(res3.ok, true);
  assert.equal(res3.merges.length, 1);
  assert.deepEqual(res3.merges[0].to, { r: 2, c: 3 });
  assert.equal(res3.merges[0].resultKind, 'b2');
  assert.equal(res3.merges[0].isSuper, false);
  assert.equal(res3.merges[0].points, 20);
  assert.equal(engine.getBoard()[2][2], null);
  assert.equal(engine.getBoard()[2][4], null);
  assert.equal(engine.getBoard()[2][3]?.kind, 'b2');

  // 4-match -> Super b2 (40 pts)
  engine.setBoardForTest(
    [
      { r: 1, c: 3, kind: 'b1' },
      { r: 3, c: 3, kind: 'b1' },
      { r: 2, c: 2, kind: 'b1' }
    ],
    'b1'
  );
  const res4 = engine.interact(2, 3);
  assert.equal(res4.ok, true);
  assert.equal(res4.merges[0].isSuper, true);
  assert.equal(res4.merges[0].points, 40);
  assert.equal(engine.getBoard()[2][3]?.isSuper, true);
  assert.equal(engine.getStats().supersBuilt, 1);

  // Super + 2 normal merge together cleanly
  engine.setBoardForTest(
    [
      { r: 2, c: 2, kind: 'b2', isSuper: true },
      { r: 2, c: 4, kind: 'b2', isSuper: false }
    ],
    'b2'
  );
  const resMix = engine.interact(2, 3);
  assert.equal(resMix.merges.length, 1);
  assert.equal(resMix.merges[0].resultKind, 'b3');
  assert.equal(engine.getBoard()[2][3]?.kind, 'b3');
});

test('multi-tier chain reaction multiplies points across depths', () => {
  const engine = new TripleTownEngine(() => 0.1);
  engine.setBoardForTest(
    [
      { r: 2, c: 1, kind: 'b1' },
      { r: 2, c: 2, kind: 'b1' },
      { r: 1, c: 3, kind: 'b2' },
      { r: 3, c: 3, kind: 'b2' },
      { r: 2, c: 4, kind: 'b3' },
      { r: 2, c: 5, kind: 'b3' }
    ],
    'b1'
  );
  const res = engine.interact(2, 3);
  assert.equal(res.merges.length, 3);
  assert.equal(res.merges[0].resultKind, 'b2');
  assert.equal(res.merges[0].points, 20); // 1.0x
  assert.equal(res.merges[1].resultKind, 'b3');
  assert.equal(res.merges[1].points, 150); // 100 * 1.5x
  assert.equal(res.merges[2].resultKind, 'b4');
  assert.equal(res.merges[2].points, 1000); // 500 * 2.0x
  assert.equal(engine.getBoard()[2][3]?.kind, 'b4');
  assert.equal(engine.getStats().bestChain, 3);
  assert.equal(engine.getStats().highestBuilding, 'b4');
});

test('b8 requires 4 to merge into b9, and b9 does not merge further', () => {
  const engine = new TripleTownEngine(() => 0.1);
  engine.setBoardForTest(
    [
      { r: 2, c: 2, kind: 'b8' },
      { r: 2, c: 4, kind: 'b8' },
      { r: 2, c: 3, kind: 'b7' },
      { r: 1, c: 3, kind: 'b7' }
    ],
    'b7'
  );
  // 3 b7 -> 1 b8 next to 2 b8 (only 3 b8 total, must NOT merge!)
  const resNo = engine.interact(3, 3);
  assert.equal(resNo.merges.length, 1);
  assert.equal(resNo.merges[0].resultKind, 'b8');
  assert.equal(engine.getBoard()[3][3]?.kind, 'b8');

  // Now 3 b8 + 1 Crystal -> 4 b8 -> b9!
  engine.setBoardForTest(
    [
      { r: 2, c: 2, kind: 'b8' },
      { r: 2, c: 4, kind: 'b8' },
      { r: 1, c: 3, kind: 'b8' }
    ],
    'crystal'
  );
  const resYes = engine.interact(2, 3);
  assert.equal(resYes.merges.length, 1);
  assert.equal(resYes.merges[0].resultKind, 'b9');
  assert.equal(resYes.merges[0].isSuper, false); // 4 is minimum for b8
  assert.equal(engine.getBoard()[2][3]?.kind, 'b9');

  // 4 b9 do NOT merge further
  engine.setBoardForTest(
    [
      { r: 2, c: 2, kind: 'b9' },
      { r: 2, c: 4, kind: 'b9' },
      { r: 1, c: 3, kind: 'b9' }
    ],
    'crystal'
  );
  const resCap = engine.interact(2, 3);
  assert.equal(resCap.placedKind, 'rock');
  assert.equal(resCap.merges.length, 0);
});

test('crystal selects highest-tier match, matches rocks, and falls back to rock', () => {
  const engine = new TripleTownEngine(() => 0.1);
  engine.setBoardForTest(
    [
      // b1 match available on left/top
      { r: 2, c: 2, kind: 'b1' },
      { r: 1, c: 3, kind: 'b1' },
      // b5 match available on right/bottom (higher priority!)
      { r: 2, c: 4, kind: 'b5' },
      { r: 3, c: 3, kind: 'b5' }
    ],
    'crystal'
  );
  const resHi = engine.interact(2, 3);
  assert.equal(resHi.action, 'crystal');
  assert.equal(resHi.placedKind, 'b5');
  assert.equal(engine.getBoard()[2][3]?.kind, 'b6');

  // Matches 2 rocks -> mountain
  engine.setBoardForTest(
    [
      { r: 2, c: 2, kind: 'rock' },
      { r: 2, c: 4, kind: 'rock' }
    ],
    'crystal'
  );
  const resRock = engine.interact(2, 3);
  assert.equal(resRock.placedKind, 'rock');
  assert.equal(engine.getBoard()[2][3]?.kind, 'mountain');

  // No match -> turns into rock
  engine.setBoardForTest([], 'crystal');
  const resFallback = engine.interact(3, 3);
  assert.equal(resFallback.placedKind, 'rock');
  assert.equal(engine.getBoard()[3][3]?.kind, 'rock');
});

test('bot clears buildings (floor 0), traps bears into tombstones (cascading), and cracks mountain into chest', () => {
  const engine = new TripleTownEngine(() => 0.1);
  // Clearing building clamps score >= 0
  engine.setBoardForTest([{ r: 2, c: 2, kind: 'b5' }], 'bot');
  const resEmpty = engine.interact(3, 3);
  assert.equal(resEmpty.ok, false);
  const resClear = engine.interact(2, 2);
  assert.equal(resClear.ok, true);
  assert.equal(engine.getBoard()[2][2], null);
  assert.equal(engine.getStats().score, 0);

  // Bot on bear turns into tombstone and cascades with 2 existing tombstones -> shrine1
  engine.setBoardForTest(
    [
      { r: 2, c: 2, kind: 'tombstone' },
      { r: 2, c: 4, kind: 'tombstone' },
      { r: 2, c: 3, kind: 'bear' }
    ],
    'bot'
  );
  const resBear = engine.interact(2, 3);
  assert.equal(resBear.ok, true);
  assert.equal(resBear.merges[0].resultKind, 'shrine1');
  assert.equal(engine.getBoard()[2][3]?.kind, 'shrine1');

  // Bot on ninja -> tombstone
  engine.setBoardForTest([{ r: 3, c: 3, kind: 'ninja' }], 'bot');
  const resNinja = engine.interact(3, 3);
  assert.equal(resNinja.ok, true);
  assert.equal(engine.getBoard()[3][3]?.kind, 'tombstone');

  // Bot on mountain -> chest
  engine.setBoardForTest([{ r: 4, c: 4, kind: 'mountain' }], 'bot');
  const resMtn = engine.interact(4, 4);
  assert.equal(resMtn.ok, true);
  assert.equal(engine.getBoard()[4][4]?.kind, 'chest');
});

test('bear traps (single & connected group), partially open pair survives, and ninja teleports', () => {
  const engine = new TripleTownEngine(() => 0.1);
  // Single bear surrounded on 3 sides; placing at (1,1) seals last exit
  engine.setBoardForTest(
    [
      { r: 0, c: 1, kind: 'bear' },
      { r: 0, c: 2, kind: 'rock' }
      // (0,0) is storehouse (blocked!), (1,1) is last exit!
    ],
    'b1'
  );
  const resTrap1 = engine.interact(1, 1);
  assert.equal(resTrap1.trappedBears.length, 1);
  assert.equal(engine.getBoard()[0][1]?.kind, 'tombstone');

  // Connected pair of bears: sealing last exit converts BOTH
  engine.setBoardForTest(
    [
      { r: 2, c: 2, kind: 'bear' },
      { r: 2, c: 3, kind: 'bear' },
      { r: 1, c: 2, kind: 'rock' },
      { r: 1, c: 3, kind: 'rock' },
      { r: 3, c: 2, kind: 'rock' },
      { r: 3, c: 3, kind: 'rock' },
      { r: 2, c: 1, kind: 'rock' }
    ],
    'b1'
  );
  const resTrap2 = engine.interact(2, 4);
  assert.equal(resTrap2.trappedBears.length, 2);
  assert.equal(engine.getBoard()[2][2]?.kind, 'tombstone');
  assert.equal(engine.getBoard()[2][3]?.kind, 'tombstone');
  assert.equal(engine.getStats().bearsTrapped, 2);

  // Partially open connected pair survives (and moves if adjacent open exists)
  engine.setBoardForTest(
    [
      { r: 2, c: 2, kind: 'bear' },
      { r: 2, c: 3, kind: 'bear' },
      { r: 1, c: 2, kind: 'rock' },
      { r: 1, c: 3, kind: 'rock' },
      { r: 3, c: 2, kind: 'rock' },
      { r: 3, c: 3, kind: 'rock' },
      { r: 2, c: 1, kind: 'rock' }
      // (2,4) stays open!
    ],
    'b1'
  );
  const resOpen = engine.interact(5, 5);
  assert.equal(resOpen.trappedBears.length, 0);

  // Ninja teleports when empty space exists
  engine.setBoardForTest(
    [
      { r: 2, c: 2, kind: 'ninja' },
      { r: 1, c: 2, kind: 'rock' },
      { r: 3, c: 2, kind: 'rock' },
      { r: 2, c: 1, kind: 'rock' },
      { r: 2, c: 3, kind: 'rock' }
    ],
    'b1'
  );
  const resNinjaMove = engine.interact(5, 5);
  assert.equal(resNinjaMove.trappedBears.length, 0);
  assert.equal(resNinjaMove.bearMoves.length, 1);
  assert.equal(resNinjaMove.bearMoves[0].kind, 'ninja');

  // Ninja dies only when 0 empty cells remain
  const almostFull: Array<{ r: number; c: number; kind: 'rock' | 'ninja' }> = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (!isPlayable(r, c) || (r === 5 && c === 5)) continue;
      almostFull.push({ r, c, kind: r === 2 && c === 2 ? 'ninja' : 'rock' });
    }
  }
  engine.setBoardForTest(almostFull, 'b1');
  const resNinjaTrap = engine.interact(5, 5);
  assert.equal(resNinjaTrap.trappedBears.length, 1);
  assert.equal(engine.getBoard()[2][2]?.kind, 'tombstone');
  assert.equal(engine.isGameOver(), true);
});

test('chests open freely without moving bears or consuming piece, and 3 chests merge into big_chest', () => {
  const engine = new TripleTownEngine(() => 0.1);
  engine.setBoardForTest(
    [
      { r: 2, c: 2, kind: 'chest' },
      { r: 4, c: 4, kind: 'bear' }
    ],
    'b3'
  );
  const resOpen = engine.interact(2, 2);
  assert.equal(resOpen.action, 'chest');
  assert.equal(resOpen.scoreDelta, 10000);
  assert.equal(resOpen.bearMoves.length, 0);
  assert.equal(engine.getBoard()[2][2], null);
  assert.equal(engine.getCurrentPiece(), 'b3');
  assert.equal(engine.getStats().chestsOpened, 1);

  // Merge 3 chests via crystal -> big_chest
  engine.setBoardForTest(
    [
      { r: 2, c: 2, kind: 'chest' },
      { r: 2, c: 4, kind: 'chest' }
    ],
    'crystal'
  );
  const resBig = engine.interact(2, 3);
  assert.equal(resBig.merges[0].resultKind, 'big_chest');
  assert.equal(engine.getBoard()[2][3]?.kind, 'big_chest');
  const resOpenBig = engine.interact(2, 3);
  assert.equal(resOpenBig.scoreDelta, 50000);
});

test('storehouse stash and swap do not move bears or consume turns', () => {
  const engine = new TripleTownEngine(() => 0.1);
  engine.setBoardForTest([{ r: 3, c: 3, kind: 'bear' }], 'b2', null);
  const resStore = engine.interact(STOREHOUSE.r, STOREHOUSE.c);
  assert.equal(resStore.action, 'store');
  assert.equal(resStore.bearMoves.length, 0);
  assert.equal(engine.getHeldPiece(), 'b2');
  assert.equal(engine.getStats().turns, 0);

  const curBeforeSwap = engine.getCurrentPiece();
  const resSwap = engine.useStorehouse();
  assert.equal(resSwap.action, 'swap');
  assert.equal(engine.getCurrentPiece(), 'b2');
  assert.equal(engine.getHeldPiece(), curBeforeSwap);
  assert.equal(engine.getStats().turns, 0);
});

test('game over triggers only when full with no chests and no bot in hand or storehouse', () => {
  const engine = new TripleTownEngine(() => 0.1);
  const makeFull = (override?: (r: number, c: number) => 'chest' | 'rock' | 'b5') => {
    const list: Array<{ r: number; c: number; kind: 'chest' | 'rock' | 'b5' }> = [];
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (!isPlayable(r, c)) continue;
        list.push({ r, c, kind: override ? override(r, c) : 'rock' });
      }
    }
    return list;
  };

  // Full with chest -> NOT game over
  engine.setBoardForTest(makeFull((r, c) => (r === 2 && c === 2 ? 'chest' : 'rock')), 'b1', null);
  assert.equal(engine.isGameOver(), false);

  // Full with bot in storehouse -> NOT game over
  engine.setBoardForTest(makeFull(), 'b1', 'bot');
  assert.equal(engine.isGameOver(), false);

  // Full with 1 empty cell -> filling it ends the game and adds end-game bonus
  const oneEmpty = makeFull((r, c) => (r === 1 && c === 1 ? 'b5' : 'rock')).filter(
    (p) => !(p.r === 5 && p.c === 5)
  );
  engine.setBoardForTest(oneEmpty, 'b1', null);
  assert.equal(engine.isGameOver(), false);
  const resEnd = engine.interact(5, 5);
  assert.equal(resEnd.gameOver, true);
  assert.equal(resEnd.endGameBonus, 1000); // 1 b5 remaining
});

test('previewPlacement previews merges, chains, super, crystal, and traps without mutating', () => {
  const engine = new TripleTownEngine(() => 0.1);
  engine.setBoardForTest(
    [
      { r: 2, c: 1, kind: 'b1' },
      { r: 2, c: 2, kind: 'b1' },
      { r: 1, c: 3, kind: 'b1' },
      { r: 0, c: 1, kind: 'bear' },
      { r: 0, c: 2, kind: 'rock' }
    ],
    'b1'
  );
  const before = JSON.stringify(engine.getState());
  const preview = engine.previewPlacement(2, 3);
  assert.equal(preview.valid, true);
  assert.equal(preview.resultingKind, 'b2');
  assert.equal(preview.isSuper, true);
  assert.equal(preview.mergeCoords.length, 4);

  const trapPreview = engine.previewPlacement(1, 1);
  assert.equal(trapPreview.trapsBears.length, 1);
  assert.deepEqual(trapPreview.trapsBears[0], { r: 0, c: 1 });

  // Confirm ZERO mutation
  assert.equal(JSON.stringify(engine.getState()), before);
});

test('1-step undo restores state, decrements mulligans, and blocks double-undo or game-over undo', () => {
  const engine = new TripleTownEngine(12345);
  assert.equal(engine.canUndo(), false);
  assert.equal(engine.getStats().mulligansLeft, 3);

  engine.setBoardForTest(
    [
      { r: 2, c: 2, kind: 'b1' },
      { r: 2, c: 4, kind: 'b1' }
    ],
    'b1'
  );
  const before = JSON.stringify(engine.getBoard());
  const res = engine.interact(2, 3);
  assert.equal(res.ok, true);
  assert.equal(engine.getBoard()[2][3]?.kind, 'b2');
  assert.equal(engine.canUndo(), true);

  assert.equal(engine.undo(), true);
  assert.equal(JSON.stringify(engine.getBoard()), before);
  assert.equal(engine.getCurrentPiece(), 'b1');
  assert.equal(engine.getStats().score, 0);
  assert.equal(engine.getStats().turns, 0);
  assert.equal(engine.getStats().mulligansLeft, 2);
  // Double-undo blocked
  assert.equal(engine.canUndo(), false);
  assert.equal(engine.undo(), false);

  // Undo blocked on game over
  const almostFull: Array<{ r: number; c: number; kind: 'rock' }> = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (!isPlayable(r, c) || (r === 5 && c === 5)) continue;
      almostFull.push({ r, c, kind: 'rock' });
    }
  }
  engine.setBoardForTest(almostFull, 'b1');
  const resEnd = engine.interact(5, 5);
  assert.equal(resEnd.gameOver, true);
  assert.equal(engine.canUndo(), false);
  assert.equal(engine.undo(), false);
});

test('serialize and hydrate preserve exact board and seeded RNG continuation', () => {
  const e1 = new TripleTownEngine(987654);
  e1.interact(2, 2);
  e1.interact(2, 3);
  const snap = e1.serialize();

  const e2 = new TripleTownEngine(1);
  e2.hydrate(snap);
  assert.deepEqual(e2.getBoard(), e1.getBoard());
  assert.equal(e2.getCurrentPiece(), e1.getCurrentPiece());
  assert.equal(e2.getStats().score, e1.getStats().score);

  const r1 = e1.interact(4, 4);
  const r2 = e2.interact(4, 4);
  assert.equal(r2.scoreDelta, r1.scoreDelta);
  assert.equal(e2.getCurrentPiece(), e1.getCurrentPiece());
});

test('getCorneredBears detects 1-exit single and connected bear groups', () => {
  const engine = new TripleTownEngine(42);
  engine.setBoardForTest(
    [
      // Single cornered bear at (0,1): (0,0) storehouse, (0,2) rock -> only (1,1) open!
      { r: 0, c: 1, kind: 'bear' },
      { r: 0, c: 2, kind: 'rock' },
      // Grouped pair at (4,4)-(4,5) with only (3,4) open!
      { r: 4, c: 4, kind: 'bear' },
      { r: 4, c: 5, kind: 'bear' },
      { r: 3, c: 5, kind: 'rock' },
      { r: 4, c: 3, kind: 'rock' },
      { r: 5, c: 4, kind: 'rock' },
      { r: 5, c: 5, kind: 'rock' },
      // Open bear at (2,2) with multiple exits
      { r: 2, c: 2, kind: 'bear' }
    ],
    'b1'
  );
  const cornered = engine.getCorneredBears();
  assert.equal(cornered.length, 3);
});

test('previewPlacement populates inspectedKind and inspectedSuper on occupied tiles', () => {
  const engine = new TripleTownEngine(7);
  engine.setBoardForTest([{ r: 2, c: 2, kind: 'b5', isSuper: true }], 'b1');
  const p = engine.previewPlacement(2, 2);
  assert.equal(p.valid, false);
  assert.equal(p.inspectedKind, 'b5');
  assert.equal(p.inspectedSuper, true);
});

test('getDailyChallengeConfig is deterministic per date string', () => {
  const a = getDailyChallengeConfig('2026-12-21');
  const b = getDailyChallengeConfig('2026-12-21');
  const c = getDailyChallengeConfig('2026-12-22');
  assert.deepEqual(a, b);
  assert.equal(a.label, 'DEC 21');
  assert.notEqual(a.seed, c.seed);
});
