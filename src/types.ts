export type CityId = 'kyoto' | 'tokyo' | 'hongkong' | 'nyc';

export type BuildingKind = 'b1' | 'b2' | 'b3' | 'b4' | 'b5' | 'b6' | 'b7' | 'b8' | 'b9';

export type TileKind = BuildingKind | 'roamer' | 'jumper' | 'landmark' | 'grand_landmark';

export type PieceKind = 'b1' | 'b2' | 'b3' | 'b4' | 'roamer' | 'jumper' | 'blueprint' | 'crane';

export type BoardFeatureKind = 'water' | 'harbor' | 'crossing' | 'park';

export type BoardFeatureCell = {
  r: number;
  c: number;
  kind: BoardFeatureKind;
};

export type CityTwistId = 'zen_pond' | 'hk_density' | 'tokyo_overclock' | 'nyc_avenue';

export type CityBoardLayout = {
  cityId: CityId;
  rows: number;
  cols: number;
  twist: CityTwistId;
  twistTitle: string;
  twistDesc: string;
  features: BoardFeatureCell[];
};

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

export type CraneCarry = {
  kind: TileKind;
  isSuper: boolean;
  from: Coord;
};

export type MergeStep = {
  fromCoords: Coord[];
  to: Coord;
  sourceKind: TileKind;
  resultKind: TileKind;
  isSuper: boolean;
  points: number;
  chainDepth: number;
  bonusTag?: string;
};

export type HazardMove = {
  id: number;
  kind: 'roamer' | 'jumper';
  from: Coord;
  to: Coord;
};

export type TrappedHazard = {
  id: number;
  kind: 'roamer' | 'jumper';
  at: Coord;
};

export type TurnResult = {
  ok: boolean;
  reason?: string;
  action:
    | 'place'
    | 'blueprint'
    | 'crane_pick'
    | 'crane_drop'
    | 'crane_cancel'
    | 'crane_seal'
    | 'crane_demolish'
    | 'grant'
    | 'hold'
    | 'swap';
  at?: Coord;
  placedKind?: TileKind;
  merges: MergeStep[];
  hazardMoves: HazardMove[];
  trappedHazards: TrappedHazard[];
  landmarkMerges: MergeStep[];
  scoreDelta: number;
  pointsPenalty: number;
  grantCollected?: {
    isSuper: boolean;
    points: number;
  };
  craneCarry: CraneCarry | null;
  gameOver: boolean;
  endGameBonus: number;
};

export type PreviewInfo = {
  valid: boolean;
  mode:
    | 'place'
    | 'blueprint'
    | 'crane_pick'
    | 'crane_drop'
    | 'crane_cancel'
    | 'crane_seal'
    | 'crane_demolish'
    | 'grant'
    | 'invalid';
  resultingKind?: TileKind;
  isSuper?: boolean;
  inspectedKind?: TileKind;
  inspectedSuper?: boolean;
  inspectedFeature?: BoardFeatureKind;
  mergeCoords: Coord[];
  chainCount: number;
  trapsHazards: Coord[];
  label: string;
  sublabel?: string;
  bonusTag?: string;
};

export type RunStats = {
  score: number;
  turns: number;
  highestBuilding: BuildingKind;
  bestChain: number;
  supersBuilt: number;
  hazardsSealed: number;
  grantsClaimed: number;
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
  gridLabel: string;
  twistTitle: string;
  twistDesc: string;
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
  tiles: Record<TileKind | 'blueprint' | 'crane', TileThemeMeta>;
};

export type EngineSnapshot = {
  cityId: CityId;
  rows: number;
  cols: number;
  board: BoardCell[][];
  currentPiece: PieceKind;
  heldPiece: PieceKind | null;
  craneCarry: CraneCarry | null;
  stats: RunStats;
  gameOver: boolean;
};

export type SerializedEngineState = {
  version: 2;
  cityId: CityId;
  board: BoardCell[][];
  currentPiece: PieceKind;
  heldPiece: PieceKind | null;
  craneCarry: CraneCarry | null;
  stats: RunStats;
  nextId: number;
  hazardStreak: number;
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
