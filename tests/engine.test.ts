import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CITY_LAYOUTS,
  CIVIC_GRANT_POINTS,
  CRANE_SEAL_POINTS,
  CityPuzzleEngine,
  MAX_ACTIVE_JUMPERS,
  MAX_HAZARD_STREAK,
  UTILITY_DROUGHT_TURNS,
  getDailyChallengeConfig,
  getPieceWeightsForTurn,
  isPlayableInLayout,
  mergeRequirement
} from '../src/engine.ts';
import type { CityId } from '../src/types.ts';

function makeSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function findSeedInRange(min: number, max: number): number {
  for (let seed = 1; seed < 100000; seed++) {
    const f = ((Math.imul(1664525, seed) + 1013904223) >>> 0) / 0x100000000;
    if (f >= min && f < max) return seed;
  }
  throw new Error(`No seed found in [${min}, ${max})`);
}

test('all 4 city layouts have exact variable dimensions, shaped feature counts, and clean starter boards', () => {
  const expected: Record<CityId, { rows: number; cols: number; playable: number; starter: number }> = {
    kyoto: { rows: 6, cols: 6, playable: 34, starter: 6 },
    hongkong: { rows: 7, cols: 6, playable: 39, starter: 7 },
    tokyo: { rows: 7, cols: 6, playable: 41, starter: 7 },
    nyc: { rows: 7, cols: 7, playable: 46, starter: 8 }
  };

  for (const [cityId, exp] of Object.entries(expected) as Array<[CityId, typeof expected.kyoto]>) {
    const layout = CITY_LAYOUTS[cityId];
    assert.equal(layout.rows, exp.rows);
    assert.equal(layout.cols, exp.cols);

    let playableCount = 0;
    for (let r = 0; r < layout.rows; r++) {
      for (let c = 0; c < layout.cols; c++) {
        if (isPlayableInLayout(layout, r, c)) playableCount += 1;
      }
    }
    assert.equal(playableCount, exp.playable);

    // Confirm starter board skips features, places expected count, and creates zero 3-matches
    const engine = new CityPuzzleEngine(makeSeededRng(100 + exp.playable), cityId);
    const board = engine.getBoard();
    assert.equal(board.length, exp.rows);
    assert.equal(board[0].length, exp.cols);

    let count = 0;
    for (let r = 0; r < layout.rows; r++) {
      for (let c = 0; c < layout.cols; c++) {
        const cell = board[r][c];
        if (!cell) continue;
        count += 1;
        assert.equal(isPlayableInLayout(layout, r, c), true);

        const visited = new Set<string>([`${r},${c}`]);
        const q = [{ r, c }];
        while (q.length > 0) {
          const cur = q.shift()!;
          for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
            const nr = cur.r + dr;
            const nc = cur.c + dc;
            const key = `${nr},${nc}`;
            if (isPlayableInLayout(layout, nr, nc) && !visited.has(key) && board[nr][nc]?.kind === cell.kind) {
              visited.add(key);
              q.push({ r: nr, c: nc });
            }
          }
        }
        assert.ok(visited.size < mergeRequirement(cell.kind));
      }
    }
    assert.equal(count, exp.starter);
  }
});

test('Kyoto Zen Koi Pond gives +35% bonus to adjacent merges', () => {
  const engine = new CityPuzzleEngine(() => 0.1, 'kyoto');
  // Pond is at (2,0) and (3,0); merging onto (2,1) is adjacent to pond!
  engine.setBoardForTest(
    [
      { r: 1, c: 1, kind: 'b1' },
      { r: 2, c: 2, kind: 'b1' }
    ],
    'b1',
    null,
    'kyoto'
  );
  const res = engine.interact(2, 1);
  assert.equal(res.merges[0].points, 27); // Math.round(20 * 1.35)
  assert.equal(res.merges[0].bonusTag, 'ZEN +35%');
});

test('Hong Kong Vertical Density gives 2.5x Super and allows 3x b8 -> b9 when one is Super', () => {
  const engine = new CityPuzzleEngine(() => 0.1, 'hongkong');
  // 4-match b1 -> b2 pays 20 * 2.5 = 50
  engine.setBoardForTest(
    [
      { r: 2, c: 2, kind: 'b1' },
      { r: 2, c: 4, kind: 'b1' },
      { r: 1, c: 3, kind: 'b1' }
    ],
    'b1',
    null,
    'hongkong'
  );
  const resSuper = engine.interact(2, 3);
  assert.equal(resSuper.merges[0].isSuper, true);
  assert.equal(resSuper.merges[0].points, 50);

  // 3 normal b8 do NOT merge into b9
  engine.setBoardForTest(
    [
      { r: 2, c: 2, kind: 'b8' },
      { r: 2, c: 4, kind: 'b8' }
    ],
    'blueprint',
    null,
    'hongkong'
  );
  assert.equal(engine.previewPlacement(2, 3).valid, false);

  // 2 b8 (one Super) + Blueprint -> 3 connected b8 -> merges into b9!
  engine.setBoardForTest(
    [
      { r: 2, c: 2, kind: 'b8', isSuper: true },
      { r: 2, c: 4, kind: 'b8', isSuper: false }
    ],
    'blueprint',
    null,
    'hongkong'
  );
  const resB9 = engine.interact(2, 3);
  assert.equal(resB9.ok, true);
  assert.equal(resB9.merges[0].resultKind, 'b9');
});

test('Tokyo Neon Overclock scales chains +100%/step and gives +40% beside Shibuya Crossing', () => {
  const engine = new CityPuzzleEngine(() => 0.1, 'tokyo');
  // Crossing is at (3,2); placing at (3,3) triggers a 3-step chain right next to Crossing!
  engine.setBoardForTest(
    [
      { r: 2, c: 3, kind: 'b1' },
      { r: 4, c: 3, kind: 'b1' },
      { r: 3, c: 4, kind: 'b2' },
      { r: 3, c: 5, kind: 'b2' },
      { r: 2, c: 4, kind: 'b3' },
      { r: 2, c: 5, kind: 'b3' }
    ],
    'b1',
    null,
    'tokyo'
  );
  // Make sure b3s connect to (3,3): put them at (4,2) & (5,2) -> no, (3,1) is Crossing-adjacent, put at (1,3) & (0,3) -> wait use (2,3)&(4,3) for b1, (3,4)&(3,5) for b2, (3,1) is across Crossing.
  // Easier exact layout at (3,3): b1 at (2,3),(4,3); b2 at (3,4),(4,4); b3 at (2,2)? No orthogonal to (3,3): neighbors of (3,3) are (2,3),(4,3),(3,4),(3,2=crossing).
  // Put b1 at (4,3),(5,3); b2 at (2,3),(1,3); b3 at (3,4),(3,5)!
  engine.setBoardForTest(
    [
      { r: 4, c: 3, kind: 'b1' },
      { r: 5, c: 3, kind: 'b1' },
      { r: 2, c: 3, kind: 'b2' },
      { r: 1, c: 3, kind: 'b2' },
      { r: 3, c: 4, kind: 'b3' },
      { r: 3, c: 5, kind: 'b3' }
    ],
    'b1',
    null,
    'tokyo'
  );
  const res = engine.interact(3, 3);
  assert.equal(res.merges.length, 3);
  assert.equal(res.merges[0].points, 28); // 20 * 1.0 * 1.4
  assert.equal(res.merges[1].points, 280); // 100 * 2.0 * 1.4
  assert.equal(res.merges[2].points, 2100); // 500 * 3.0 * 1.4
  assert.equal(res.merges[2].bonusTag, 'CROSSING +40%');
});

test('New York Midtown Grid rewards straight 3+ lines (+35%) and Central Park adjacency (+25%)', () => {
  const engine = new CityPuzzleEngine(() => 0.1, 'nyc');
  // Park is at (1,2),(1,3),(1,4). Straight row at r=2 (adjacent to park!) -> 1.35 * 1.25!
  engine.setBoardForTest(
    [
      { r: 2, c: 2, kind: 'b1' },
      { r: 2, c: 4, kind: 'b1' }
    ],
    'b1',
    null,
    'nyc'
  );
  const res = engine.interact(2, 3);
  assert.equal(res.merges[0].points, Math.round(20 * 1.35 * 1.25));
  assert.equal(res.merges[0].bonusTag, 'GRID +35% · PARK +25%');

  // Bent L-shape away from park -> plain 20 pts
  engine.setBoardForTest(
    [
      { r: 5, c: 2, kind: 'b1' },
      { r: 4, c: 3, kind: 'b1' }
    ],
    'b1',
    null,
    'nyc'
  );
  const resPlain = engine.interact(5, 3);
  assert.equal(resPlain.merges[0].points, 20);
});

test('Blueprint completes wildcard merges, upgrades b1..b7 directly with cascade, and rejects empty unmatched cells', () => {
  const engine = new CityPuzzleEngine(() => 0.1, 'kyoto');
  // Empty cell with no match -> invalid (NO rocks ever!)
  engine.setBoardForTest([], 'blueprint', null, 'kyoto');
  assert.equal(engine.previewPlacement(3, 3).valid, false);
  assert.equal(engine.interact(3, 3).ok, false);

  // Direct +1 tier upgrade on b2 -> b3, cascading into 2 neighboring b3 -> b4!
  engine.setBoardForTest(
    [
      { r: 2, c: 3, kind: 'b2' },
      { r: 2, c: 2, kind: 'b3' },
      { r: 2, c: 4, kind: 'b3' }
    ],
    'blueprint',
    null,
    'kyoto'
  );
  const resUp = engine.interact(2, 3);
  assert.equal(resUp.ok, true);
  assert.equal(resUp.action, 'blueprint');
  assert.equal(resUp.merges.length, 2);
  assert.equal(resUp.merges[0].resultKind, 'b3');
  assert.equal(resUp.merges[1].resultKind, 'b4');
  assert.equal(engine.getBoard()[2][3]?.kind, 'b4');
});

test('Crane seals hazards, relocates buildings (preserving Super), cancels on origin, and demolishes when full', () => {
  const engine = new CityPuzzleEngine(() => 0.1, 'kyoto');
  // Seal roamer -> landmark (+750)
  engine.setBoardForTest([{ r: 2, c: 2, kind: 'roamer' }], 'crane', null, 'kyoto');
  const resSeal = engine.interact(2, 2);
  assert.equal(resSeal.ok, true);
  assert.equal(resSeal.action, 'crane_seal');
  assert.equal(resSeal.scoreDelta, CRANE_SEAL_POINTS);
  assert.equal(engine.getBoard()[2][2]?.kind, 'landmark');

  // Relocate Super b2 to merge with 2 b2s
  engine.setBoardForTest(
    [
      { r: 0, c: 0, kind: 'b2', isSuper: true },
      { r: 4, c: 2, kind: 'b2' },
      { r: 4, c: 4, kind: 'b2' }
    ],
    'crane',
    null,
    'kyoto'
  );
  const pick = engine.interact(0, 0);
  assert.equal(pick.action, 'crane_pick');
  assert.equal(engine.getCraneCarry()?.kind, 'b2');
  assert.equal(engine.getCraneCarry()?.isSuper, true);
  assert.equal(engine.useHold().ok, false); // blocked while carrying!

  // Drop back on origin cancels pickup & keeps Crane
  const cancel = engine.interact(0, 0);
  assert.equal(cancel.action, 'crane_cancel');
  assert.equal(engine.getCraneCarry(), null);
  assert.equal(engine.getCurrentPiece(), 'crane');
  assert.equal(engine.getBoard()[0][0]?.isSuper, true);

  // Pick again and drop at (4,3) -> merges into b3!
  engine.interact(0, 0);
  const drop = engine.interact(4, 3);
  assert.equal(drop.action, 'crane_drop');
  assert.equal(drop.merges[0].resultKind, 'b3');
  assert.equal(engine.getBoard()[4][3]?.kind, 'b3');

  // Full board -> demolishes tile and frees space
  const full: Array<{ r: number; c: number; kind: 'b5' }> = [];
  const layout = CITY_LAYOUTS.kyoto;
  for (let r = 0; r < layout.rows; r++) {
    for (let c = 0; c < layout.cols; c++) {
      if (isPlayableInLayout(layout, r, c)) full.push({ r, c, kind: 'b5' });
    }
  }
  engine.setBoardForTest(full, 'crane', null, 'kyoto');
  const demo = engine.interact(1, 1);
  assert.equal(demo.action, 'crane_demolish');
  assert.equal(engine.getBoard()[1][1], null);
  assert.equal(engine.isGameOver(), false);
});

test('sealing roamers against feature walls creates landmarks with +25%/+50% neighbor aura and claimable Grand Grant', () => {
  const engine = new CityPuzzleEngine(() => 0.1, 'kyoto');
  // Pond at (2,0),(3,0) blocks left exit of roamer at (2,1). Surround top/bottom and seal right!
  engine.setBoardForTest(
    [
      { r: 2, c: 1, kind: 'roamer' },
      { r: 1, c: 1, kind: 'b5' },
      { r: 3, c: 1, kind: 'b5' }
    ],
    'b1',
    null,
    'kyoto'
  );
  const seal = engine.interact(2, 2);
  assert.equal(seal.trappedHazards.length, 1);
  assert.equal(engine.getBoard()[2][1]?.kind, 'landmark');

  // Merging adjacent to landmark gets +25% aura
  engine.setBoardForTest(
    [
      { r: 4, c: 2, kind: 'landmark' },
      { r: 4, c: 4, kind: 'b1' },
      { r: 3, c: 3, kind: 'b1' }
    ],
    'b1',
    null,
    'kyoto'
  );
  const auraMerge = engine.interact(4, 3);
  assert.equal(auraMerge.merges[0].points, 25); // 20 * 1.25
  assert.equal(auraMerge.merges[0].bonusTag, 'LANDMARK +25%');

  // Claiming grand_landmark grants +20,000 without consuming active piece
  engine.setBoardForTest([{ r: 2, c: 2, kind: 'grand_landmark' }], 'b3', null, 'kyoto');
  const grant = engine.interact(2, 2);
  assert.equal(grant.action, 'grant');
  assert.equal(grant.scoreDelta, CIVIC_GRANT_POINTS);
  assert.equal(engine.getBoard()[2][2], null);
  assert.equal(engine.getCurrentPiece(), 'b3');
  assert.equal(engine.getStats().grantsClaimed, 1);
});

test('HUD Hold, Undo, serialize/hydrate v2, and Daily Challenge work cleanly', () => {
  const e1 = new CityPuzzleEngine(987654, 'nyc');
  e1.useHold();
  assert.notEqual(e1.getHeldPiece(), null);
  assert.equal(e1.getStats().turns, 0);

  e1.interact(3, 3);
  const snap = e1.serialize();
  assert.equal(snap.version, 2);
  assert.equal(snap.cityId, 'nyc');

  const e2 = new CityPuzzleEngine(1, 'kyoto');
  e2.hydrate(snap);
  assert.equal(e2.getCityId(), 'nyc');
  assert.deepEqual(e2.getBoard(), e1.getBoard());

  const r1 = e1.interact(4, 4);
  const r2 = e2.interact(4, 4);
  assert.equal(r2.scoreDelta, r1.scoreDelta);
  assert.equal(e2.getCurrentPiece(), e1.getCurrentPiece());

  // Seeded standard RNG undo reproduces exact same dealt piece
  const std = new CityPuzzleEngine(1, 'kyoto');
  std.useRandomRng();
  std.reset(true, undefined, 'kyoto');
  std.interact(4, 4);
  const dealt = std.getCurrentPiece();
  assert.equal(std.undo(), true);
  std.interact(4, 4);
  assert.equal(std.getCurrentPiece(), dealt);

  assert.deepEqual(getDailyChallengeConfig('2026-12-25'), getDailyChallengeConfig('2026-12-25'));
});

test('smooth piece ramp keeps crane > jumper, enforces streak/jumper caps, and biases anti-drought to crane', () => {
  for (const t of [0, 25, 60, 120, 240, 400]) {
    const w = getPieceWeightsForTurn(t);
    const sum = Object.values(w).reduce((a, b) => a + b, 0);
    assert.ok(Math.abs(sum - 100) < 1e-9);
    assert.ok(w.crane > w.jumper);
    if (t <= 25) assert.equal(w.jumper, 0);
  }

  // Hazard streak cap
  const ninjaSeed = findSeedInRange(0.902, 0.925);
  const eStreak = new CityPuzzleEngine(1, 'kyoto');
  eStreak.setBoardForTest([], 'b1', null, 'kyoto');
  const s1 = eStreak.serialize();
  s1.stats.turns = 240;
  s1.hazardStreak = MAX_HAZARD_STREAK;
  s1.rngState = ninjaSeed;
  eStreak.hydrate(s1);
  eStreak.useHold();
  assert.notEqual(eStreak.getCurrentPiece(), 'roamer');
  assert.notEqual(eStreak.getCurrentPiece(), 'jumper');

  // Active jumper cap converts extra jumper rolls to roamer
  const eCap = new CityPuzzleEngine(1, 'kyoto');
  eCap.setBoardForTest(
    [
      { r: 2, c: 2, kind: 'jumper' },
      { r: 3, c: 3, kind: 'jumper' }
    ],
    'b1',
    null,
    'kyoto'
  );
  const s2 = eCap.serialize();
  s2.stats.turns = 240;
  s2.rngState = ninjaSeed;
  eCap.hydrate(s2);
  eCap.useHold();
  assert.equal(MAX_ACTIVE_JUMPERS, 2);
  assert.equal(eCap.getCurrentPiece(), 'roamer');

  // Anti-drought prefers crane when jumper is active
  const droughtSeed = findSeedInRange(0.1, 0.45);
  const eDrought = new CityPuzzleEngine(1, 'kyoto');
  eDrought.setBoardForTest([{ r: 2, c: 2, kind: 'jumper' }], 'b1', null, 'kyoto');
  const s3 = eDrought.serialize();
  s3.turnsSinceUtility = UTILITY_DROUGHT_TURNS;
  s3.rngState = droughtSeed;
  eDrought.hydrate(s3);
  eDrought.useHold();
  assert.equal(eDrought.getCurrentPiece(), 'crane');
});
