import type {
  BearMove,
  BoardCell,
  BuildingKind,
  CityId,
  Coord,
  EngineSnapshot,
  MergeStep,
  PieceKind,
  PreviewInfo,
  RunStats,
  SerializedEngineState,
  TileKind,
  TrappedBear,
  TurnResult
} from './types';

export const GRID_SIZE = 6;
export const STOREHOUSE: Coord = { r: 0, c: 0 };
export const MAX_MULLIGANS = 3;
export const MAX_BEAR_STREAK = 2;
export const MAX_ACTIVE_NINJAS = 2;
export const UTILITY_DROUGHT_TURNS = 26;

const PIECE_ORDER: PieceKind[] = ['b1', 'b2', 'b3', 'b4', 'bear', 'ninja', 'crystal', 'bot'];

const WEIGHT_ANCHORS: Array<{ turn: number; weights: Record<PieceKind, number> }> = [
  {
    turn: 0,
    weights: { b1: 65.5, b2: 17.5, b3: 4.0, b4: 1.0, bear: 6.5, ninja: 0.0, crystal: 2.5, bot: 3.0 }
  },
  {
    turn: 25,
    weights: { b1: 60.5, b2: 17.5, b3: 4.5, b4: 1.5, bear: 9.5, ninja: 0.0, crystal: 3.0, bot: 3.5 }
  },
  {
    turn: 120,
    weights: { b1: 53.5, b2: 17.5, b3: 5.5, b4: 2.0, bear: 12.5, ninja: 2.0, crystal: 3.0, bot: 4.0 }
  },
  {
    turn: 240,
    weights: { b1: 50.6, b2: 17.5, b3: 6.0, b4: 2.5, bear: 13.5, ninja: 2.5, crystal: 3.2, bot: 4.2 }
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

const DAILY_CITIES: CityId[] = ['kyoto', 'tokyo', 'hongkong', 'nyc'];
const MONTH_NAMES = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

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
  tombstone: 'shrine1',
  shrine1: 'shrine2',
  shrine2: 'chest',
  rock: 'mountain',
  mountain: 'chest',
  chest: 'big_chest'
};

export const CRYSTAL_PRIORITY: TileKind[] = [
  'b8',
  'b7',
  'b6',
  'b5',
  'b4',
  'b3',
  'b2',
  'b1',
  'chest',
  'shrine2',
  'shrine1',
  'tombstone',
  'mountain',
  'rock'
];

export const PLACEMENT_POINTS: Partial<Record<TileKind, number>> = {
  b1: 5,
  b2: 20,
  b3: 100,
  b4: 500,
  rock: 10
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
  shrine1: 1000,
  shrine2: 5000,
  mountain: 1000,
  chest: 5000,
  big_chest: 50000
};

export const BOT_PENALTY: Partial<Record<TileKind, number>> = {
  b1: 10,
  b2: 30,
  b3: 100,
  b4: 300,
  b5: 800,
  b6: 2000,
  b7: 5000,
  b8: 15000,
  b9: 50000,
  tombstone: 100,
  shrine1: 400,
  shrine2: 1200,
  rock: 50
};

export const ENDGAME_BONUS: Partial<Record<BuildingKind, number>> = {
  b4: 250,
  b5: 1000,
  b6: 3500,
  b7: 12000,
  b8: 40000,
  b9: 150000
};

const ORTHO_DIRS: Coord[] = [
  { r: -1, c: 0 },
  { r: 1, c: 0 },
  { r: 0, c: -1 },
  { r: 0, c: 1 }
];

export function isStorehouse(r: number, c: number): boolean {
  return r === STOREHOUSE.r && c === STOREHOUSE.c;
}

export function isPlayable(r: number, c: number): boolean {
  return r >= 0 && r < GRID_SIZE && c >= 0 && c < GRID_SIZE && !isStorehouse(r, c);
}

export function isBuilding(kind: TileKind): kind is BuildingKind {
  return (BUILDING_ORDER as string[]).includes(kind);
}

export function mergeRequirement(kind: TileKind): number {
  return kind === 'b8' ? 4 : 3;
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

function createEmptyBoard(): BoardCell[][] {
  return Array.from({ length: GRID_SIZE }, () =>
    Array.from({ length: GRID_SIZE }, () => null as BoardCell)
  );
}

function createInitialStats(): RunStats {
  return {
    score: 0,
    turns: 0,
    highestBuilding: 'b1',
    bestChain: 1,
    supersBuilt: 0,
    bearsTrapped: 0,
    chestsOpened: 0,
    endGameBonus: 0,
    mulligansLeft: MAX_MULLIGANS
  };
}

export class TripleTownEngine {
  private board: BoardCell[][] = createEmptyBoard();
  private currentPiece: PieceKind = 'b1';
  private heldPiece: PieceKind | null = null;
  private stats: RunStats = createInitialStats();
  private gameOver = false;
  private nextId = 1;
  private bearStreak = 0;
  private turnsSinceUtility = 0;
  private rng: () => number;
  private rngState: number | null = null;
  private lastUndoState: SerializedEngineState | null = null;

  constructor(rng: (() => number) | number = Math.random) {
    if (typeof rng === 'number') {
      this.rngState = rng >>> 0;
      this.rng = () => this.nextSeededFloat();
    } else {
      this.rng = rng;
    }
    this.reset(true);
  }

  private nextSeededFloat(): number {
    this.rngState = (Math.imul(1664525, this.rngState ?? 1) + 1013904223) >>> 0;
    return this.rngState / 0x100000000;
  }

  public reset(seedBoard = true, seed?: number): void {
    if (typeof seed === 'number') {
      this.rngState = seed >>> 0;
      this.rng = () => this.nextSeededFloat();
    }
    this.board = createEmptyBoard();
    this.heldPiece = null;
    this.stats = createInitialStats();
    this.gameOver = false;
    this.nextId = 1;
    this.bearStreak = 0;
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
      version: 1,
      board: cloneBoard(this.board),
      currentPiece: this.currentPiece,
      heldPiece: this.heldPiece,
      stats: { ...this.stats },
      nextId: this.nextId,
      bearStreak: this.bearStreak,
      turnsSinceUtility: this.turnsSinceUtility,
      gameOver: this.gameOver,
      rngState: this.rngState
    };
  }

  public hydrate(state: SerializedEngineState): void {
    this.board = cloneBoard(state.board);
    this.currentPiece = state.currentPiece;
    this.heldPiece = state.heldPiece;
    this.stats = {
      ...createInitialStats(),
      ...state.stats
    };
    this.nextId = state.nextId;
    this.bearStreak = state.bearStreak;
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
    this.board = cloneBoard(snap.board);
    this.currentPiece = snap.currentPiece;
    this.heldPiece = snap.heldPiece;
    this.stats = { ...snap.stats, mulligansLeft: nextMulligans };
    this.nextId = snap.nextId;
    this.bearStreak = snap.bearStreak;
    this.turnsSinceUtility = snap.turnsSinceUtility;
    this.gameOver = snap.gameOver;
    if (typeof snap.rngState === 'number') {
      this.rngState = snap.rngState >>> 0;
      this.rng = () => this.nextSeededFloat();
    }
    this.lastUndoState = null;
    return true;
  }

  public getCorneredBears(): Coord[] {
    const cornered: Coord[] = [];
    const visited = new Set<string>();
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (!isPlayable(r, c)) continue;
        const key = coordKey(r, c);
        if (visited.has(key)) continue;
        const cell = this.board[r][c];
        if (!cell || cell.kind !== 'bear') continue;
        const comp = this.findConnectedGroup(r, c, 'bear');
        for (const p of comp) visited.add(coordKey(p.r, p.c));
        const exits = new Set<string>();
        for (const p of comp) {
          for (const d of ORTHO_DIRS) {
            const nr = p.r + d.r;
            const nc = p.c + d.c;
            if (isPlayable(nr, nc) && this.board[nr][nc] === null) {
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

  public getStats(): RunStats {
    return { ...this.stats };
  }

  public isGameOver(): boolean {
    return this.gameOver;
  }

  public getState(): EngineSnapshot {
    return {
      board: this.getBoard(),
      currentPiece: this.currentPiece,
      heldPiece: this.heldPiece,
      stats: this.getStats(),
      gameOver: this.gameOver
    };
  }

  public setBoardForTest(
    placements: Array<{ r: number; c: number; kind: TileKind; isSuper?: boolean }>,
    currentPiece: PieceKind,
    heldPiece: PieceKind | null = null
  ): void {
    this.board = createEmptyBoard();
    this.stats = createInitialStats();
    this.gameOver = false;
    this.bearStreak = 0;
    this.turnsSinceUtility = 0;
    this.nextId = 1;

    for (const p of placements) {
      if (!isPlayable(p.r, p.c)) continue;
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

  public useStorehouse(): TurnResult {
    if (this.gameOver) {
      return this.invalidResult('store', 'Game is over');
    }

    if (this.heldPiece === null) {
      this.heldPiece = this.currentPiece;
      this.currentPiece = this.dealNextPiece();
      return {
        ok: true,
        action: 'store',
        merges: [],
        bearMoves: [],
        trappedBears: [],
        tombstoneMerges: [],
        scoreDelta: 0,
        pointsPenalty: 0,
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
      bearMoves: [],
      trappedBears: [],
      tombstoneMerges: [],
      scoreDelta: 0,
      pointsPenalty: 0,
      gameOver: false,
      endGameBonus: 0
    };
  }

  public openChest(r: number, c: number): TurnResult {
    if (!isPlayable(r, c)) {
      return this.invalidResult('chest', 'Invalid tile');
    }
    const cell = this.board[r][c];
    if (!cell || (cell.kind !== 'chest' && cell.kind !== 'big_chest')) {
      return this.invalidResult('chest', 'No chest here');
    }

    this.lastUndoState = this.serialize();
    const kind = cell.kind;
    const isSuper = cell.isSuper;
    const basePts = kind === 'big_chest' ? 50000 : 10000;
    const pts = basePts * (isSuper ? 2 : 1);

    this.board[r][c] = null;
    this.stats.score += pts;
    this.stats.chestsOpened += 1;
    this.gameOver = this.checkGameOverState();

    return {
      ok: true,
      action: 'chest',
      at: { r, c },
      merges: [],
      bearMoves: [],
      trappedBears: [],
      tombstoneMerges: [],
      scoreDelta: pts,
      pointsPenalty: 0,
      chestCollected: { kind, isSuper, points: pts },
      gameOver: this.gameOver,
      endGameBonus: 0
    };
  }

  public previewPlacement(r: number, c: number): PreviewInfo {
    if (isStorehouse(r, c)) {
      if (this.gameOver) {
        return {
          valid: false,
          mode: 'invalid',
          mergeCoords: [],
          chainCount: 0,
          trapsBears: [],
          label: 'Game Over'
        };
      }
      return {
        valid: true,
        mode: 'store',
        mergeCoords: [],
        chainCount: 0,
        trapsBears: [],
        label: this.heldPiece === null ? 'Stash Piece in Storehouse' : 'Swap with Storehouse',
        sublabel: 'Free action · Enemies stay put'
      };
    }

    if (!isPlayable(r, c) || this.gameOver) {
      return {
        valid: false,
        mode: 'invalid',
        mergeCoords: [],
        chainCount: 0,
        trapsBears: [],
        label: this.gameOver ? 'Game Over' : 'Invalid Tile'
      };
    }

    const existing = this.board[r][c];
    if (existing && (existing.kind === 'chest' || existing.kind === 'big_chest')) {
      const pts = (existing.kind === 'big_chest' ? 50000 : 10000) * (existing.isSuper ? 2 : 1);
      return {
        valid: true,
        mode: 'chest',
        resultingKind: existing.kind,
        isSuper: existing.isSuper,
        mergeCoords: [{ r, c }],
        chainCount: 0,
        trapsBears: [],
        label: `Open for +${pts.toLocaleString()} pts`,
        sublabel: 'Frees tile · Keeps current piece'
      };
    }

    const sim = this.cloneForPreview();
    if (sim.currentPiece === 'bot') {
      if (!existing) {
        return {
          valid: false,
          mode: 'invalid',
          mergeCoords: [],
          chainCount: 0,
          trapsBears: [],
          label: 'Target an occupied tile'
        };
      }
      const res = sim.executeBotWithoutBearMoves(r, c);
      const mergeCoords = this.collectMergeHighlightCoords(res.merges);
      const trapped = sim.findTrappedBearsPreview();
      if (existing.kind === 'bear' || existing.kind === 'ninja') {
        const finalStep = res.merges[res.merges.length - 1];
        return {
          valid: true,
          mode: 'bot',
          resultingKind: finalStep ? finalStep.resultKind : 'tombstone',
          isSuper: finalStep ? finalStep.isSuper : false,
          mergeCoords: mergeCoords.length > 0 ? mergeCoords : [{ r, c }],
          chainCount: res.merges.length,
          trapsBears: trapped.map((t) => t.at),
          label: finalStep ? `Zap → Chain ×${res.merges.length}!` : 'Zap → Monument',
          sublabel: '+500 pts · Removes hazard'
        };
      }
      if (existing.kind === 'mountain') {
        const finalStep = res.merges[res.merges.length - 1];
        return {
          valid: true,
          mode: 'bot',
          resultingKind: finalStep ? finalStep.resultKind : 'chest',
          isSuper: finalStep ? finalStep.isSuper : false,
          mergeCoords: mergeCoords.length > 0 ? mergeCoords : [{ r, c }],
          chainCount: res.merges.length,
          trapsBears: trapped.map((t) => t.at),
          label: finalStep ? `Crack Peak → Chain ×${res.merges.length}!` : 'Crack Peak → Treasure!',
          sublabel: '+1,500 pts'
        };
      }
      const penalty = BOT_PENALTY[existing.kind] ?? 0;
      return {
        valid: true,
        mode: 'bot',
        mergeCoords: [{ r, c }],
        chainCount: 0,
        trapsBears: trapped.map((t) => t.at),
        label: 'Clear Tile',
        sublabel: penalty > 0 ? `-${penalty.toLocaleString()} pts penalty` : 'Frees space'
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
        trapsBears: [],
        label: 'Tile Occupied'
      };
    }

    if (sim.currentPiece === 'crystal') {
      const targetKind = sim.resolveCrystalKind(r, c);
      if (!targetKind) {
        const trapped = (() => {
          sim.board[r][c] = { id: sim.nextId++, kind: 'rock', isSuper: false };
          return sim.findTrappedBearsPreview();
        })();
        return {
          valid: true,
          mode: 'crystal',
          resultingKind: 'rock',
          mergeCoords: [{ r, c }],
          chainCount: 0,
          trapsBears: trapped.map((t) => t.at),
          label: 'No Match → Turns into Boulder',
          sublabel: trapped.length > 0 ? `Traps ${trapped.length}!` : 'Match 3 boulders → Peak'
        };
      }
      sim.board[r][c] = { id: sim.nextId++, kind: targetKind, isSuper: false };
      const merges = sim.runMergeCascade(r, c, 0);
      const trapped = sim.findTrappedBearsPreview();
      const last = merges[merges.length - 1];
      return {
        valid: true,
        mode: 'crystal',
        resultingKind: last.resultKind,
        isSuper: last.isSuper,
        mergeCoords: this.collectMergeHighlightCoords(merges),
        chainCount: merges.length,
        trapsBears: trapped.map((t) => t.at),
        label: last.isSuper ? 'Wildcard → SUPER!' : 'Wildcard Match!',
        sublabel: merges.length > 1 ? `Chain ×${merges.length}!` : undefined
      };
    }

    if (sim.currentPiece === 'bear' || sim.currentPiece === 'ninja') {
      sim.board[r][c] = { id: sim.nextId++, kind: sim.currentPiece, isSuper: false };
      const trapped = sim.findTrappedBearsPreview();
      return {
        valid: true,
        mode: 'place',
        resultingKind: sim.currentPiece,
        mergeCoords: [{ r, c }],
        chainCount: 0,
        trapsBears: trapped.map((t) => t.at),
        label: trapped.length > 0 ? `Instant Trap ×${trapped.length}!` : 'Place Hazard',
        sublabel: trapped.length > 0 ? 'Converts directly to Monument' : 'Surround to trap'
      };
    }

    // Normal building piece b1..b4
    sim.board[r][c] = { id: sim.nextId++, kind: sim.currentPiece, isSuper: false };
    const merges = sim.runMergeCascade(r, c, 0);
    const trapped = sim.findTrappedBearsPreview();
    if (merges.length === 0) {
      return {
        valid: true,
        mode: 'place',
        resultingKind: sim.currentPiece,
        mergeCoords: [{ r, c }],
        chainCount: 0,
        trapsBears: trapped.map((t) => t.at),
        label: trapped.length > 0 ? `Traps ${trapped.length}!` : 'Place Tile',
        sublabel: trapped.length > 0 ? 'Turns trapped hazard into Monument' : `+${PLACEMENT_POINTS[sim.currentPiece] ?? 0} pts`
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
      trapsBears: trapped.map((t) => t.at),
      label: last.isSuper ? 'SUPER Merge (2× pts)!' : merges.length > 1 ? `Chain ×${merges.length}!` : 'Merge!',
      sublabel: trapped.length > 0 ? `Also traps ${trapped.length}!` : undefined
    };
  }

  public interact(r: number, c: number): TurnResult {
    if (isStorehouse(r, c)) {
      return this.useStorehouse();
    }
    if (this.gameOver) {
      return this.invalidResult('place', 'Game is over');
    }
    if (!isPlayable(r, c)) {
      return this.invalidResult('place', 'Invalid tile');
    }

    const existing = this.board[r][c];
    if (existing && (existing.kind === 'chest' || existing.kind === 'big_chest')) {
      return this.openChest(r, c);
    }

    const undoCandidate = this.serialize();
    const startScore = this.stats.score;
    let action: TurnResult['action'] = 'place';
    let placedKind: TileKind | undefined;
    let merges: MergeStep[] = [];
    let pointsPenalty = 0;
    let justPlacedBearId: number | null = null;

    if (this.currentPiece === 'bot') {
      if (!existing) {
        return this.invalidResult('bot', 'Select an occupied tile');
      }
      action = 'bot';
      const botRes = this.executeBotWithoutBearMoves(r, c);
      merges = botRes.merges;
      pointsPenalty = botRes.penalty;
      placedKind = botRes.placedKind;
      this.turnsSinceUtility = 0;
      this.bearStreak = 0;
    } else if (this.currentPiece === 'crystal') {
      if (existing !== null) {
        return this.invalidResult('crystal', 'Tile is occupied');
      }
      action = 'crystal';
      const targetKind = this.resolveCrystalKind(r, c);
      if (targetKind) {
        this.board[r][c] = { id: this.nextId++, kind: targetKind, isSuper: false };
        placedKind = targetKind;
        merges = this.runMergeCascade(r, c, 0);
      } else {
        this.board[r][c] = { id: this.nextId++, kind: 'rock', isSuper: false };
        placedKind = 'rock';
        this.stats.score += PLACEMENT_POINTS.rock ?? 0;
      }
      this.turnsSinceUtility = 0;
      this.bearStreak = 0;
    } else if (this.currentPiece === 'bear' || this.currentPiece === 'ninja') {
      if (existing !== null) {
        return this.invalidResult('place', 'Tile is occupied');
      }
      const id = this.nextId++;
      this.board[r][c] = { id, kind: this.currentPiece, isSuper: false };
      placedKind = this.currentPiece;
      justPlacedBearId = id;
      this.turnsSinceUtility += 1;
      this.bearStreak += 1;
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
      this.bearStreak = 0;
    }

    this.lastUndoState = undoCandidate;
    this.stats.turns += 1;

    // End-of-turn Bear Phase
    const bearMoves = this.moveBears(justPlacedBearId);
    const { trappedBears, tombstoneMerges } = this.resolveTrappedBears();

    // Update highest building after all merges
    this.recomputeHighestBuilding();

    // Deal next piece
    this.currentPiece = this.dealNextPiece();

    // Check game over & end-game bonus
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
      bearMoves,
      trappedBears,
      tombstoneMerges,
      scoreDelta: this.stats.score - startScore,
      pointsPenalty,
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
      bearMoves: [],
      trappedBears: [],
      tombstoneMerges: [],
      scoreDelta: 0,
      pointsPenalty: 0,
      gameOver: this.gameOver,
      endGameBonus: 0
    };
  }

  private executeBotWithoutBearMoves(
    r: number,
    c: number
  ): { merges: MergeStep[]; penalty: number; placedKind?: TileKind } {
    const target = this.board[r][c];
    if (!target) {
      return { merges: [], penalty: 0 };
    }

    if (target.kind === 'bear' || target.kind === 'ninja') {
      this.board[r][c] = { id: this.nextId++, kind: 'tombstone', isSuper: false };
      this.stats.score += 500;
      this.stats.bearsTrapped += 1;
      const merges = this.runMergeCascade(r, c, 0);
      return { merges, penalty: 0, placedKind: 'tombstone' };
    }

    if (target.kind === 'mountain') {
      this.board[r][c] = { id: this.nextId++, kind: 'chest', isSuper: false };
      this.stats.score += 1500;
      const merges = this.runMergeCascade(r, c, 0);
      return { merges, penalty: 0, placedKind: 'chest' };
    }

    const penalty = BOT_PENALTY[target.kind] ?? 0;
    this.board[r][c] = null;
    const before = this.stats.score;
    this.stats.score = Math.max(0, this.stats.score - penalty);
    return { merges: [], penalty: before - this.stats.score };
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
        if (!isPlayable(nr, nc)) continue;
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

  private resolveCrystalKind(r: number, c: number): TileKind | null {
    const adjKinds = new Set<TileKind>();
    for (const d of ORTHO_DIRS) {
      const nr = r + d.r;
      const nc = c + d.c;
      if (!isPlayable(nr, nc)) continue;
      const cell = this.board[nr][nc];
      if (cell && NEXT_TIER[cell.kind] !== undefined) {
        adjKinds.add(cell.kind);
      }
    }

    for (const candidate of CRYSTAL_PRIORITY) {
      if (!adjKinds.has(candidate)) continue;
      const prev = this.board[r][c];
      this.board[r][c] = { id: -1, kind: candidate, isSuper: false };
      const group = this.findConnectedGroup(r, c, candidate);
      this.board[r][c] = prev;
      if (group.length >= mergeRequirement(candidate)) {
        return candidate;
      }
    }

    return null;
  }

  private runMergeCascade(r: number, c: number, baseDepth: number): MergeStep[] {
    const steps: MergeStep[] = [];
    let depth = baseDepth;

    while (true) {
      const current = this.board[r][c];
      if (!current) break;
      const nextKind = NEXT_TIER[current.kind];
      if (!nextKind) break;

      const req = mergeRequirement(current.kind);
      const group = this.findConnectedGroup(r, c, current.kind);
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
      const chainMult = 1 + (depth - 1) * 0.5;
      const pts = Math.round(basePts * (isSuper ? 2 : 1) * chainMult);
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
        chainDepth: depth
      });
    }

    return steps;
  }

  private listEmptyPlayable(): Coord[] {
    const out: Coord[] = [];
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (!isPlayable(r, c)) continue;
        if (this.board[r][c] === null) {
          out.push({ r, c });
        }
      }
    }
    return out;
  }

  private moveBears(justPlacedBearId: number | null): BearMove[] {
    const moves: BearMove[] = [];
    const normals: Array<{ id: number; r: number; c: number }> = [];
    const ninjas: Array<{ id: number; r: number; c: number }> = [];

    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (!isPlayable(r, c)) continue;
        const cell = this.board[r][c];
        if (!cell || cell.id === justPlacedBearId) continue;
        if (cell.kind === 'bear') {
          normals.push({ id: cell.id, r, c });
        } else if (cell.kind === 'ninja') {
          ninjas.push({ id: cell.id, r, c });
        }
      }
    }

    // Fisher-Yates shuffle so bear movement order is fair
    for (let i = normals.length - 1; i > 0; i--) {
      const j = Math.floor(this.rng() * (i + 1));
      const tmp = normals[i];
      normals[i] = normals[j];
      normals[j] = tmp;
    }

    for (const b of normals) {
      const cur = this.board[b.r][b.c];
      if (!cur || cur.id !== b.id || cur.kind !== 'bear') continue;
      const options: Coord[] = [];
      for (const d of ORTHO_DIRS) {
        const nr = b.r + d.r;
        const nc = b.c + d.c;
        if (isPlayable(nr, nc) && this.board[nr][nc] === null) {
          options.push({ r: nr, c: nc });
        }
      }
      if (options.length === 0) continue;
      const dest = options[Math.floor(this.rng() * options.length)];
      this.board[dest.r][dest.c] = cur;
      this.board[b.r][b.c] = null;
      moves.push({
        id: b.id,
        kind: 'bear',
        from: { r: b.r, c: b.c },
        to: dest
      });
    }

    for (const n of ninjas) {
      const cur = this.board[n.r][n.c];
      if (!cur || cur.id !== n.id || cur.kind !== 'ninja') continue;
      const empties = this.listEmptyPlayable();
      if (empties.length === 0) continue;
      const dest = empties[Math.floor(this.rng() * empties.length)];
      this.board[dest.r][dest.c] = cur;
      this.board[n.r][n.c] = null;
      moves.push({
        id: n.id,
        kind: 'ninja',
        from: { r: n.r, c: n.c },
        to: dest
      });
    }

    return moves;
  }

  private findTrappedBearsPreview(): TrappedBear[] {
    const trapped: TrappedBear[] = [];
    const visited = new Set<string>();

    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (!isPlayable(r, c)) continue;
        const key = coordKey(r, c);
        if (visited.has(key)) continue;
        const cell = this.board[r][c];
        if (!cell || cell.kind !== 'bear') continue;

        const comp = this.findConnectedGroup(r, c, 'bear');
        for (const p of comp) visited.add(coordKey(p.r, p.c));

        const hasExit = comp.some((p) =>
          ORTHO_DIRS.some((d) => isPlayable(p.r + d.r, p.c + d.c) && this.board[p.r + d.r][p.c + d.c] === null)
        );
        if (!hasExit) {
          for (const p of comp) {
            const b = this.board[p.r][p.c];
            if (b) trapped.push({ id: b.id, kind: 'bear', at: p });
          }
        }
      }
    }

    if (this.listEmptyPlayable().length === 0) {
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          if (!isPlayable(r, c)) continue;
          const cell = this.board[r][c];
          if (cell && cell.kind === 'ninja') {
            trapped.push({ id: cell.id, kind: 'ninja', at: { r, c } });
          }
        }
      }
    }

    return trapped;
  }

  private resolveTrappedBears(): { trappedBears: TrappedBear[]; tombstoneMerges: MergeStep[] } {
    const trappedBears: TrappedBear[] = [];
    const tombstoneMerges: MergeStep[] = [];
    const newTombCoords: Coord[] = [];
    const visited = new Set<string>();

    // Normal bear connected components
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (!isPlayable(r, c)) continue;
        const key = coordKey(r, c);
        if (visited.has(key)) continue;
        const cell = this.board[r][c];
        if (!cell || cell.kind !== 'bear') continue;

        const comp = this.findConnectedGroup(r, c, 'bear');
        for (const p of comp) visited.add(coordKey(p.r, p.c));

        const hasExit = comp.some((p) =>
          ORTHO_DIRS.some((d) => isPlayable(p.r + d.r, p.c + d.c) && this.board[p.r + d.r][p.c + d.c] === null)
        );
        if (!hasExit) {
          const count = comp.length;
          this.stats.score += 500 * count * count;
          this.stats.bearsTrapped += count;
          for (const p of comp) {
            const b = this.board[p.r][p.c];
            if (b) {
              trappedBears.push({ id: b.id, kind: 'bear', at: p });
              this.board[p.r][p.c] = { id: this.nextId++, kind: 'tombstone', isSuper: false };
              newTombCoords.push(p);
            }
          }
        }
      }
    }

    // Ninja bears trapped only when entire playable board has 0 empty cells
    if (this.listEmptyPlayable().length === 0) {
      const ninjas: Coord[] = [];
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          if (!isPlayable(r, c)) continue;
          const cell = this.board[r][c];
          if (cell && cell.kind === 'ninja') {
            ninjas.push({ r, c });
          }
        }
      }
      if (ninjas.length > 0) {
        const count = ninjas.length;
        this.stats.score += 1000 * count * count;
        this.stats.bearsTrapped += count;
        for (const p of ninjas) {
          const n = this.board[p.r][p.c];
          if (n) {
            trappedBears.push({ id: n.id, kind: 'ninja', at: p });
            this.board[p.r][p.c] = { id: this.nextId++, kind: 'tombstone', isSuper: false };
            newTombCoords.push(p);
          }
        }
      }
    }

    // Cascade any newly formed tombstones
    for (const p of newTombCoords) {
      const cell = this.board[p.r][p.c];
      if (!cell || cell.kind !== 'tombstone') continue;
      const steps = this.runMergeCascade(p.r, p.c, 0);
      tombstoneMerges.push(...steps);
    }

    return { trappedBears, tombstoneMerges };
  }

  private countActiveKind(kind: TileKind): number {
    let count = 0;
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (!isPlayable(r, c)) continue;
        if (this.board[r][c]?.kind === kind) {
          count += 1;
        }
      }
    }
    return count;
  }

  private dealNextPiece(): PieceKind {
    const activeNinjas = this.countActiveKind('ninja');

    // Anti-drought fairness guard: guarantee utility if player hasn't seen one in UTILITY_DROUGHT_TURNS
    if (this.turnsSinceUtility >= UTILITY_DROUGHT_TURNS) {
      this.turnsSinceUtility = 0;
      this.bearStreak = 0;
      if (activeNinjas > 0) {
        return this.rng() < 0.7 ? 'bot' : 'crystal';
      }
      return this.rng() < 0.5 ? 'crystal' : 'bot';
    }

    const base = getPieceWeightsForTurn(this.stats.turns);
    let bearWeight = base.bear;
    let ninjaWeight = base.ninja;
    if (this.bearStreak >= MAX_BEAR_STREAK) {
      bearWeight = 0;
      ninjaWeight = 0;
    } else if (activeNinjas >= MAX_ACTIVE_NINJAS) {
      bearWeight = base.bear + base.ninja;
      ninjaWeight = 0;
    }

    const weights: Array<[PieceKind, number]> = [
      ['b1', base.b1],
      ['b2', base.b2],
      ['b3', base.b3],
      ['b4', base.b4],
      ['bear', bearWeight],
      ['ninja', ninjaWeight],
      ['crystal', base.crystal],
      ['bot', base.bot]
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
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (isPlayable(r, c)) coords.push({ r, c });
      }
    }

    for (let i = coords.length - 1; i > 0; i--) {
      const j = Math.floor(this.rng() * (i + 1));
      const tmp = coords[i];
      coords[i] = coords[j];
      coords[j] = tmp;
    }

    let placed = 0;
    let rocksPlaced = 0;
    for (const p of coords) {
      if (placed >= 6) break;
      const roll = this.rng();
      let kind: TileKind = 'b1';
      if (roll < 0.56) {
        kind = 'b1';
      } else if (roll < 0.8) {
        kind = 'b2';
      } else if (roll < 0.92) {
        kind = 'b3';
      } else if (rocksPlaced < 1) {
        kind = 'rock';
        rocksPlaced += 1;
      }

      // Ensure zero pre-existing 3-matches
      this.board[p.r][p.c] = { id: this.nextId++, kind, isSuper: false };
      if (this.findConnectedGroup(p.r, p.c, kind).length >= mergeRequirement(kind)) {
        this.board[p.r][p.c] = null;
        continue;
      }
      placed += 1;
    }
  }

  private checkGameOverState(): boolean {
    if (this.listEmptyPlayable().length > 0) return false;
    if (this.currentPiece === 'bot' || this.heldPiece === 'bot') return false;
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (!isPlayable(r, c)) continue;
        const cell = this.board[r][c];
        if (cell && (cell.kind === 'chest' || cell.kind === 'big_chest')) {
          return false;
        }
      }
    }
    return true;
  }

  private computeEndGameBonus(): number {
    let total = 0;
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (!isPlayable(r, c)) continue;
        const cell = this.board[r][c];
        if (!cell || !isBuilding(cell.kind)) continue;
        const base = ENDGAME_BONUS[cell.kind] ?? 0;
        total += base * (cell.isSuper ? 2 : 1);
      }
    }
    return total;
  }

  private recomputeHighestBuilding(): void {
    let best: BuildingKind = this.stats.highestBuilding;
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (!isPlayable(r, c)) continue;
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

  private cloneForPreview(): TripleTownEngine {
    const clone = new TripleTownEngine(() => 0);
    clone.board = cloneBoard(this.board);
    clone.currentPiece = this.currentPiece;
    clone.heldPiece = this.heldPiece;
    clone.stats = { ...this.stats };
    clone.gameOver = this.gameOver;
    clone.nextId = this.nextId;
    clone.bearStreak = this.bearStreak;
    clone.turnsSinceUtility = this.turnsSinceUtility;
    return clone;
  }
}
