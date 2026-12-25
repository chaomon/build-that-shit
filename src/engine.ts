import type {
  BoardCell,
  BoardFeatureKind,
  BuildingKind,
  CityBoardLayout,
  CityId,
  Coord,
  CraneCarry,
  EngineSnapshot,
  HazardMove,
  MergeStep,
  PieceKind,
  PreviewInfo,
  RunStats,
  SerializedEngineState,
  TileKind,
  TrappedHazard,
  TurnResult
} from './types';

export const MAX_MULLIGANS = 3;
export const MAX_HAZARD_STREAK = 2;
export const MAX_ACTIVE_JUMPERS = 2;
export const UTILITY_DROUGHT_TURNS = 26;

export const CITY_LAYOUTS: Record<CityId, CityBoardLayout> = {
  kyoto: {
    cityId: 'kyoto',
    rows: 6,
    cols: 6,
    twist: 'zen_pond',
    twistTitle: 'Zen Koi Pond',
    twistDesc: 'Merges beside the pond earn +35% points',
    features: [
      { r: 2, c: 0, kind: 'water' },
      { r: 3, c: 0, kind: 'water' }
    ]
  },
  hongkong: {
    cityId: 'hongkong',
    rows: 7,
    cols: 6,
    twist: 'hk_density',
    twistTitle: 'Vertical Density',
    twistDesc: 'Super merges pay 2.5× · 3× Tier 8 → 9 with a Super',
    features: [
      { r: 0, c: 5, kind: 'harbor' },
      { r: 1, c: 5, kind: 'harbor' },
      { r: 6, c: 0, kind: 'harbor' }
    ]
  },
  tokyo: {
    cityId: 'tokyo',
    rows: 7,
    cols: 6,
    twist: 'tokyo_overclock',
    twistDesc: 'Chains scale +100%/step · Station merges +40%',
    twistTitle: 'Neon Overclock',
    features: [
      { r: 0, c: 2, kind: 'subway' },
      { r: 0, c: 3, kind: 'subway' }
    ]
  },
  nyc: {
    cityId: 'nyc',
    rows: 7,
    cols: 7,
    twist: 'nyc_avenue',
    twistTitle: 'Midtown Grid',
    twistDesc: 'Straight 3+ lines +35% · Park-side merges +25%',
    features: [
      { r: 2, c: 3, kind: 'park' },
      { r: 3, c: 3, kind: 'park' },
      { r: 4, c: 3, kind: 'park' }
    ]
  }
};

export function getCityLayout(cityId: CityId): CityBoardLayout {
  return CITY_LAYOUTS[cityId];
}

const DAILY_CITIES: CityId[] = ['kyoto', 'tokyo', 'hongkong', 'nyc'];
const MONTH_NAMES = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

const PIECE_ORDER: PieceKind[] = ['b1', 'b2', 'b3', 'b4', 'roamer', 'jumper', 'blueprint', 'crane'];

const WEIGHT_ANCHORS: Array<{ turn: number; weights: Record<PieceKind, number> }> = [
  {
    turn: 0,
    weights: { b1: 65.5, b2: 17.5, b3: 4.0, b4: 1.0, roamer: 6.5, jumper: 0.0, blueprint: 2.5, crane: 3.0 }
  },
  {
    turn: 25,
    weights: { b1: 60.5, b2: 17.5, b3: 4.5, b4: 1.5, roamer: 9.5, jumper: 0.0, blueprint: 3.0, crane: 3.5 }
  },
  {
    turn: 120,
    weights: { b1: 53.5, b2: 17.5, b3: 5.5, b4: 2.0, roamer: 12.5, jumper: 2.0, blueprint: 3.0, crane: 4.0 }
  },
  {
    turn: 240,
    weights: { b1: 50.6, b2: 17.5, b3: 6.0, b4: 2.5, roamer: 13.5, jumper: 2.5, blueprint: 3.2, crane: 4.2 }
  }
];

export function getPieceWeightsForTurn(turn: number): Record<PieceKind, number> {
  if (turn <= WEIGHT_ANCHORS[0].turn) {
    return { ...WEIGHT_ANCHORS[0].weights };
  }
  const last = WEIGHT_ANCHORS[WEIGHT_ANCHORS.length - 1];
  if (turn >= last.turn) {
    return { ...last.weights };
  }
  for (let i = 0; i < WEIGHT_ANCHORS.length - 1; i++) {
    const a = WEIGHT_ANCHORS[i];
    const b = WEIGHT_ANCHORS[i + 1];
    if (turn >= a.turn && turn <= b.turn) {
      const t = (turn - a.turn) / (b.turn - a.turn);
      const out = {} as Record<PieceKind, number>;
      for (const k of PIECE_ORDER) {
        out[k] = a.weights[k] + (b.weights[k] - a.weights[k]) * t;
      }
      return out;
    }
  }
  return { ...last.weights };
}

export function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

export function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDailyChallengeConfig(dateKey: string = getTodayDateKey()): {
  dateKey: string;
  cityId: CityId;
  seed: number;
  label: string;
} {
  let hash = 2166136261 >>> 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash ^= dateKey.charCodeAt(i);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  const cityId = DAILY_CITIES[hash % DAILY_CITIES.length];
  const parts = dateKey.split('-');
  const monthIdx = Math.max(0, Math.min(11, (Number(parts[1]) || 1) - 1));
  const dayNum = Number(parts[2]) || 1;
  return {
    dateKey,
    cityId,
    seed: (hash || 1) >>> 0,
    label: `${MONTH_NAMES[monthIdx]} ${dayNum}`
  };
}

const BUILDING_ORDER: BuildingKind[] = ['b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7', 'b8', 'b9'];

export const NEXT_TIER: Partial<Record<TileKind, TileKind>> = {
  b1: 'b2',
  b2: 'b3',
  b3: 'b4',
  b4: 'b5',
  b5: 'b6',
  b6: 'b7',
  b7: 'b8',
  b8: 'b9',
  landmark: 'grand_landmark'
};

export const BLUEPRINT_PRIORITY: TileKind[] = [
  'b8',
  'b7',
  'b6',
  'b5',
  'b4',
  'b3',
  'b2',
  'b1',
  'landmark'
];

export const PLACEMENT_POINTS: Partial<Record<TileKind, number>> = {
  b1: 5,
  b2: 20,
  b3: 100,
  b4: 500
};

export const MERGE_POINTS: Partial<Record<TileKind, number>> = {
  b2: 20,
  b3: 100,
  b4: 500,
  b5: 1500,
  b6: 5000,
  b7: 20000,
  b8: 75000,
  b9: 300000,
  grand_landmark: 15000
};

export const DEMOLISH_PENALTY: Partial<Record<TileKind, number>> = {
  b1: 10,
  b2: 30,
  b3: 100,
  b4: 300,
  b5: 800,
  b6: 2000,
  b7: 5000,
  b8: 15000,
  b9: 50000,
  landmark: 400
};

export const ENDGAME_BONUS: Partial<Record<TileKind, number>> = {
  b4: 250,
  b5: 1000,
  b6: 3500,
  b7: 12000,
  b8: 40000,
  b9: 150000,
  landmark: 1500,
  grand_landmark: 8000
};

export const CIVIC_GRANT_POINTS = 20000;
export const CRANE_SEAL_POINTS = 750;

const ORTHO_DIRS: Coord[] = [
  { r: -1, c: 0 },
  { r: 1, c: 0 },
  { r: 0, c: -1 },
  { r: 0, c: 1 }
];

export function isBuilding(kind: TileKind): kind is BuildingKind {
  return (BUILDING_ORDER as string[]).includes(kind);
}

export function canBlueprintUpgradeDirect(kind: TileKind): boolean {
  if (!isBuilding(kind)) return false;
  const idx = BUILDING_ORDER.indexOf(kind);
  return idx >= 0 && idx <= 6; // b1..b7 -> b2..b8
}

export function mergeRequirement(kind: TileKind): number {
  return kind === 'b8' ? 4 : 3;
}

export function isFeatureAt(layout: CityBoardLayout, r: number, c: number): BoardFeatureKind | null {
  for (const f of layout.features) {
    if (f.r === r && f.c === c) return f.kind;
  }
  return null;
}

export function isPlayableInLayout(layout: CityBoardLayout, r: number, c: number): boolean {
  if (r < 0 || r >= layout.rows || c < 0 || c >= layout.cols) return false;
  return isFeatureAt(layout, r, c) === null;
}

function buildingRank(kind: BuildingKind): number {
  return BUILDING_ORDER.indexOf(kind);
}

function coordKey(r: number, c: number): string {
  return `${r},${c}`;
}

function cloneBoard(board: BoardCell[][]): BoardCell[][] {
  return board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

function createEmptyBoard(rows: number, cols: number): BoardCell[][] {
  return Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => null as BoardCell)
  );
}

function createInitialStats(): RunStats {
  return {
    score: 0,
    turns: 0,
    highestBuilding: 'b1',
    bestChain: 1,
    supersBuilt: 0,
    hazardsSealed: 0,
    grantsClaimed: 0,
    endGameBonus: 0,
    mulligansLeft: MAX_MULLIGANS
  };
}

export class CityPuzzleEngine {
  private cityId: CityId = 'kyoto';
  private layout: CityBoardLayout = CITY_LAYOUTS.kyoto;
  private board: BoardCell[][] = createEmptyBoard(6, 6);
  private currentPiece: PieceKind = 'b1';
  private heldPiece: PieceKind | null = null;
  private craneCarry: CraneCarry | null = null;
  private stats: RunStats = createInitialStats();
  private gameOver = false;
  private nextId = 1;
  private hazardStreak = 0;
  private turnsSinceUtility = 0;
  private rng: () => number;
  private rngState: number | null = null;
  private lastUndoState: SerializedEngineState | null = null;

  constructor(rng: (() => number) | number = Math.random, cityId: CityId = 'kyoto') {
    this.cityId = cityId;
    this.layout = CITY_LAYOUTS[cityId];
    if (typeof rng === 'number') {
      this.rngState = rng >>> 0;
      this.rng = () => this.nextSeededFloat();
    } else {
      this.rng = rng;
    }
    this.reset(true, undefined, cityId);
  }

  private nextSeededFloat(): number {
    this.rngState = (Math.imul(1664525, this.rngState ?? 1) + 1013904223) >>> 0;
    return this.rngState / 0x100000000;
  }

  public getCityId(): CityId {
    return this.cityId;
  }

  public getLayout(): CityBoardLayout {
    return this.layout;
  }

  public isPlayable(r: number, c: number): boolean {
    return isPlayableInLayout(this.layout, r, c);
  }

  public getFeatureAt(r: number, c: number): BoardFeatureKind | null {
    return isFeatureAt(this.layout, r, c);
  }

  public reset(seedBoard = true, seed?: number, cityId?: CityId): void {
    if (cityId) {
      this.cityId = cityId;
      this.layout = CITY_LAYOUTS[cityId];
    }
    if (typeof seed === 'number') {
      this.rngState = seed >>> 0;
      this.rng = () => this.nextSeededFloat();
    }
    this.board = createEmptyBoard(this.layout.rows, this.layout.cols);
    this.heldPiece = null;
    this.craneCarry = null;
    this.stats = createInitialStats();
    this.gameOver = false;
    this.nextId = 1;
    this.hazardStreak = 0;
    this.turnsSinceUtility = 0;
    this.lastUndoState = null;

    if (seedBoard) {
      this.seedStarterBoard();
    }

    this.currentPiece = this.rng() < 0.72 ? 'b1' : 'b2';
    this.recomputeHighestBuilding();
  }

  public useRandomRng(): void {
    const seed = ((Math.floor(Math.random() * 0x100000000) ^ Date.now()) >>> 0) || 1;
    this.rngState = seed;
    this.rng = () => this.nextSeededFloat();
  }

  public serialize(): SerializedEngineState {
    return {
      version: 2,
      cityId: this.cityId,
      board: cloneBoard(this.board),
      currentPiece: this.currentPiece,
      heldPiece: this.heldPiece,
      craneCarry: this.craneCarry
        ? {
            kind: this.craneCarry.kind,
            isSuper: this.craneCarry.isSuper,
            from: { ...this.craneCarry.from }
          }
        : null,
      stats: { ...this.stats },
      nextId: this.nextId,
      hazardStreak: this.hazardStreak,
      turnsSinceUtility: this.turnsSinceUtility,
      gameOver: this.gameOver,
      rngState: this.rngState
    };
  }

  public hydrate(state: SerializedEngineState): void {
    this.cityId = state.cityId;
    this.layout = CITY_LAYOUTS[state.cityId];
    this.board = cloneBoard(state.board);
    this.currentPiece = state.currentPiece;
    this.heldPiece = state.heldPiece;
    this.craneCarry = state.craneCarry
      ? {
          kind: state.craneCarry.kind,
          isSuper: state.craneCarry.isSuper,
          from: { ...state.craneCarry.from }
        }
      : null;
    this.stats = {
      ...createInitialStats(),
      ...state.stats
    };
    this.nextId = state.nextId;
    this.hazardStreak = state.hazardStreak;
    this.turnsSinceUtility = state.turnsSinceUtility;
    this.gameOver = state.gameOver;
    if (typeof state.rngState === 'number') {
      this.rngState = state.rngState >>> 0;
      this.rng = () => this.nextSeededFloat();
    } else {
      this.rngState = null;
      this.rng = Math.random;
    }
    this.lastUndoState = null;
    this.recomputeHighestBuilding();
  }

  public canUndo(): boolean {
    return this.lastUndoState !== null && this.stats.mulligansLeft > 0 && !this.gameOver;
  }

  public undo(): boolean {
    if (!this.canUndo() || !this.lastUndoState) return false;
    const nextMulligans = Math.max(0, this.stats.mulligansLeft - 1);
    const snap = this.lastUndoState;
    this.cityId = snap.cityId;
    this.layout = CITY_LAYOUTS[snap.cityId];
    this.board = cloneBoard(snap.board);
    this.currentPiece = snap.currentPiece;
    this.heldPiece = snap.heldPiece;
    this.craneCarry = snap.craneCarry
      ? {
          kind: snap.craneCarry.kind,
          isSuper: snap.craneCarry.isSuper,
          from: { ...snap.craneCarry.from }
        }
      : null;
    this.stats = { ...snap.stats, mulligansLeft: nextMulligans };
    this.nextId = snap.nextId;
    this.hazardStreak = snap.hazardStreak;
    this.turnsSinceUtility = snap.turnsSinceUtility;
    this.gameOver = snap.gameOver;
    if (typeof snap.rngState === 'number') {
      this.rngState = snap.rngState >>> 0;
      this.rng = () => this.nextSeededFloat();
    }
    this.lastUndoState = null;
    return true;
  }

  public getCorneredHazards(): Coord[] {
    const cornered: Coord[] = [];
    const visited = new Set<string>();
    for (let r = 0; r < this.layout.rows; r++) {
      for (let c = 0; c < this.layout.cols; c++) {
        if (!this.isPlayable(r, c)) continue;
        const key = coordKey(r, c);
        if (visited.has(key)) continue;
        const cell = this.board[r][c];
        if (!cell || cell.kind !== 'roamer') continue;
        const comp = this.findConnectedGroup(r, c, 'roamer');
        for (const p of comp) visited.add(coordKey(p.r, p.c));
        const exits = new Set<string>();
        for (const p of comp) {
          for (const d of ORTHO_DIRS) {
            const nr = p.r + d.r;
            const nc = p.c + d.c;
            if (this.isPlayable(nr, nc) && this.board[nr][nc] === null) {
              exits.add(coordKey(nr, nc));
            }
          }
        }
        if (exits.size === 1) {
          cornered.push(...comp);
        }
      }
    }
    return cornered;
  }

  public getBoard(): BoardCell[][] {
    return cloneBoard(this.board);
  }

  public getCurrentPiece(): PieceKind {
    return this.currentPiece;
  }

  public getHeldPiece(): PieceKind | null {
    return this.heldPiece;
  }

  public getCraneCarry(): CraneCarry | null {
    return this.craneCarry
      ? {
          kind: this.craneCarry.kind,
          isSuper: this.craneCarry.isSuper,
          from: { ...this.craneCarry.from }
        }
      : null;
  }

  public getStats(): RunStats {
    return { ...this.stats };
  }

  public isGameOver(): boolean {
    return this.gameOver;
  }

  public getState(): EngineSnapshot {
    return {
      cityId: this.cityId,
      rows: this.layout.rows,
      cols: this.layout.cols,
      board: this.getBoard(),
      currentPiece: this.currentPiece,
      heldPiece: this.heldPiece,
      craneCarry: this.getCraneCarry(),
      stats: this.getStats(),
      gameOver: this.gameOver
    };
  }

  public setBoardForTest(
    placements: Array<{ r: number; c: number; kind: TileKind; isSuper?: boolean }>,
    currentPiece: PieceKind,
    heldPiece: PieceKind | null = null,
    cityId?: CityId
  ): void {
    if (cityId) {
      this.cityId = cityId;
      this.layout = CITY_LAYOUTS[cityId];
    }
    this.board = createEmptyBoard(this.layout.rows, this.layout.cols);
    this.stats = createInitialStats();
    this.gameOver = false;
    this.hazardStreak = 0;
    this.turnsSinceUtility = 0;
    this.craneCarry = null;
    this.nextId = 1;

    for (const p of placements) {
      if (!this.isPlayable(p.r, p.c)) continue;
      this.board[p.r][p.c] = {
        id: this.nextId++,
        kind: p.kind,
        isSuper: Boolean(p.isSuper)
      };
    }

    this.currentPiece = currentPiece;
    this.heldPiece = heldPiece;
    this.lastUndoState = null;
    this.recomputeHighestBuilding();
    this.gameOver = this.checkGameOverState();
  }

  public useHold(): TurnResult {
    if (this.gameOver) {
      return this.invalidResult('hold', 'Game is over');
    }
    if (this.craneCarry !== null) {
      return this.invalidResult('hold', 'Place carried tile first');
    }

    if (this.heldPiece === null) {
      this.heldPiece = this.currentPiece;
      this.currentPiece = this.dealNextPiece();
      return {
        ok: true,
        action: 'hold',
        merges: [],
        hazardMoves: [],
        trappedHazards: [],
        landmarkMerges: [],
        scoreDelta: 0,
        pointsPenalty: 0,
        craneCarry: null,
        gameOver: false,
        endGameBonus: 0
      };
    }

    const prevHeld = this.heldPiece;
    this.heldPiece = this.currentPiece;
    this.currentPiece = prevHeld;
    return {
      ok: true,
      action: 'swap',
      merges: [],
      hazardMoves: [],
      trappedHazards: [],
      landmarkMerges: [],
      scoreDelta: 0,
      pointsPenalty: 0,
      craneCarry: null,
      gameOver: false,
      endGameBonus: 0
    };
  }

  public claimGrant(r: number, c: number): TurnResult {
    if (!this.isPlayable(r, c)) {
      return this.invalidResult('grant', 'Invalid tile');
    }
    if (this.craneCarry !== null) {
      return this.invalidResult('grant', 'Place carried tile first');
    }
    const cell = this.board[r][c];
    if (!cell || cell.kind !== 'grand_landmark') {
      return this.invalidResult('grant', 'No Grand Landmark here');
    }

    this.lastUndoState = this.serialize();
    const isSuper = cell.isSuper;
    const pts = CIVIC_GRANT_POINTS * (isSuper ? 2 : 1);

    this.board[r][c] = null;
    this.stats.score += pts;
    this.stats.grantsClaimed += 1;
    this.gameOver = this.checkGameOverState();

    return {
      ok: true,
      action: 'grant',
      at: { r, c },
      merges: [],
      hazardMoves: [],
      trappedHazards: [],
      landmarkMerges: [],
      scoreDelta: pts,
      pointsPenalty: 0,
      grantCollected: { isSuper, points: pts },
      craneCarry: null,
      gameOver: this.gameOver,
      endGameBonus: 0
    };
  }

  public previewPlacement(r: number, c: number): PreviewInfo {
    const feature = this.getFeatureAt(r, c);
    if (feature) {
      return {
        valid: false,
        mode: 'invalid',
        inspectedFeature: feature,
        mergeCoords: [],
        chainCount: 0,
        trapsHazards: [],
        label: this.layout.twistTitle,
        sublabel: this.layout.twistDesc
      };
    }

    if (!this.isPlayable(r, c) || this.gameOver) {
      return {
        valid: false,
        mode: 'invalid',
        mergeCoords: [],
        chainCount: 0,
        trapsHazards: [],
        label: this.gameOver ? 'Game Over' : 'Invalid Tile'
      };
    }

    const existing = this.board[r][c];

    // Carrying a tile with the Crane
    if (this.craneCarry !== null) {
      if (r === this.craneCarry.from.r && c === this.craneCarry.from.c) {
        return {
          valid: true,
          mode: 'crane_cancel',
          resultingKind: this.craneCarry.kind,
          isSuper: this.craneCarry.isSuper,
          mergeCoords: [{ r, c }],
          chainCount: 0,
          trapsHazards: [],
          label: 'Return & Keep Crane',
          sublabel: 'Cancels move · Free action'
        };
      }
      if (existing !== null) {
        return {
          valid: false,
          mode: 'invalid',
          inspectedKind: existing.kind,
          inspectedSuper: existing.isSuper,
          mergeCoords: [],
          chainCount: 0,
          trapsHazards: [],
          label: 'Drop on an empty tile'
        };
      }
      const sim = this.cloneForPreview();
      sim.board[r][c] = { id: sim.nextId++, kind: sim.craneCarry!.kind, isSuper: sim.craneCarry!.isSuper };
      const merges = sim.runMergeCascade(r, c, 0);
      const trapped = sim.findTrappedHazardsPreview();
      if (merges.length === 0) {
        return {
          valid: true,
          mode: 'crane_drop',
          resultingKind: sim.craneCarry!.kind,
          isSuper: sim.craneCarry!.isSuper,
          mergeCoords: [{ r, c }],
          chainCount: 0,
          trapsHazards: trapped.map((t) => t.at),
          label: trapped.length > 0 ? `Move & Seal ×${trapped.length}!` : 'Drop Here to Relocate',
          sublabel: 'Moves tile & finishes turn'
        };
      }
      const last = merges[merges.length - 1];
      return {
        valid: true,
        mode: 'crane_drop',
        resultingKind: last.resultKind,
        isSuper: last.isSuper,
        mergeCoords: this.collectMergeHighlightCoords(merges),
        chainCount: merges.length,
        trapsHazards: trapped.map((t) => t.at),
        label: last.isSuper ? 'Move → SUPER Merge!' : merges.length > 1 ? `Move → Chain ×${merges.length}!` : 'Move & Merge!',
        sublabel: last.bonusTag,
        bonusTag: last.bonusTag
      };
    }

    // Grand Landmark Civic Grant (direct claim)
    if (existing && existing.kind === 'grand_landmark') {
      const pts = CIVIC_GRANT_POINTS * (existing.isSuper ? 2 : 1);
      return {
        valid: true,
        mode: 'grant',
        resultingKind: existing.kind,
        isSuper: existing.isSuper,
        mergeCoords: [{ r, c }],
        chainCount: 0,
        trapsHazards: [],
        label: `Claim Grant +${pts.toLocaleString()}`,
        sublabel: 'Frees tile · Keeps active piece'
      };
    }

    const sim = this.cloneForPreview();

    // Crane preview
    if (sim.currentPiece === 'crane') {
      if (!existing) {
        return {
          valid: false,
          mode: 'invalid',
          mergeCoords: [],
          chainCount: 0,
          trapsHazards: [],
          label: 'Pick a tile to lift or seal'
        };
      }
      if (existing.kind === 'roamer' || existing.kind === 'jumper') {
        const res = sim.executeCraneSealWithoutMoves(r, c);
        const trapped = sim.findTrappedHazardsPreview();
        const mergeCoords = this.collectMergeHighlightCoords(res.merges);
        const finalStep = res.merges[res.merges.length - 1];
        return {
          valid: true,
          mode: 'crane_seal',
          resultingKind: finalStep ? finalStep.resultKind : 'landmark',
          isSuper: finalStep ? finalStep.isSuper : false,
          mergeCoords: mergeCoords.length > 0 ? mergeCoords : [{ r, c }],
          chainCount: res.merges.length,
          trapsHazards: trapped.map((t) => t.at),
          label: finalStep ? `Seal → Chain ×${res.merges.length}!` : 'Seal → Landmark',
          sublabel: `+${CRANE_SEAL_POINTS} pts · Boosts neighbors`
        };
      }
      const emptyCount = this.listEmptyPlayable().length;
      if (emptyCount > 0) {
        return {
          valid: true,
          mode: 'crane_pick',
          resultingKind: existing.kind,
          isSuper: existing.isSuper,
          mergeCoords: [{ r, c }],
          chainCount: 0,
          trapsHazards: [],
          label: 'Lift & Relocate',
          sublabel: 'Drop on any empty tile'
        };
      }
      const penalty = DEMOLISH_PENALTY[existing.kind] ?? 0;
      return {
        valid: true,
        mode: 'crane_demolish',
        mergeCoords: [{ r, c }],
        chainCount: 0,
        trapsHazards: [],
        label: 'Board Full → Demolish',
        sublabel: penalty > 0 ? `-${penalty.toLocaleString()} pts · Frees tile` : 'Frees tile'
      };
    }

    // Blueprint preview: wildcard match on empty OR direct +1 tier upgrade on b1..b7
    if (sim.currentPiece === 'blueprint') {
      if (existing !== null) {
        if (!canBlueprintUpgradeDirect(existing.kind)) {
          return {
            valid: false,
            mode: 'invalid',
            inspectedKind: existing.kind,
            inspectedSuper: existing.isSuper,
            mergeCoords: [],
            chainCount: 0,
            trapsHazards: [],
            label: 'Cannot direct-upgrade this tile'
          };
        }
        const nextKind = NEXT_TIER[existing.kind]!;
        sim.board[r][c] = { id: existing.id, kind: nextKind, isSuper: existing.isSuper };
        const step = sim.scoreDirectUpgrade(r, c, existing.kind, nextKind, existing.isSuper);
        const cascades = sim.runMergeCascade(r, c, 1);
        const allMerges = [step, ...cascades];
        const last = allMerges[allMerges.length - 1];
        const trapped = sim.findTrappedHazardsPreview();
        return {
          valid: true,
          mode: 'blueprint',
          resultingKind: last.resultKind,
          isSuper: last.isSuper,
          mergeCoords: this.collectMergeHighlightCoords(allMerges),
          chainCount: allMerges.length,
          trapsHazards: trapped.map((t) => t.at),
          label: cascades.length > 0 ? `Upgrade → Chain ×${allMerges.length}!` : 'Upgrade +1 Tier!',
          sublabel: last.bonusTag ?? 'Instant Blueprint upgrade',
          bonusTag: last.bonusTag
        };
      }

      const targetKind = sim.resolveBlueprintKind(r, c);
      if (!targetKind) {
        return {
          valid: false,
          mode: 'invalid',
          mergeCoords: [],
          chainCount: 0,
          trapsHazards: [],
          label: 'No adjacent match',
          sublabel: 'Drop on a building to upgrade +1 tier'
        };
      }
      sim.board[r][c] = { id: sim.nextId++, kind: targetKind, isSuper: false };
      const merges = sim.runMergeCascade(r, c, 0);
      const trapped = sim.findTrappedHazardsPreview();
      const last = merges[merges.length - 1];
      return {
        valid: true,
        mode: 'blueprint',
        resultingKind: last.resultKind,
        isSuper: last.isSuper,
        mergeCoords: this.collectMergeHighlightCoords(merges),
        chainCount: merges.length,
        trapsHazards: trapped.map((t) => t.at),
        label: last.isSuper ? 'Wildcard → SUPER!' : 'Wildcard Match!',
        sublabel: last.bonusTag ?? (merges.length > 1 ? `Chain ×${merges.length}!` : undefined),
        bonusTag: last.bonusTag
      };
    }

    if (existing !== null) {
      return {
        valid: false,
        mode: 'invalid',
        inspectedKind: existing.kind,
        inspectedSuper: existing.isSuper,
        mergeCoords: [],
        chainCount: 0,
        trapsHazards: [],
        label: 'Tile Occupied'
      };
    }

    // Hazards
    if (sim.currentPiece === 'roamer' || sim.currentPiece === 'jumper') {
      sim.board[r][c] = { id: sim.nextId++, kind: sim.currentPiece, isSuper: false };
      const trapped = sim.findTrappedHazardsPreview();
      return {
        valid: true,
        mode: 'place',
        resultingKind: sim.currentPiece,
        mergeCoords: [{ r, c }],
        chainCount: 0,
        trapsHazards: trapped.map((t) => t.at),
        label: trapped.length > 0 ? `Instant Seal ×${trapped.length}!` : 'Place Hazard',
        sublabel: trapped.length > 0 ? 'Converts directly to Landmark' : 'Surround to seal'
      };
    }

    // Normal building piece b1..b4
    sim.board[r][c] = { id: sim.nextId++, kind: sim.currentPiece, isSuper: false };
    const merges = sim.runMergeCascade(r, c, 0);
    const trapped = sim.findTrappedHazardsPreview();
    if (merges.length === 0) {
      return {
        valid: true,
        mode: 'place',
        resultingKind: sim.currentPiece,
        mergeCoords: [{ r, c }],
        chainCount: 0,
        trapsHazards: trapped.map((t) => t.at),
        label: trapped.length > 0 ? `Seals ${trapped.length}!` : 'Place Tile',
        sublabel: trapped.length > 0 ? 'Creates Landmark (+25% neighbor aura)' : `+${PLACEMENT_POINTS[sim.currentPiece] ?? 0} pts`
      };
    }

    const last = merges[merges.length - 1];
    return {
      valid: true,
      mode: 'place',
      resultingKind: last.resultKind,
      isSuper: last.isSuper,
      mergeCoords: this.collectMergeHighlightCoords(merges),
      chainCount: merges.length,
      trapsHazards: trapped.map((t) => t.at),
      label: last.isSuper ? 'SUPER Merge!' : merges.length > 1 ? `Chain ×${merges.length}!` : 'Merge!',
      sublabel: trapped.length > 0 ? `Also seals ${trapped.length}!` : last.bonusTag,
      bonusTag: last.bonusTag
    };
  }

  public interact(r: number, c: number): TurnResult {
    if (this.gameOver) {
      return this.invalidResult('place', 'Game is over');
    }
    if (!this.isPlayable(r, c)) {
      return this.invalidResult('place', 'Blocked by city feature');
    }

    const existing = this.board[r][c];

    // Crane carry drop / cancel phase (does not require clicking grant)
    if (this.craneCarry !== null) {
      if (r === this.craneCarry.from.r && c === this.craneCarry.from.c) {
        this.board[r][c] = { id: this.nextId++, kind: this.craneCarry.kind, isSuper: this.craneCarry.isSuper };
        this.craneCarry = null;
        this.currentPiece = 'crane';
        this.lastUndoState = null;
        return {
          ok: true,
          action: 'crane_cancel',
          at: { r, c },
          merges: [],
          hazardMoves: [],
          trappedHazards: [],
          landmarkMerges: [],
          scoreDelta: 0,
          pointsPenalty: 0,
          craneCarry: null,
          gameOver: false,
          endGameBonus: 0
        };
      }

      if (existing !== null) {
        return this.invalidResult('crane_drop', 'Select an empty tile');
      }

      const undoCandidate = this.serialize();
      const startScore = this.stats.score;
      const carry = this.craneCarry;
      this.board[r][c] = { id: this.nextId++, kind: carry.kind, isSuper: carry.isSuper };
      this.craneCarry = null;
      const merges = this.runMergeCascade(r, c, 0);
      this.turnsSinceUtility = 0;
      this.hazardStreak = 0;
      this.lastUndoState = undoCandidate;
      this.stats.turns += 1;

      const hazardMoves = this.moveHazards(null);
      const { trappedHazards, landmarkMerges } = this.resolveTrappedHazards();
      this.recomputeHighestBuilding();
      this.currentPiece = this.dealNextPiece();
      this.gameOver = this.checkGameOverState();
      let endGameBonus = 0;
      if (this.gameOver) {
        endGameBonus = this.computeEndGameBonus();
        this.stats.endGameBonus = endGameBonus;
        this.stats.score += endGameBonus;
      }

      return {
        ok: true,
        action: 'crane_drop',
        at: { r, c },
        placedKind: carry.kind,
        merges,
        hazardMoves,
        trappedHazards,
        landmarkMerges,
        scoreDelta: this.stats.score - startScore,
        pointsPenalty: 0,
        craneCarry: null,
        gameOver: this.gameOver,
        endGameBonus
      };
    }

    // Grand Landmark Civic Grant claim
    if (existing && existing.kind === 'grand_landmark') {
      return this.claimGrant(r, c);
    }

    const undoCandidate = this.serialize();
    const startScore = this.stats.score;
    let action: TurnResult['action'] = 'place';
    let placedKind: TileKind | undefined;
    let merges: MergeStep[] = [];
    let pointsPenalty = 0;
    let justPlacedHazardId: number | null = null;

    if (this.currentPiece === 'crane') {
      if (!existing) {
        return this.invalidResult('crane_pick', 'Select an occupied tile');
      }
      if (existing.kind === 'roamer' || existing.kind === 'jumper') {
        action = 'crane_seal';
        const res = this.executeCraneSealWithoutMoves(r, c);
        merges = res.merges;
        placedKind = 'landmark';
        this.turnsSinceUtility = 0;
        this.hazardStreak = 0;
      } else {
        const emptyCount = this.listEmptyPlayable().length;
        if (emptyCount > 0) {
          this.lastUndoState = undoCandidate;
          this.craneCarry = {
            kind: existing.kind,
            isSuper: existing.isSuper,
            from: { r, c }
          };
          this.board[r][c] = null;
          return {
            ok: true,
            action: 'crane_pick',
            at: { r, c },
            placedKind: existing.kind,
            merges: [],
            hazardMoves: [],
            trappedHazards: [],
            landmarkMerges: [],
            scoreDelta: 0,
            pointsPenalty: 0,
            craneCarry: this.getCraneCarry(),
            gameOver: false,
            endGameBonus: 0
          };
        }
        action = 'crane_demolish';
        const penalty = DEMOLISH_PENALTY[existing.kind] ?? 0;
        this.board[r][c] = null;
        const before = this.stats.score;
        this.stats.score = Math.max(0, this.stats.score - penalty);
        pointsPenalty = before - this.stats.score;
        this.turnsSinceUtility = 0;
        this.hazardStreak = 0;
      }
    } else if (this.currentPiece === 'blueprint') {
      action = 'blueprint';
      if (existing !== null) {
        if (!canBlueprintUpgradeDirect(existing.kind)) {
          return this.invalidResult('blueprint', 'Cannot direct-upgrade this tile');
        }
        const nextKind = NEXT_TIER[existing.kind]!;
        this.board[r][c] = { id: this.nextId++, kind: nextKind, isSuper: existing.isSuper };
        placedKind = nextKind;
        const step = this.scoreDirectUpgrade(r, c, existing.kind, nextKind, existing.isSuper);
        const cascades = this.runMergeCascade(r, c, 1);
        merges = [step, ...cascades];
      } else {
        const targetKind = this.resolveBlueprintKind(r, c);
        if (!targetKind) {
          return this.invalidResult('blueprint', 'No adjacent match to complete');
        }
        this.board[r][c] = { id: this.nextId++, kind: targetKind, isSuper: false };
        placedKind = targetKind;
        merges = this.runMergeCascade(r, c, 0);
      }
      this.turnsSinceUtility = 0;
      this.hazardStreak = 0;
    } else if (this.currentPiece === 'roamer' || this.currentPiece === 'jumper') {
      if (existing !== null) {
        return this.invalidResult('place', 'Tile is occupied');
      }
      const id = this.nextId++;
      this.board[r][c] = { id, kind: this.currentPiece, isSuper: false };
      placedKind = this.currentPiece;
      justPlacedHazardId = id;
      this.turnsSinceUtility += 1;
      this.hazardStreak += 1;
    } else {
      if (existing !== null) {
        return this.invalidResult('place', 'Tile is occupied');
      }
      const id = this.nextId++;
      this.board[r][c] = { id, kind: this.currentPiece, isSuper: false };
      placedKind = this.currentPiece;
      this.stats.score += PLACEMENT_POINTS[this.currentPiece] ?? 0;
      merges = this.runMergeCascade(r, c, 0);
      this.turnsSinceUtility += 1;
      this.hazardStreak = 0;
    }

    this.lastUndoState = undoCandidate;
    this.stats.turns += 1;

    // End-of-turn Hazard Phase
    const hazardMoves = this.moveHazards(justPlacedHazardId);
    const { trappedHazards, landmarkMerges } = this.resolveTrappedHazards();

    this.recomputeHighestBuilding();
    this.currentPiece = this.dealNextPiece();

    this.gameOver = this.checkGameOverState();
    let endGameBonus = 0;
    if (this.gameOver) {
      endGameBonus = this.computeEndGameBonus();
      this.stats.endGameBonus = endGameBonus;
      this.stats.score += endGameBonus;
    }

    return {
      ok: true,
      action,
      at: { r, c },
      placedKind,
      merges,
      hazardMoves,
      trappedHazards,
      landmarkMerges,
      scoreDelta: this.stats.score - startScore,
      pointsPenalty,
      craneCarry: null,
      gameOver: this.gameOver,
      endGameBonus
    };
  }

  private invalidResult(action: TurnResult['action'], reason: string): TurnResult {
    return {
      ok: false,
      reason,
      action,
      merges: [],
      hazardMoves: [],
      trappedHazards: [],
      landmarkMerges: [],
      scoreDelta: 0,
      pointsPenalty: 0,
      craneCarry: this.getCraneCarry(),
      gameOver: this.gameOver,
      endGameBonus: 0
    };
  }

  private executeCraneSealWithoutMoves(r: number, c: number): { merges: MergeStep[] } {
    this.board[r][c] = { id: this.nextId++, kind: 'landmark', isSuper: false };
    this.stats.score += CRANE_SEAL_POINTS;
    this.stats.hazardsSealed += 1;
    const merges = this.runMergeCascade(r, c, 0);
    return { merges };
  }

  private findConnectedGroup(startR: number, startC: number, kind: TileKind): Coord[] {
    const visited = new Set<string>();
    const queue: Coord[] = [{ r: startR, c: startC }];
    const group: Coord[] = [];
    visited.add(coordKey(startR, startC));

    while (queue.length > 0) {
      const cur = queue.shift()!;
      group.push(cur);
      for (const d of ORTHO_DIRS) {
        const nr = cur.r + d.r;
        const nc = cur.c + d.c;
        if (!this.isPlayable(nr, nc)) continue;
        const key = coordKey(nr, nc);
        if (visited.has(key)) continue;
        const cell = this.board[nr][nc];
        if (cell && cell.kind === kind) {
          visited.add(key);
          queue.push({ r: nr, c: nc });
        }
      }
    }

    return group;
  }

  private effectiveMergeRequirement(kind: TileKind, group: Coord[]): number {
    if (kind === 'b8' && this.layout.twist === 'hk_density') {
      const hasSuper = group.some((p) => this.board[p.r][p.c]?.isSuper);
      if (hasSuper) return 3;
    }
    return mergeRequirement(kind);
  }

  private resolveBlueprintKind(r: number, c: number): TileKind | null {
    const adjKinds = new Set<TileKind>();
    for (const d of ORTHO_DIRS) {
      const nr = r + d.r;
      const nc = c + d.c;
      if (!this.isPlayable(nr, nc)) continue;
      const cell = this.board[nr][nc];
      if (cell && NEXT_TIER[cell.kind] !== undefined) {
        adjKinds.add(cell.kind);
      }
    }

    for (const candidate of BLUEPRINT_PRIORITY) {
      if (!adjKinds.has(candidate)) continue;
      const prev = this.board[r][c];
      this.board[r][c] = { id: -1, kind: candidate, isSuper: false };
      const group = this.findConnectedGroup(r, c, candidate);
      const req = this.effectiveMergeRequirement(candidate, group);
      this.board[r][c] = prev;
      if (group.length >= req) {
        return candidate;
      }
    }

    return null;
  }

  private computeCityAndAuraBonus(
    r: number,
    c: number,
    group: Coord[],
    resultKind: TileKind
  ): { mult: number; tags: string[] } {
    let mult = 1.0;
    const tags: string[] = [];

    // City-specific twist bonuses
    if (this.layout.twist === 'zen_pond') {
      const nearPond = ORTHO_DIRS.some((d) => this.getFeatureAt(r + d.r, c + d.c) === 'water');
      if (nearPond) {
        mult *= 1.35;
        tags.push('ZEN +35%');
      }
    } else if (this.layout.twist === 'tokyo_overclock') {
      const nearStation = ORTHO_DIRS.some((d) => this.getFeatureAt(r + d.r, c + d.c) === 'subway');
      if (nearStation) {
        mult *= 1.4;
        tags.push('STATION +40%');
      }
    } else if (this.layout.twist === 'nyc_avenue') {
      if (group.length >= 3) {
        const sameRow = group.every((p) => p.r === group[0].r);
        const sameCol = group.every((p) => p.c === group[0].c);
        if (sameRow || sameCol) {
          mult *= 1.35;
          tags.push('GRID +35%');
        }
      }
      const nearPark = ORTHO_DIRS.some((d) => this.getFeatureAt(r + d.r, c + d.c) === 'park');
      if (nearPark) {
        mult *= 1.25;
        tags.push('PARK +25%');
      }
    }

    // Landmark adjacency aura (applies to non-landmark merges so landmarks don't self-boost when merging)
    if (resultKind !== 'grand_landmark') {
      let auraAdd = 0;
      for (const d of ORTHO_DIRS) {
        const nr = r + d.r;
        const nc = c + d.c;
        if (!this.isPlayable(nr, nc)) continue;
        const adj = this.board[nr][nc];
        if (!adj) continue;
        if (adj.kind === 'landmark') auraAdd += 0.25;
        else if (adj.kind === 'grand_landmark') auraAdd += 0.5;
      }
      if (auraAdd > 0) {
        const capped = Math.min(1.0, auraAdd);
        mult *= 1 + capped;
        tags.push(`LANDMARK +${Math.round(capped * 100)}%`);
      }
    }

    return { mult, tags };
  }

  private scoreDirectUpgrade(
    r: number,
    c: number,
    sourceKind: TileKind,
    resultKind: TileKind,
    isSuper: boolean
  ): MergeStep {
    const basePts = MERGE_POINTS[resultKind] ?? 0;
    const superMult = isSuper ? (this.layout.twist === 'hk_density' ? 2.5 : 2.0) : 1.0;
    const { mult, tags } = this.computeCityAndAuraBonus(r, c, [{ r, c }], resultKind);
    const pts = Math.round(basePts * superMult * mult);
    this.stats.score += pts;
    const bonusTag = tags.length > 0 ? tags.join(' · ') : undefined;
    return {
      fromCoords: [],
      to: { r, c },
      sourceKind,
      resultKind,
      isSuper,
      points: pts,
      chainDepth: 1,
      bonusTag
    };
  }

  private runMergeCascade(r: number, c: number, baseDepth: number): MergeStep[] {
    const steps: MergeStep[] = [];
    let depth = baseDepth;

    while (true) {
      const current = this.board[r][c];
      if (!current) break;
      const nextKind = NEXT_TIER[current.kind];
      if (!nextKind) break;

      const group = this.findConnectedGroup(r, c, current.kind);
      const req = this.effectiveMergeRequirement(current.kind, group);
      if (group.length < req) break;

      depth += 1;
      const isSuper = group.length >= req + 1;
      const fromCoords = group.filter((p) => p.r !== r || p.c !== c);

      for (const p of group) {
        this.board[p.r][p.c] = null;
      }

      this.board[r][c] = {
        id: this.nextId++,
        kind: nextKind,
        isSuper
      };

      const basePts = MERGE_POINTS[nextKind] ?? 0;
      const superMult = isSuper ? (this.layout.twist === 'hk_density' ? 2.5 : 2.0) : 1.0;
      const chainStep = this.layout.twist === 'tokyo_overclock' ? 1.0 : 0.5;
      const chainMult = 1 + (depth - 1) * chainStep;
      const { mult: twistMult, tags } = this.computeCityAndAuraBonus(r, c, group, nextKind);
      const pts = Math.round(basePts * superMult * chainMult * twistMult);
      this.stats.score += pts;

      if (depth > this.stats.bestChain) {
        this.stats.bestChain = depth;
      }
      if (isSuper) {
        this.stats.supersBuilt += 1;
      }

      steps.push({
        fromCoords,
        to: { r, c },
        sourceKind: current.kind,
        resultKind: nextKind,
        isSuper,
        points: pts,
        chainDepth: depth,
        bonusTag: tags.length > 0 ? tags.join(' · ') : undefined
      });
    }

    return steps;
  }

  private listEmptyPlayable(): Coord[] {
    const out: Coord[] = [];
    for (let r = 0; r < this.layout.rows; r++) {
      for (let c = 0; c < this.layout.cols; c++) {
        if (!this.isPlayable(r, c)) continue;
        if (this.board[r][c] === null) {
          out.push({ r, c });
        }
      }
    }
    return out;
  }

  private moveHazards(justPlacedHazardId: number | null): HazardMove[] {
    const moves: HazardMove[] = [];
    const roamers: Array<{ id: number; r: number; c: number }> = [];
    const jumpers: Array<{ id: number; r: number; c: number }> = [];

    for (let r = 0; r < this.layout.rows; r++) {
      for (let c = 0; c < this.layout.cols; c++) {
        if (!this.isPlayable(r, c)) continue;
        const cell = this.board[r][c];
        if (!cell || cell.id === justPlacedHazardId) continue;
        if (cell.kind === 'roamer') {
          roamers.push({ id: cell.id, r, c });
        } else if (cell.kind === 'jumper') {
          jumpers.push({ id: cell.id, r, c });
        }
      }
    }

    for (let i = roamers.length - 1; i > 0; i--) {
      const j = Math.floor(this.rng() * (i + 1));
      const tmp = roamers[i];
      roamers[i] = roamers[j];
      roamers[j] = tmp;
    }

    for (const h of roamers) {
      const cur = this.board[h.r][h.c];
      if (!cur || cur.id !== h.id || cur.kind !== 'roamer') continue;
      const options: Coord[] = [];
      for (const d of ORTHO_DIRS) {
        const nr = h.r + d.r;
        const nc = h.c + d.c;
        if (this.isPlayable(nr, nc) && this.board[nr][nc] === null) {
          options.push({ r: nr, c: nc });
        }
      }
      if (options.length === 0) continue;
      const dest = options[Math.floor(this.rng() * options.length)];
      this.board[dest.r][dest.c] = cur;
      this.board[h.r][h.c] = null;
      moves.push({
        id: h.id,
        kind: 'roamer',
        from: { r: h.r, c: h.c },
        to: dest
      });
    }

    for (const j of jumpers) {
      const cur = this.board[j.r][j.c];
      if (!cur || cur.id !== j.id || cur.kind !== 'jumper') continue;
      const empties = this.listEmptyPlayable();
      if (empties.length === 0) continue;
      const dest = empties[Math.floor(this.rng() * empties.length)];
      this.board[dest.r][dest.c] = cur;
      this.board[j.r][j.c] = null;
      moves.push({
        id: j.id,
        kind: 'jumper',
        from: { r: j.r, c: j.c },
        to: dest
      });
    }

    return moves;
  }

  private findTrappedHazardsPreview(): TrappedHazard[] {
    const trapped: TrappedHazard[] = [];
    const visited = new Set<string>();

    for (let r = 0; r < this.layout.rows; r++) {
      for (let c = 0; c < this.layout.cols; c++) {
        if (!this.isPlayable(r, c)) continue;
        const key = coordKey(r, c);
        if (visited.has(key)) continue;
        const cell = this.board[r][c];
        if (!cell || cell.kind !== 'roamer') continue;

        const comp = this.findConnectedGroup(r, c, 'roamer');
        for (const p of comp) visited.add(coordKey(p.r, p.c));

        const hasExit = comp.some((p) =>
          ORTHO_DIRS.some((d) => this.isPlayable(p.r + d.r, p.c + d.c) && this.board[p.r + d.r][p.c + d.c] === null)
        );
        if (!hasExit) {
          for (const p of comp) {
            const b = this.board[p.r][p.c];
            if (b) trapped.push({ id: b.id, kind: 'roamer', at: p });
          }
        }
      }
    }

    if (this.listEmptyPlayable().length === 0) {
      for (let r = 0; r < this.layout.rows; r++) {
        for (let c = 0; c < this.layout.cols; c++) {
          if (!this.isPlayable(r, c)) continue;
          const cell = this.board[r][c];
          if (cell && cell.kind === 'jumper') {
            trapped.push({ id: cell.id, kind: 'jumper', at: { r, c } });
          }
        }
      }
    }

    return trapped;
  }

  private resolveTrappedHazards(): { trappedHazards: TrappedHazard[]; landmarkMerges: MergeStep[] } {
    const trappedHazards: TrappedHazard[] = [];
    const landmarkMerges: MergeStep[] = [];
    const newLandmarkCoords: Coord[] = [];
    const visited = new Set<string>();

    for (let r = 0; r < this.layout.rows; r++) {
      for (let c = 0; c < this.layout.cols; c++) {
        if (!this.isPlayable(r, c)) continue;
        const key = coordKey(r, c);
        if (visited.has(key)) continue;
        const cell = this.board[r][c];
        if (!cell || cell.kind !== 'roamer') continue;

        const comp = this.findConnectedGroup(r, c, 'roamer');
        for (const p of comp) visited.add(coordKey(p.r, p.c));

        const hasExit = comp.some((p) =>
          ORTHO_DIRS.some((d) => this.isPlayable(p.r + d.r, p.c + d.c) && this.board[p.r + d.r][p.c + d.c] === null)
        );
        if (!hasExit) {
          const count = comp.length;
          this.stats.score += 500 * count * count;
          this.stats.hazardsSealed += count;
          for (const p of comp) {
            const b = this.board[p.r][p.c];
            if (b) {
              trappedHazards.push({ id: b.id, kind: 'roamer', at: p });
              this.board[p.r][p.c] = { id: this.nextId++, kind: 'landmark', isSuper: false };
              newLandmarkCoords.push(p);
            }
          }
        }
      }
    }

    if (this.listEmptyPlayable().length === 0) {
      const jumpers: Coord[] = [];
      for (let r = 0; r < this.layout.rows; r++) {
        for (let c = 0; c < this.layout.cols; c++) {
          if (!this.isPlayable(r, c)) continue;
          const cell = this.board[r][c];
          if (cell && cell.kind === 'jumper') {
            jumpers.push({ r, c });
          }
        }
      }
      if (jumpers.length > 0) {
        const count = jumpers.length;
        this.stats.score += 1000 * count * count;
        this.stats.hazardsSealed += count;
        for (const p of jumpers) {
          const j = this.board[p.r][p.c];
          if (j) {
            trappedHazards.push({ id: j.id, kind: 'jumper', at: p });
            this.board[p.r][p.c] = { id: this.nextId++, kind: 'landmark', isSuper: false };
            newLandmarkCoords.push(p);
          }
        }
      }
    }

    for (const p of newLandmarkCoords) {
      const cell = this.board[p.r][p.c];
      if (!cell || cell.kind !== 'landmark') continue;
      const steps = this.runMergeCascade(p.r, p.c, 0);
      landmarkMerges.push(...steps);
    }

    return { trappedHazards, landmarkMerges };
  }

  private countActiveKind(kind: TileKind): number {
    let count = 0;
    for (let r = 0; r < this.layout.rows; r++) {
      for (let c = 0; c < this.layout.cols; c++) {
        if (!this.isPlayable(r, c)) continue;
        if (this.board[r][c]?.kind === kind) {
          count += 1;
        }
      }
    }
    return count;
  }

  private dealNextPiece(): PieceKind {
    const activeJumpers = this.countActiveKind('jumper');

    if (this.turnsSinceUtility >= UTILITY_DROUGHT_TURNS) {
      this.turnsSinceUtility = 0;
      this.hazardStreak = 0;
      if (activeJumpers > 0) {
        return this.rng() < 0.7 ? 'crane' : 'blueprint';
      }
      return this.rng() < 0.5 ? 'blueprint' : 'crane';
    }

    const base = getPieceWeightsForTurn(this.stats.turns);
    let roamerWeight = base.roamer;
    let jumperWeight = base.jumper;
    if (this.hazardStreak >= MAX_HAZARD_STREAK) {
      roamerWeight = 0;
      jumperWeight = 0;
    } else if (activeJumpers >= MAX_ACTIVE_JUMPERS) {
      roamerWeight = base.roamer + base.jumper;
      jumperWeight = 0;
    }

    const weights: Array<[PieceKind, number]> = [
      ['b1', base.b1],
      ['b2', base.b2],
      ['b3', base.b3],
      ['b4', base.b4],
      ['roamer', roamerWeight],
      ['jumper', jumperWeight],
      ['blueprint', base.blueprint],
      ['crane', base.crane]
    ];

    const total = weights.reduce((acc, [, w]) => acc + w, 0);
    let roll = this.rng() * total;
    for (const [piece, w] of weights) {
      if (w <= 0) continue;
      if (roll < w) return piece;
      roll -= w;
    }
    return 'b1';
  }

  private seedStarterBoard(): void {
    const coords: Coord[] = [];
    for (let r = 0; r < this.layout.rows; r++) {
      for (let c = 0; c < this.layout.cols; c++) {
        if (this.isPlayable(r, c)) coords.push({ r, c });
      }
    }

    for (let i = coords.length - 1; i > 0; i--) {
      const j = Math.floor(this.rng() * (i + 1));
      const tmp = coords[i];
      coords[i] = coords[j];
      coords[j] = tmp;
    }

    const targetCount = Math.round(coords.length * 0.17);
    let placed = 0;
    for (const p of coords) {
      if (placed >= targetCount) break;
      const roll = this.rng();
      let kind: TileKind = 'b1';
      if (roll < 0.62) {
        kind = 'b1';
      } else if (roll < 0.88) {
        kind = 'b2';
      } else {
        kind = 'b3';
      }

      this.board[p.r][p.c] = { id: this.nextId++, kind, isSuper: false };
      if (this.findConnectedGroup(p.r, p.c, kind).length >= mergeRequirement(kind)) {
        this.board[p.r][p.c] = null;
        continue;
      }
      placed += 1;
    }
  }

  private checkGameOverState(): boolean {
    if (this.craneCarry !== null) return false;
    if (this.listEmptyPlayable().length > 0) return false;
    if (this.currentPiece === 'crane' || this.heldPiece === 'crane') return false;

    const hasBlueprint = this.currentPiece === 'blueprint' || this.heldPiece === 'blueprint';
    for (let r = 0; r < this.layout.rows; r++) {
      for (let c = 0; c < this.layout.cols; c++) {
        if (!this.isPlayable(r, c)) continue;
        const cell = this.board[r][c];
        if (!cell) continue;
        if (cell.kind === 'grand_landmark') return false;
        if (hasBlueprint && canBlueprintUpgradeDirect(cell.kind)) return false;
      }
    }
    return true;
  }

  private computeEndGameBonus(): number {
    let total = 0;
    for (let r = 0; r < this.layout.rows; r++) {
      for (let c = 0; c < this.layout.cols; c++) {
        if (!this.isPlayable(r, c)) continue;
        const cell = this.board[r][c];
        if (!cell) continue;
        const base = ENDGAME_BONUS[cell.kind] ?? 0;
        total += base * (cell.isSuper ? 2 : 1);
      }
    }
    return total;
  }

  private recomputeHighestBuilding(): void {
    let best: BuildingKind = this.stats.highestBuilding;
    for (let r = 0; r < this.layout.rows; r++) {
      for (let c = 0; c < this.layout.cols; c++) {
        if (!this.isPlayable(r, c)) continue;
        const cell = this.board[r][c];
        if (cell && isBuilding(cell.kind) && buildingRank(cell.kind) > buildingRank(best)) {
          best = cell.kind;
        }
      }
    }
    this.stats.highestBuilding = best;
  }

  private collectMergeHighlightCoords(merges: MergeStep[]): Coord[] {
    const seen = new Set<string>();
    const out: Coord[] = [];
    for (const m of merges) {
      for (const p of [...m.fromCoords, m.to]) {
        const key = coordKey(p.r, p.c);
        if (!seen.has(key)) {
          seen.add(key);
          out.push(p);
        }
      }
    }
    return out;
  }

  private cloneForPreview(): CityPuzzleEngine {
    const clone = new CityPuzzleEngine(() => 0, this.cityId);
    clone.board = cloneBoard(this.board);
    clone.currentPiece = this.currentPiece;
    clone.heldPiece = this.heldPiece;
    clone.craneCarry = this.getCraneCarry();
    clone.stats = { ...this.stats };
    clone.gameOver = this.gameOver;
    clone.nextId = this.nextId;
    clone.hazardStreak = this.hazardStreak;
    clone.turnsSinceUtility = this.turnsSinceUtility;
    return clone;
  }
}
