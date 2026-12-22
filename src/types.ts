export type CityId = 'kyoto' | 'tokyo' | 'hongkong' | 'nyc';

export type BuildingKind = 'b1' | 'b2' | 'b3' | 'b4' | 'b5' | 'b6' | 'b7' | 'b8' | 'b9';

export type TileKind =
  | BuildingKind
  | 'bear'
  | 'ninja'
  | 'tombstone'
  | 'shrine1'
  | 'shrine2'
  | 'rock'
  | 'mountain'
  | 'chest'
  | 'big_chest';

export type PieceKind = 'b1' | 'b2' | 'b3' | 'b4' | 'bear' | 'ninja' | 'crystal' | 'bot';

export type GameModeType = 'classic' | 'daily';

export type BoardCell = {
  id: number;
  kind: TileKind;
  isSuper: boolean;
} | null;

export type Coord = {
  r: number;
  c: number;
};

export type MergeStep = {
  fromCoords: Coord[];
  to: Coord;
  sourceKind: TileKind;
  resultKind: TileKind;
  isSuper: boolean;
  points: number;
  chainDepth: number;
};

export type BearMove = {
  id: number;
  kind: 'bear' | 'ninja';
  from: Coord;
  to: Coord;
};

export type TrappedBear = {
  id: number;
  kind: 'bear' | 'ninja';
  at: Coord;
};

export type TurnResult = {
  ok: boolean;
  reason?: string;
  action: 'place' | 'crystal' | 'bot' | 'chest' | 'store' | 'swap';
  at?: Coord;
  placedKind?: TileKind;
  merges: MergeStep[];
  bearMoves: BearMove[];
  trappedBears: TrappedBear[];
  tombstoneMerges: MergeStep[];
  scoreDelta: number;
  pointsPenalty: number;
  chestCollected?: {
    kind: 'chest' | 'big_chest';
    isSuper: boolean;
    points: number;
  };
  gameOver: boolean;
  endGameBonus: number;
};

export type PreviewInfo = {
  valid: boolean;
  mode: 'place' | 'crystal' | 'bot' | 'chest' | 'store' | 'invalid';
  resultingKind?: TileKind;
  isSuper?: boolean;
  inspectedKind?: TileKind;
  inspectedSuper?: boolean;
  mergeCoords: Coord[];
  chainCount: number;
  trapsBears: Coord[];
  label: string;
  sublabel?: string;
};

export type RunStats = {
  score: number;
  turns: number;
  highestBuilding: BuildingKind;
  bestChain: number;
  supersBuilt: number;
  bearsTrapped: number;
  chestsOpened: number;
  endGameBonus: number;
  mulligansLeft: number;
};

export type TileThemeMeta = {
  name: string;
  shortName: string;
  role: string;
  swatch: string;
  icon: string;
};

export type CityConfig = {
  id: CityId;
  name: string;
  subtitle: string;
  badge: string;
  skyTop: string;
  skyBottom: string;
  fogColor: number;
  ambientColor: number;
  ambientIntensity: number;
  sunColor: number;
  sunIntensity: number;
  groundColor: number;
  boardTileLight: number;
  boardTileDark: number;
  curbColor: number;
  isNight: boolean;
  musicScale: number[];
  accentHex: string;
  quips: {
    super: string;
    chain: string;
    trap: string;
    highTier: string;
    gameOver: string;
  };
  tiles: Record<TileKind | 'crystal' | 'bot', TileThemeMeta>;
};

export type EngineSnapshot = {
  board: BoardCell[][];
  currentPiece: PieceKind;
  heldPiece: PieceKind | null;
  stats: RunStats;
  gameOver: boolean;
};

export type SerializedEngineState = {
  version: 1;
  board: BoardCell[][];
  currentPiece: PieceKind;
  heldPiece: PieceKind | null;
  stats: RunStats;
  nextId: number;
  bearStreak: number;
  turnsSinceUtility: number;
  gameOver: boolean;
  rngState: number | null;
};

export type PlayerProfile = {
  bestByCity: Record<CityId, number>;
  maxBuildingByCity: Record<CityId, BuildingKind | null>;
  discoveredByCity: Record<CityId, string[]>;
  dailyBest: Record<string, number>;
};
