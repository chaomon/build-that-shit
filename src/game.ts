import * as THREE from 'three';
import { TownAudio } from './audio';
import { CITIES } from './cities';
import { CityPuzzleEngine, getCityLayout, isBuilding } from './engine';
import type {
  CityBoardLayout,
  CityConfig,
  CityId,
  Coord,
  CraneCarry,
  PieceKind,
  PreviewInfo,
  RunStats,
  SerializedEngineState,
  TileKind,
  TurnResult
} from './types';
import {
  createAttractBoardLayout,
  createCitySurround,
  createDioramaBase,
  createTileMesh,
  type SurroundUpdater
} from './voxels';

const TILE_PITCH = 1.65;
const BASE_CAMERA_ANGLE = Math.PI / 2;
const CAMERA_PITCH = (58 * Math.PI) / 180;
const CAMERA_FOV = 26;

type VoxelParticle = {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  gravity: number;
};

type AmbientMote = {
  mesh: THREE.Mesh;
  baseX: number;
  baseZ: number;
  phase: number;
  speedY: number;
  driftX: number;
  minY: number;
  maxY: number;
};

type FloatingLabel = {
  el: HTMLDivElement;
  worldPos: THREE.Vector3;
  age: number;
  maxAge: number;
};

type PopAnim = {
  mesh: THREE.Object3D;
  age: number;
  duration: number;
  fromY: number;
};

type FlyAnim = {
  mesh: THREE.Object3D;
  from: THREE.Vector3;
  to: THREE.Vector3;
  age: number;
  duration: number;
};

type HopAnim = {
  mesh: THREE.Object3D;
  from: THREE.Vector3;
  to: THREE.Vector3;
  age: number;
  duration: number;
  isNinja: boolean;
};

export type GameCallbacks = {
  onStateChange: (
    stats: RunStats,
    currentPiece: PieceKind,
    heldPiece: PieceKind | null,
    city: CityConfig,
    meta: {
      mode: 'attract' | 'playing' | 'paused' | 'gameover';
      canUndo: boolean;
      craneCarry: CraneCarry | null;
      hoveringHold: boolean;
    }
  ) => void;
  onPreviewChange: (preview: PreviewInfo | null, coord: Coord | null) => void;
  onCallout: (main: string, sub: string, variant: 'normal' | 'super' | 'trap' | 'chain') => void;
  onGameOver: (stats: RunStats, city: CityConfig) => void;
};

function coordKey(r: number, c: number): string {
  return `${r},${c}`;
}

function tierIndex(kind: TileKind): number {
  const order: TileKind[] = ['b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7', 'b8', 'b9', 'landmark', 'grand_landmark'];
  const idx = order.indexOf(kind);
  return idx >= 0 ? idx : 0;
}

export class TriopolisGame {
  private container: HTMLElement;
  private overlayEl: HTMLElement;
  private callbacks: GameCallbacks;
  public audio = new TownAudio();
  private engine = new CityPuzzleEngine();
  private layout: CityBoardLayout = getCityLayout('kyoto');

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private hemiLight: THREE.HemisphereLight;
  private sunLight: THREE.DirectionalLight;

  private surroundGroup = new THREE.Group();
  private dioramaGroup = new THREE.Group();
  private hitGroup = new THREE.Group();
  private highlightGroup = new THREE.Group();
  private corneredGroup = new THREE.Group();
  private tilesGroup = new THREE.Group();
  private ghostGroup = new THREE.Group();
  private fxGroup = new THREE.Group();
  private ambientGroup = new THREE.Group();

  private surroundCache = new Map<CityId, { group: THREE.Group; update: SurroundUpdater }>();
  private updateSurround: SurroundUpdater | null = null;

  private corneredRings: THREE.Mesh[] = [];
  private corneredMat = new THREE.MeshBasicMaterial({
    color: 0xfb7185,
    transparent: true,
    opacity: 0.9,
    depthWrite: false
  });
  private corneredGeo: THREE.RingGeometry;

  private previewPillEl: HTMLDivElement;
  private nudgeBadgeEl: HTMLDivElement;
  private holdDropEl: HTMLElement | null = null;
  private isHoveringHold = false;
  private onHoldSwapCallback: (() => void) | null = null;

  private hitPlanes: THREE.Mesh[] = [];
  private tileMeshes = new Map<number, THREE.Group>();
  private meshByCoord = new Map<string, { id: number; group: THREE.Group; kind: TileKind; isSuper: boolean }>();
  private highlightMeshes = new Map<string, THREE.Mesh>();
  private highlightBaseMats: Record<'merge' | 'trap' | 'carry' | 'invalid' | 'crane' | 'grant', THREE.MeshBasicMaterial>;

  private ghostMesh: THREE.Group | null = null;
  private ghostRenderKey: string | null = null;

  private city: CityConfig = CITIES.kyoto;
  private mode: 'attract' | 'playing' | 'paused' | 'gameover' = 'attract';
  private cameraAngle = BASE_CAMERA_ANGLE;
  private targetAngle = BASE_CAMERA_ANGLE;
  private cameraDistance = 30;
  private lookTargetZ = 0.45;
  private lookTargetY = 0.25;
  private activeCoord: Coord | null = null;
  private lastValidCoord: Coord | null = null;
  private isDragging = false;
  private dragPointerId: number | null = null;
  private dragStartClient = { x: 0, y: 0 };
  private dragMovedFar = false;
  private dragIsTouch = false;
  private ghostTargetPos = new THREE.Vector3();
  private ghostMaterials: THREE.MeshLambertMaterial[] = [];
  private ghostRing: THREE.Mesh | null = null;
  private previewMergeKeys = new Set<string>();
  private previewTrapKeys = new Set<string>();
  private previewTargetWorld: THREE.Vector3 | null = null;
  private currentPreview: PreviewInfo | null = null;

  private viewTownMode = false;
  private cameraShake = 0;
  private runBestBaseline = 0;
  private newBestCelebrated = false;

  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2();
  private tmpVec = new THREE.Vector3();

  private popAnims: PopAnim[] = [];
  private flyAnims: FlyAnim[] = [];
  private hopAnims: HopAnim[] = [];
  private particles: VoxelParticle[] = [];
  private motes: AmbientMote[] = [];
  private floatingLabels: FloatingLabel[] = [];
  private particleGeo = new THREE.BoxGeometry(0.15, 0.15, 0.15);

  private simTime = 0;
  private lastFrameTs = 0;
  private rafId = 0;
  private disposed = false;

  constructor(container: HTMLElement, overlayEl: HTMLElement, callbacks: GameCallbacks) {
    this.container = container;
    this.overlayEl = overlayEl;
    this.callbacks = callbacks;

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();

    this.camera = new THREE.PerspectiveCamera(CAMERA_FOV, 1, 1, 180);
    this.updateCameraTransform(0);

    this.hemiLight = new THREE.HemisphereLight(0xffffff, 0x5c5248, 0.9);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff5dc, 1.25);
    this.sunLight.position.set(-10, 26, 12);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 65;
    const sc = 11;
    this.sunLight.shadow.camera.left = -sc;
    this.sunLight.shadow.camera.right = sc;
    this.sunLight.shadow.camera.top = sc;
    this.sunLight.shadow.camera.bottom = -sc;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.target.position.set(0, 0, 0);
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.scene.add(this.surroundGroup);
    this.scene.add(this.dioramaGroup);
    this.scene.add(this.hitGroup);
    this.scene.add(this.highlightGroup);
    this.scene.add(this.corneredGroup);
    this.scene.add(this.tilesGroup);
    this.scene.add(this.ghostGroup);
    this.scene.add(this.fxGroup);
    this.scene.add(this.ambientGroup);

    this.corneredGeo = new THREE.RingGeometry(0.64, 0.76, 24);
    this.corneredGeo.rotateX(-Math.PI / 2);

    this.previewPillEl = document.createElement('div');
    this.previewPillEl.className = 'board-preview-pill hidden';
    this.overlayEl.appendChild(this.previewPillEl);

    this.nudgeBadgeEl = document.createElement('div');
    this.nudgeBadgeEl.className = 'drag-nudge-badge hidden';
    this.nudgeBadgeEl.textContent = 'Drag & release';
    this.overlayEl.appendChild(this.nudgeBadgeEl);

    this.highlightBaseMats = {
      merge: new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.58, depthWrite: false }),
      trap: new THREE.MeshBasicMaterial({ color: 0xfb7185, transparent: true, opacity: 0.64, depthWrite: false }),
      carry: new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.56, depthWrite: false }),
      crane: new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.58, depthWrite: false }),
      grant: new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.62, depthWrite: false }),
      invalid: new THREE.MeshBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.36, depthWrite: false })
    };

    this.setCity('kyoto');
    this.handleResize();

    window.addEventListener('resize', this.handleResize);
    window.visualViewport?.addEventListener('resize', this.handleResize);
    this.renderer.domElement.addEventListener('touchstart', this.handleTouchStart, { passive: false });
    this.renderer.domElement.addEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.addEventListener('pointerleave', this.handlePointerLeave);
    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.addEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.addEventListener('pointercancel', this.handlePointerCancel);

    this.lastFrameTs = performance.now();
    this.loop(this.lastFrameTs);
  }

  public getCity(): CityConfig {
    return this.city;
  }

  public getMode(): 'attract' | 'playing' | 'paused' | 'gameover' {
    return this.mode;
  }

  public isDraggingPiece(): boolean {
    return this.isDragging;
  }

  public setHoldDropTarget(el: HTMLElement | null, onSwap?: () => void): void {
    this.holdDropEl = el;
    this.onHoldSwapCallback = onSwap ?? null;
  }

  public isHoveringHoldTarget(): boolean {
    return this.isHoveringHold;
  }

  public getHeldPiece(): PieceKind | null {
    return this.engine.getHeldPiece();
  }

  public isCraneCarrying(): boolean {
    return this.engine.getCraneCarry() !== null;
  }

  public getCraneCarry(): CraneCarry | null {
    return this.engine.getCraneCarry();
  }

  private isPointOverHold(clientX: number, clientY: number): boolean {
    if (!this.holdDropEl || this.engine.getCraneCarry() !== null) return false;
    const rect = this.holdDropEl.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return false;
    return (
      clientX >= rect.left - 18 &&
      clientX <= rect.right + 18 &&
      clientY >= rect.top - 22 &&
      clientY <= rect.bottom + 18
    );
  }

  private setHoveringHold(active: boolean): void {
    const wasActive = this.isHoveringHold;
    this.isHoveringHold = active;
    if (this.holdDropEl) {
      this.holdDropEl.classList.toggle('is-drop-target', active);
    }
    if (active && !wasActive) {
      this.audio.playHover();
      this.activeCoord = null;
      this.ghostGroup.visible = false;
      this.refreshPreviewAt(null);
    }
  }

  public canUndo(): boolean {
    return this.mode === 'playing' && this.engine.canUndo();
  }

  public serializeState(): SerializedEngineState {
    return this.engine.serialize();
  }

  public getBoardDiscoveredKinds(): TileKind[] {
    const out = new Set<TileKind>();
    const board = this.engine.getBoard();
    for (let r = 0; r < this.layout.rows; r++) {
      for (let c = 0; c < this.layout.cols; c++) {
        const cell = board[r]?.[c];
        if (cell) out.add(cell.kind);
      }
    }
    return [...out];
  }

  public undo(): boolean {
    if (this.mode !== 'playing') return false;
    if (!this.engine.undo()) {
      this.audio.playInvalid();
      return false;
    }
    this.audio.playStore();
    this.isDragging = false;
    this.dragPointerId = null;
    this.clearGhost();
    this.syncBoardMeshesInstant();
    this.refreshCorneredRings();
    this.emitState();
    this.resetWaitingGhost(this.lastValidCoord);
    return true;
  }

  public setViewTownMode(viewing: boolean): void {
    this.viewTownMode = viewing;
    if (!viewing) {
      this.targetAngle = BASE_CAMERA_ANGLE;
    }
  }

  public setCity(cityId: CityId): void {
    this.city = CITIES[cityId];
    this.layout = getCityLayout(cityId);
    this.audio.setCity(this.city);

    // Apply sky backdrop with subtle radial depth vignette behind the board
    this.container.style.background = `radial-gradient(ellipse 72% 62% at 50% 48%, transparent 0%, rgba(15, 23, 42, ${this.city.isNight ? 0.34 : 0.14}) 100%), linear-gradient(180deg, ${this.city.skyTop} 0%, ${this.city.skyBottom} 100%)`;
    this.hemiLight.color.setHex(this.city.ambientColor);
    this.hemiLight.intensity = this.city.ambientIntensity;
    this.sunLight.color.setHex(this.city.sunColor);
    this.sunLight.intensity = this.city.sunIntensity;

    // Rebuild hit planes & highlights for this city's variable grid shape
    this.buildHitPlanes();

    // Rebuild recessed city surround (cached per city for instant carousel swaps & zero leaks)
    this.clearGroup(this.surroundGroup);
    let cachedSurround = this.surroundCache.get(cityId);
    if (!cachedSurround) {
      cachedSurround = createCitySurround(this.city, this.layout.rows, this.layout.cols, TILE_PITCH);
      this.surroundCache.set(cityId, cachedSurround);
    }
    this.surroundGroup.add(cachedSurround.group);
    this.updateSurround = cachedSurround.update;

    // Rebuild island base & ambient particles
    this.clearGroup(this.dioramaGroup);
    this.dioramaGroup.add(createDioramaBase(this.city, this.layout, TILE_PITCH));
    this.rebuildAmbientMotes();

    // Reframe camera smoothly for 6×6 / 6×7 / 7×7 grid dimensions
    this.handleResize();

    // Rebuild active meshes for new city aesthetics
    this.clearGhost();
    if (this.mode === 'attract') {
      this.renderAttractBoard();
    } else {
      this.syncBoardMeshesInstant();
      if (this.mode === 'playing') {
        this.refreshCorneredRings();
        this.resetWaitingGhost(this.activeCoord);
      }
    }
    this.emitState();
  }

  public startNewGame(opts?: {
    seed?: number;
    hydrate?: SerializedEngineState;
    savedBest?: number;
  }): void {
    this.audio.unlock();
    this.mode = 'playing';
    this.viewTownMode = false;
    this.cameraAngle = BASE_CAMERA_ANGLE;
    this.targetAngle = BASE_CAMERA_ANGLE;
    this.cameraShake = 0;
    this.activeCoord = null;
    this.lastValidCoord = null;
    this.isDragging = false;
    this.dragPointerId = null;
    this.dragMovedFar = false;
    this.currentPreview = null;
    this.runBestBaseline = opts?.savedBest ?? 0;
    this.newBestCelebrated = false;
    this.clearFloatingLabels();
    this.clearHighlights();
    this.clearGhost();

    if (opts?.hydrate) {
      this.engine.hydrate(opts.hydrate);
    } else if (typeof opts?.seed === 'number') {
      this.engine.reset(true, opts.seed, this.city.id);
    } else {
      this.engine.useRandomRng();
      this.engine.reset(true, undefined, this.city.id);
    }
    this.layout = this.engine.getLayout();
    this.buildHitPlanes();
    this.handleResize();
    this.syncBoardMeshesInstant();
    this.refreshCorneredRings();
    this.emitState();
    this.resetWaitingGhost(null);
  }

  public enterTitleMode(): void {
    this.mode = 'attract';
    this.viewTownMode = false;
    this.activeCoord = null;
    this.lastValidCoord = null;
    this.isDragging = false;
    this.dragPointerId = null;
    this.dragMovedFar = false;
    this.setHoveringHold(false);
    this.currentPreview = null;
    this.clearHighlights();
    this.clearCorneredRings();
    this.clearGhost();
    this.clearFloatingLabels();
    this.previewPillEl.classList.add('hidden');
    this.nudgeBadgeEl.classList.add('hidden');
    this.renderAttractBoard();
    this.callbacks.onPreviewChange(null, null);
  }

  public setPaused(paused: boolean): void {
    if (this.mode === 'playing' && paused) {
      this.mode = 'paused';
      this.isDragging = false;
      this.dragPointerId = null;
      this.setHoveringHold(false);
      this.clearHighlights();
      this.clearGhost();
    } else if (this.mode === 'paused' && !paused) {
      this.mode = 'playing';
      this.refreshPreviewAt(this.activeCoord ?? this.findDefaultWaitingCoord(null));
    }
  }

  public rotateCamera(dir: 1 | -1): void {
    this.targetAngle += dir * (Math.PI / 2);
    this.audio.playHover();
  }

  public useHold(): void {
    if (this.mode !== 'playing') return;
    this.audio.unlock();
    const res = this.engine.useHold();
    if (!res.ok) {
      this.audio.playInvalid();
      return;
    }
    this.audio.playStore();
    this.isDragging = false;
    this.dragPointerId = null;
    this.setHoveringHold(false);
    this.clearGhost();
    this.emitState();
    this.onHoldSwapCallback?.();
    this.resetWaitingGhost(this.lastValidCoord);
  }

  public getStats(): RunStats {
    return this.engine.getStats();
  }

  public getCurrentPiece(): PieceKind {
    return this.engine.getCurrentPiece();
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    window.visualViewport?.removeEventListener('resize', this.handleResize);
    this.renderer.domElement.removeEventListener('touchstart', this.handleTouchStart);
    this.renderer.domElement.removeEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.removeEventListener('pointerleave', this.handlePointerLeave);
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.removeEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.removeEventListener('pointercancel', this.handlePointerCancel);
    this.previewPillEl.remove();
    this.nudgeBadgeEl.remove();
    this.renderer.dispose();
  }

  // --- Coordinate Mapping ---
  private coordToWorld(r: number, c: number): THREE.Vector3 {
    return new THREE.Vector3(
      (c - (this.layout.cols - 1) / 2) * TILE_PITCH,
      0,
      (r - (this.layout.rows - 1) / 2) * TILE_PITCH
    );
  }

  private buildHitPlanes(): void {
    this.clearGroup(this.hitGroup);
    this.clearGroup(this.highlightGroup);
    this.highlightMeshes.clear();
    this.hitPlanes = [];
    const hitGeo = new THREE.PlaneGeometry(TILE_PITCH - 0.04, TILE_PITCH - 0.04);
    hitGeo.rotateX(-Math.PI / 2);
    const hitMat = new THREE.MeshBasicMaterial({
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
      depthWrite: false
    });

    const hlGeo = new THREE.PlaneGeometry(TILE_PITCH - 0.14, TILE_PITCH - 0.14);
    hlGeo.rotateX(-Math.PI / 2);

    for (let r = 0; r < this.layout.rows; r++) {
      for (let c = 0; c < this.layout.cols; c++) {
        const pos = this.coordToWorld(r, c);
        const plane = new THREE.Mesh(hitGeo, hitMat);
        plane.position.set(pos.x, 0.05, pos.z);
        plane.userData = { r, c };
        this.hitGroup.add(plane);
        this.hitPlanes.push(plane);

        const hl = new THREE.Mesh(hlGeo, this.highlightBaseMats.merge);
        hl.position.set(pos.x, 0.03, pos.z);
        hl.visible = false;
        this.highlightGroup.add(hl);
        this.highlightMeshes.set(coordKey(r, c), hl);
      }
    }
  }

  private rebuildAmbientMotes(): void {
    this.clearGroup(this.ambientGroup);
    this.motes = [];
    const count = 18;
    const isKyoto = this.city.id === 'kyoto';
    const isTokyo = this.city.id === 'tokyo';
    const isNyc = this.city.id === 'nyc';

    const geo = isKyoto
      ? new THREE.BoxGeometry(0.16, 0.04, 0.12)
      : isNyc
        ? new THREE.BoxGeometry(0.32, 0.24, 0.32)
        : new THREE.BoxGeometry(0.12, 0.12, 0.12);

    for (let i = 0; i < count; i++) {
      const color = isKyoto
        ? i % 2 === 0
          ? 0xfbcfe8
          : 0xf472b6
        : isTokyo
          ? i % 3 === 0
            ? 0x38bdf8
            : i % 3 === 1
              ? 0xf43f5e
              : 0xfacc15
          : isNyc
            ? 0xf1f5f9
            : 0xfef08a;
      const mat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: isNyc ? 0.3 : 0.72
      });
      const mesh = new THREE.Mesh(geo, mat);
      const angle = (i / count) * Math.PI * 2;
      const radius = 5.4 + (i % 4) * 0.9;
      const bx = Math.cos(angle) * radius;
      const bz = Math.sin(angle) * radius;
      const y = isKyoto ? 1.5 + Math.random() * 4.5 : Math.random() * 4.2;
      mesh.position.set(bx, y, bz);
      this.ambientGroup.add(mesh);
      this.motes.push({
        mesh,
        baseX: bx,
        baseZ: bz,
        phase: Math.random() * Math.PI * 2,
        speedY: isKyoto ? -0.45 - Math.random() * 0.25 : 0.4 + Math.random() * 0.35,
        driftX: (Math.random() - 0.5) * 0.4,
        minY: 0.2,
        maxY: 6.2
      });
    }
  }

  private renderAttractBoard(): void {
    this.clearTileMeshes();
    const layout = createAttractBoardLayout(this.layout);
    let seq = 1;
    for (const item of layout) {
      const mesh = createTileMesh(this.city.id, item.kind, Boolean(item.isSuper));
      const pos = this.coordToWorld(item.r, item.c);
      mesh.position.copy(pos);
      this.tilesGroup.add(mesh);
      const id = seq++;
      this.tileMeshes.set(id, mesh);
      if (item.kind !== 'blueprint' && item.kind !== 'crane') {
        this.meshByCoord.set(coordKey(item.r, item.c), {
          id,
          group: mesh,
          kind: item.kind,
          isSuper: Boolean(item.isSuper)
        });
      }
    }
  }

  private clearTileMeshes(): void {
    this.clearGroup(this.tilesGroup);
    this.tileMeshes.clear();
    this.meshByCoord.clear();
    this.popAnims = [];
    this.flyAnims = [];
    this.hopAnims = [];
  }

  private syncBoardMeshesInstant(): void {
    this.clearTileMeshes();
    const board = this.engine.getBoard();
    for (let r = 0; r < this.layout.rows; r++) {
      for (let c = 0; c < this.layout.cols; c++) {
        const cell = board[r]?.[c];
        if (!cell) continue;
        const mesh = createTileMesh(this.city.id, cell.kind, cell.isSuper);
        const pos = this.coordToWorld(r, c);
        mesh.position.copy(pos);
        this.tilesGroup.add(mesh);
        this.tileMeshes.set(cell.id, mesh);
        this.meshByCoord.set(coordKey(r, c), {
          id: cell.id,
          group: mesh,
          kind: cell.kind,
          isSuper: cell.isSuper
        });
      }
    }
  }

  // --- Ghost & Highlights ---
  private findDefaultWaitingCoord(preferNear: Coord | null): Coord {
    const board = this.engine.getBoard();
    const piece = this.engine.getCurrentPiece();
    const carry = this.engine.getCraneCarry();
    const targetR = preferNear ? preferNear.r : (this.layout.rows - 1) / 2;
    const targetC = preferNear ? preferNear.c : (this.layout.cols - 1) / 2;

    let best: Coord | null = null;
    let bestScore = Infinity;

    if (carry) {
      for (let r = 0; r < this.layout.rows; r++) {
        for (let c = 0; c < this.layout.cols; c++) {
          if (!this.engine.isPlayable(r, c) || board[r][c] !== null) continue;
          const dist = Math.hypot(r - targetR, c - targetC);
          if (dist < bestScore) {
            bestScore = dist;
            best = { r, c };
          }
        }
      }
      return best ?? { ...carry.from };
    }

    if (piece === 'crane') {
      for (let r = 0; r < this.layout.rows; r++) {
        for (let c = 0; c < this.layout.cols; c++) {
          if (!this.engine.isPlayable(r, c)) continue;
          const cell = board[r][c];
          if (!cell || cell.kind === 'grand_landmark') continue;
          const priorityBias = cell.kind === 'roamer' || cell.kind === 'jumper' ? -20 : 0;
          const dist = Math.hypot(r - targetR, c - targetC) + priorityBias;
          if (dist < bestScore) {
            bestScore = dist;
            best = { r, c };
          }
        }
      }
      if (best) return best;
    }

    if (piece === 'blueprint') {
      for (let r = 0; r < this.layout.rows; r++) {
        for (let c = 0; c < this.layout.cols; c++) {
          if (!this.engine.isPlayable(r, c)) continue;
          const p = this.engine.previewPlacement(r, c);
          if (!p.valid || p.mode !== 'blueprint') continue;
          const dist = Math.hypot(r - targetR, c - targetC) - p.chainCount * 2;
          if (dist < bestScore) {
            bestScore = dist;
            best = { r, c };
          }
        }
      }
      if (best) return best;
    }

    for (let r = 0; r < this.layout.rows; r++) {
      for (let c = 0; c < this.layout.cols; c++) {
        if (!this.engine.isPlayable(r, c)) continue;
        if (board[r][c] !== null) continue;
        const dist = Math.hypot(r - targetR, c - targetC);
        if (dist < bestScore) {
          bestScore = dist;
          best = { r, c };
        }
      }
    }
    if (best) return best;

    for (let r = 0; r < this.layout.rows; r++) {
      for (let c = 0; c < this.layout.cols; c++) {
        if (!this.engine.isPlayable(r, c)) continue;
        if (board[r][c]?.kind === 'grand_landmark') return { r, c };
      }
    }
    return { r: 0, c: 0 };
  }

  private resetWaitingGhost(preferNear: Coord | null): void {
    const nextCoord = this.findDefaultWaitingCoord(preferNear);
    this.activeCoord = nextCoord;
    this.lastValidCoord = nextCoord;
    this.refreshPreviewAt(nextCoord);
  }

  private clearCorneredRings(): void {
    this.clearGroup(this.corneredGroup);
    this.corneredRings = [];
  }

  private refreshCorneredRings(): void {
    this.clearCorneredRings();
    if (this.mode !== 'playing') return;
    const cornered = this.engine.getCorneredHazards();
    for (const p of cornered) {
      const wp = this.coordToWorld(p.r, p.c);
      const ring = new THREE.Mesh(this.corneredGeo, this.corneredMat);
      ring.position.set(wp.x, 0.055, wp.z);
      this.corneredGroup.add(ring);
      this.corneredRings.push(ring);
    }
  }

  private clearHighlights(): void {
    for (const hl of this.highlightMeshes.values()) {
      hl.visible = false;
    }
    this.previewMergeKeys.clear();
    this.previewTrapKeys.clear();
    this.previewTargetWorld = null;
  }

  private clearGhost(): void {
    this.clearGroup(this.ghostGroup);
    this.ghostMesh = null;
    this.ghostRenderKey = null;
    this.ghostMaterials = [];
    this.ghostRing = null;
  }

  private ensureGhostMesh(kind: TileKind | 'blueprint' | 'crane', isSuper: boolean): void {
    const key = `${this.city.id}_${kind}_${isSuper ? 1 : 0}`;
    if (this.ghostMesh && this.ghostRenderKey === key) return;
    this.clearGhost();
    this.ghostRenderKey = key;
    const mesh = createTileMesh(this.city.id, kind, isSuper);
    const mats: THREE.MeshLambertMaterial[] = [];
    mesh.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = false;
        obj.receiveShadow = false;
        const m = obj.material;
        if (m instanceof THREE.MeshLambertMaterial) {
          const clone = m.clone();
          clone.transparent = true;
          clone.opacity = 0.62;
          clone.depthWrite = true;
          obj.material = clone;
          mats.push(clone);
        }
      }
    });
    this.ghostMaterials = mats;
    this.ghostMesh = mesh;
    this.ghostGroup.add(mesh);

    const ringGeo = new THREE.RingGeometry(0.56, 0.72, 24);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.78,
      depthWrite: false
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.y = 0.05;
    this.ghostGroup.add(ring);
    this.ghostRing = ring;
  }

  private setGhostVisibleAt(coord: Coord | null, preview: PreviewInfo | null): void {
    if (!coord || preview?.inspectedFeature || (preview && preview.mode === 'grant' && !this.isDragging)) {
      this.ghostGroup.visible = false;
      return;
    }

    const carry = this.engine.getCraneCarry();
    const kind = carry ? carry.kind : this.engine.getCurrentPiece();
    const isSuper = carry ? carry.isSuper : false;
    const wasHidden = !this.ghostGroup.visible;
    this.ensureGhostMesh(kind, isSuper);

    const isValid = preview ? preview.valid : false;
    const opacity = isValid ? (this.isDragging ? 0.8 : 0.64) : 0.34;
    for (const m of this.ghostMaterials) {
      m.opacity = opacity;
    }
    if (this.ghostRing) {
      const rm = this.ghostRing.material as THREE.MeshBasicMaterial;
      rm.color.setHex(
        !isValid
          ? 0xf43f5e
          : preview?.mode === 'crane_drop' || preview?.mode === 'crane_cancel'
            ? 0x38bdf8
            : preview && preview.mergeCoords.length >= 3
              ? 0xfbbf24
              : 0xffffff
      );
      rm.opacity = this.isDragging ? 0.92 : 0.68;
    }

    const pos = this.coordToWorld(coord.r, coord.c);
    this.ghostTargetPos.set(pos.x, 0, pos.z);
    if (wasHidden) {
      const baseY = carry || kind === 'crane' ? 0.55 : this.isDragging ? 0.44 : 0.08;
      this.ghostGroup.position.set(pos.x, baseY, pos.z);
    }
    this.ghostGroup.visible = true;
  }

  private refreshPreviewAt(coord: Coord | null): void {
    this.clearHighlights();
    if (this.mode !== 'playing' || !coord) {
      this.currentPreview = null;
      if (!this.isDragging) {
        this.ghostGroup.visible = false;
      }
      this.callbacks.onPreviewChange(null, null);
      return;
    }

    const preview = this.engine.previewPlacement(coord.r, coord.c);
    this.currentPreview = preview;
    const board = this.engine.getBoard();
    const carry = this.engine.getCraneCarry();

    // Always highlight original pickup slot while carrying a Crane tile
    if (carry) {
      const fromHl = this.highlightMeshes.get(coordKey(carry.from.r, carry.from.c));
      if (fromHl) {
        fromHl.material = this.highlightBaseMats.carry;
        fromHl.visible = true;
      }
    }

    if (!preview.valid) {
      const hl = this.highlightMeshes.get(coordKey(coord.r, coord.c));
      if (hl) {
        hl.material = this.highlightBaseMats.invalid;
        hl.visible = true;
      }
      this.setGhostVisibleAt(coord, preview);
      this.callbacks.onPreviewChange(preview, coord);
      return;
    }

    const modeMat =
      preview.mode === 'crane_pick' || preview.mode === 'crane_cancel'
        ? this.highlightBaseMats.carry
        : preview.mode === 'crane_seal' || preview.mode === 'crane_demolish'
          ? this.highlightBaseMats.crane
          : preview.mode === 'grant'
            ? this.highlightBaseMats.grant
            : this.highlightBaseMats.merge;

    this.previewTargetWorld = this.coordToWorld(coord.r, coord.c);

    if (preview.mergeCoords.length > 0) {
      for (const p of preview.mergeCoords) {
        const key = coordKey(p.r, p.c);
        const hl = this.highlightMeshes.get(key);
        if (hl) {
          hl.material = modeMat;
          hl.visible = true;
        }
        const isSelf = p.r === coord.r && p.c === coord.c;
        if (
          board[p.r]?.[p.c] !== null &&
          (!isSelf || preview.mode === 'crane_seal' || preview.mode === 'grant' || preview.mode === 'blueprint')
        ) {
          this.previewMergeKeys.add(key);
        }
      }
    } else {
      const hl = this.highlightMeshes.get(coordKey(coord.r, coord.c));
      if (hl) {
        hl.material = modeMat;
        hl.visible = true;
      }
    }

    for (const tp of preview.trapsHazards) {
      const key = coordKey(tp.r, tp.c);
      const hl = this.highlightMeshes.get(key);
      if (hl) {
        hl.material = this.highlightBaseMats.trap;
        hl.visible = true;
      }
      this.previewTrapKeys.add(key);
    }

    this.setGhostVisibleAt(coord, preview);
    this.callbacks.onPreviewChange(preview, coord);
  }

  // --- Interaction (Triple Town Press → Drag → Preview → Release) ---
  private pickCoord(clientX: number, clientY: number): Coord | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.camera.updateMatrixWorld();
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.hitPlanes, false);
    if (hits.length === 0) return null;
    const { r, c } = hits[0].object.userData as Coord;
    return { r, c };
  }

  private handleTouchStart = (e: TouchEvent): void => {
    e.preventDefault();
  };

  private handlePointerDown = (e: PointerEvent): void => {
    if (this.mode !== 'playing') return;
    const isTouch = e.pointerType === 'touch' || e.pointerType === 'pen';
    if (isTouch) {
      e.preventDefault();
    } else if (e.button !== 0) {
      return;
    }
    this.audio.unlock();

    try {
      this.renderer.domElement.setPointerCapture(e.pointerId);
    } catch {
      // Ignore capture errors on synthetic pointers
    }
    this.isDragging = true;
    this.dragPointerId = e.pointerId;
    this.dragIsTouch = isTouch;
    this.dragStartClient = { x: e.clientX, y: e.clientY };
    this.dragMovedFar = false;

    const coord = this.pickCoord(e.clientX, e.clientY);
    if (coord) {
      this.activeCoord = coord;
      const preview = this.engine.previewPlacement(coord.r, coord.c);
      if (preview.valid && preview.mode !== 'grant') {
        this.lastValidCoord = coord;
      }
      this.audio.playHover();
      this.refreshPreviewAt(coord);
    }
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (this.mode !== 'playing') return;
    if (this.isDragging) {
      if (e.pointerId !== this.dragPointerId) return;
      if (e.pointerType === 'touch' || e.pointerType === 'pen') {
        e.preventDefault();
      }
      if (!this.dragMovedFar && Math.hypot(e.clientX - this.dragStartClient.x, e.clientY - this.dragStartClient.y) > 10) {
        this.dragMovedFar = true;
      }
      if (this.isPointOverHold(e.clientX, e.clientY)) {
        this.setHoveringHold(true);
        return;
      }
      if (this.isHoveringHold) {
        this.setHoveringHold(false);
      }
      const pickY = this.dragIsTouch && this.dragMovedFar ? e.clientY - 40 : e.clientY;
      const coord = this.pickCoord(e.clientX, pickY);
      const changed =
        (coord?.r ?? -1) !== (this.activeCoord?.r ?? -1) ||
        (coord?.c ?? -1) !== (this.activeCoord?.c ?? -1);
      if (changed) {
        this.activeCoord = coord;
        if (coord) {
          this.audio.playHover();
          this.refreshPreviewAt(coord);
        } else {
          this.ghostGroup.visible = false;
          this.refreshPreviewAt(null);
        }
      }
      return;
    }

    if (e.pointerType === 'mouse') {
      const coord = this.pickCoord(e.clientX, e.clientY);
      if (!coord) return;
      const changed =
        coord.r !== (this.activeCoord?.r ?? -1) ||
        coord.c !== (this.activeCoord?.c ?? -1);
      if (changed) {
        this.activeCoord = coord;
        const preview = this.engine.previewPlacement(coord.r, coord.c);
        if (preview.valid && preview.mode !== 'grant') {
          this.lastValidCoord = coord;
        }
        this.audio.playHover();
        this.refreshPreviewAt(coord);
      }
    }
  };

  private handlePointerUp = (e: PointerEvent): void => {
    if (!this.isDragging || e.pointerId !== this.dragPointerId) return;
    try {
      this.renderer.domElement.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore release errors
    }
    const wasTouchOffset = this.dragIsTouch && this.dragMovedFar;
    const dropOnHold = this.isHoveringHold || this.isPointOverHold(e.clientX, e.clientY);
    this.isDragging = false;
    this.dragPointerId = null;
    this.dragMovedFar = false;
    this.setHoveringHold(false);

    if (this.mode !== 'playing') return;
    if (dropOnHold) {
      this.useHold();
      return;
    }
    const pickY = wasTouchOffset ? e.clientY - 40 : e.clientY;
    const coord = this.pickCoord(e.clientX, pickY) ?? this.activeCoord;
    if (coord) {
      const preview = this.engine.previewPlacement(coord.r, coord.c);
      if (preview.valid) {
        this.executeInteract(coord.r, coord.c);
        return;
      }
      this.audio.playInvalid();
    }

    // Cancelled off-board or over invalid tile: snap faded waiting piece safely back
    const fallback = this.lastValidCoord ?? this.findDefaultWaitingCoord(null);
    this.activeCoord = fallback;
    this.refreshPreviewAt(fallback);
  };

  private handlePointerCancel = (e: PointerEvent): void => {
    if (e.pointerId !== this.dragPointerId) return;
    this.isDragging = false;
    this.dragPointerId = null;
    this.setHoveringHold(false);
    const fallback = this.lastValidCoord ?? this.findDefaultWaitingCoord(null);
    this.activeCoord = fallback;
    this.refreshPreviewAt(fallback);
  };

  private handlePointerLeave = (e: PointerEvent): void => {
    if (this.mode !== 'playing' || e.pointerType !== 'mouse' || this.isDragging) return;
    const fallback = this.lastValidCoord ?? this.findDefaultWaitingCoord(null);
    this.activeCoord = fallback;
    this.refreshPreviewAt(fallback);
  };

  private executeInteract(r: number, c: number): void {
    const prevByCoord = new Map(this.meshByCoord);
    const res = this.engine.interact(r, c);
    if (!res.ok) {
      this.audio.playInvalid();
      return;
    }

    if (res.action === 'crane_pick' || res.action === 'crane_cancel') {
      this.audio.playStore();
      this.syncBoardMeshesInstant();
      this.clearGhost();
      const wp = this.coordToWorld(r, c);
      this.spawnBurst(wp.x, 0.45, wp.z, 0x38bdf8, 10);
      this.emitState();
      this.resetWaitingGhost({ r, c });
      return;
    }

    if (res.action === 'grant' && res.grantCollected && res.at) {
      const isBig = res.grantCollected.isSuper;
      this.audio.playChest(isBig);
      const wp = this.coordToWorld(res.at.r, res.at.c);
      this.spawnBurst(wp.x, 0.7, wp.z, 0xfacc15, isBig ? 26 : 16);
      this.spawnFloatingLabel(
        wp,
        `+${res.grantCollected.points.toLocaleString()}`,
        'super'
      );
      this.callbacks.onCallout(
        'CIVIC GRANT!',
        `+${res.grantCollected.points.toLocaleString()} PTS!`,
        'super'
      );
      this.syncBoardDiff(prevByCoord, res);
      this.refreshCorneredRings();
      this.emitState();
      this.resetWaitingGhost(res.at);
      return;
    }

    this.playTurnAudio(res);
    this.syncBoardDiff(prevByCoord, res);

    if (res.at) {
      const wp = this.coordToWorld(res.at.r, res.at.c);
      if (res.pointsPenalty > 0) {
        this.spawnFloatingLabel(wp, `-${res.pointsPenalty.toLocaleString()}`, 'penalty');
      } else if (res.scoreDelta > 0) {
        this.spawnFloatingLabel(wp, `+${res.scoreDelta.toLocaleString()}`, res.merges.some((m) => m.isSuper) ? 'super' : 'normal');
      }
    }

    const allMerges = [...res.merges, ...res.landmarkMerges];
    const maxChain = allMerges.reduce((m, s) => Math.max(m, s.chainDepth), 0);
    const anySuper = allMerges.some((s) => s.isSuper);
    const highestMerge = allMerges[allMerges.length - 1];

    if (res.trappedHazards.length >= 2) {
      this.cameraShake = Math.max(this.cameraShake, 0.24);
      this.callbacks.onCallout(
        this.city.quips.trap,
        `${res.trappedHazards.length}× Sealed!`,
        'trap'
      );
    } else if (maxChain >= 2) {
      this.cameraShake = Math.max(this.cameraShake, 0.22 + Math.min(0.18, maxChain * 0.05));
      this.callbacks.onCallout(
        this.city.quips.chain,
        highestMerge?.bonusTag ? `Chain ×${maxChain} · ${highestMerge.bonusTag}` : `Chain ×${maxChain}!`,
        'chain'
      );
    } else if (anySuper) {
      this.cameraShake = Math.max(this.cameraShake, 0.18);
      const multStr = this.layout.twist === 'hk_density' ? '2.5× SUPER!' : '2× SUPER!';
      this.callbacks.onCallout(
        this.city.quips.super,
        highestMerge?.bonusTag ? `${multStr} · ${highestMerge.bonusTag}` : multStr,
        'super'
      );
    } else if (
      highestMerge &&
      isBuilding(highestMerge.resultKind) &&
      ['b6', 'b7', 'b8', 'b9'].includes(highestMerge.resultKind)
    ) {
      this.cameraShake = Math.max(this.cameraShake, 0.2);
      this.callbacks.onCallout(
        this.city.quips.highTier,
        this.city.tiles[highestMerge.resultKind].name,
        'super'
      );
    } else if (highestMerge?.bonusTag) {
      this.callbacks.onCallout(
        highestMerge.bonusTag,
        this.city.tiles[highestMerge.resultKind].name,
        'normal'
      );
    }

    const curScore = this.engine.getStats().score;
    if (!this.newBestCelebrated && this.runBestBaseline > 0 && curScore > this.runBestBaseline) {
      this.newBestCelebrated = true;
      this.cameraShake = Math.max(this.cameraShake, 0.22);
      this.spawnBurst(0, 2.2, 0, 0xfacc15, 28);
      this.callbacks.onCallout('NEW BEST!', `${curScore.toLocaleString()} PTS!`, 'super');
    }

    this.refreshCorneredRings();
    this.emitState();

    if (res.gameOver) {
      this.mode = 'gameover';
      this.audio.playGameOver();
      this.clearHighlights();
      this.clearCorneredRings();
      this.clearGhost();
      this.previewPillEl.classList.add('hidden');
      this.nudgeBadgeEl.classList.add('hidden');
      this.callbacks.onPreviewChange(null, null);
      this.callbacks.onGameOver(this.engine.getStats(), this.city);
      return;
    }

    this.clearGhost();
    this.resetWaitingGhost(res.at ?? null);
  }

  private playTurnAudio(res: TurnResult): void {
    if (res.action === 'crane_seal' || res.action === 'crane_demolish') {
      this.audio.playBot();
    } else if (res.merges.length === 0) {
      this.audio.playPlace(res.placedKind ? tierIndex(res.placedKind) : 0);
    }

    if (res.merges.length > 0) {
      const last = res.merges[res.merges.length - 1];
      this.audio.playMerge(tierIndex(last.resultKind), last.chainDepth, last.isSuper);
    }
    if (res.trappedHazards.length > 0) {
      this.audio.playTrap(res.trappedHazards.length);
    } else if (res.hazardMoves.length > 0) {
      if (res.hazardMoves.some((m) => m.kind === 'jumper')) {
        this.audio.playNinjaWarp();
      } else {
        this.audio.playBearMove();
      }
    }
    if (res.landmarkMerges.length > 0) {
      const last = res.landmarkMerges[res.landmarkMerges.length - 1];
      window.setTimeout(() => {
        this.audio.playMerge(tierIndex(last.resultKind), last.chainDepth, last.isSuper);
      }, 160);
    }
  }

  private syncBoardDiff(
    prevByCoord: Map<string, { id: number; group: THREE.Group; kind: TileKind; isSuper: boolean }>,
    res: TurnResult
  ): void {
    const board = this.engine.getBoard();
    const newById = new Map<number, { r: number; c: number; kind: TileKind; isSuper: boolean }>();
    for (let r = 0; r < this.layout.rows; r++) {
      for (let c = 0; c < this.layout.cols; c++) {
        const cell = board[r]?.[c];
        if (cell) newById.set(cell.id, { r, c, kind: cell.kind, isSuper: cell.isSuper });
      }
    }

    const flyTargets = new Map<string, Coord>();
    for (const m of [...res.merges, ...res.landmarkMerges]) {
      for (const fc of m.fromCoords) {
        flyTargets.set(coordKey(fc.r, fc.c), m.to);
      }
    }

    for (const tb of res.trappedHazards) {
      const wp = this.coordToWorld(tb.at.r, tb.at.c);
      this.spawnBurst(wp.x, 0.55, wp.z, 0xfb7185, 14);
    }

    const oldMeshById = new Map<number, { group: THREE.Group; r: number; c: number; kind: TileKind }>();
    for (const [k, entry] of prevByCoord.entries()) {
      const [rs, cs] = k.split(',');
      oldMeshById.set(entry.id, { group: entry.group, r: Number(rs), c: Number(cs), kind: entry.kind });
    }

    for (const [id, old] of oldMeshById.entries()) {
      if (newById.has(id)) continue;
      const key = coordKey(old.r, old.c);
      const mergeDest = flyTargets.get(key);
      if (mergeDest) {
        this.flyAnims.push({
          mesh: old.group,
          from: old.group.position.clone(),
          to: this.coordToWorld(mergeDest.r, mergeDest.c),
          age: 0,
          duration: 0.18
        });
      } else {
        this.tilesGroup.remove(old.group);
        if ((res.action === 'crane_seal' || res.action === 'crane_demolish') && res.at && res.at.r === old.r && res.at.c === old.c) {
          const wp = this.coordToWorld(old.r, old.c);
          this.spawnBurst(wp.x, 0.55, wp.z, 0xf43f5e, 14);
        }
      }
      this.tileMeshes.delete(id);
    }

    const nextByCoord = new Map<string, { id: number; group: THREE.Group; kind: TileKind; isSuper: boolean }>();
    const moveMap = new Map(res.hazardMoves.map((m) => [m.id, m]));

    for (const [id, info] of newById.entries()) {
      const pos = this.coordToWorld(info.r, info.c);
      const existing = oldMeshById.get(id);
      if (existing) {
        const bm = moveMap.get(id);
        if (bm) {
          this.hopAnims.push({
            mesh: existing.group,
            from: this.coordToWorld(bm.from.r, bm.from.c),
            to: pos.clone(),
            age: 0,
            duration: bm.kind === 'jumper' ? 0.24 : 0.2,
            isNinja: bm.kind === 'jumper'
          });
        } else {
          existing.group.position.copy(pos);
        }
        nextByCoord.set(coordKey(info.r, info.c), {
          id,
          group: existing.group,
          kind: info.kind,
          isSuper: info.isSuper
        });
      } else {
        const mesh = createTileMesh(this.city.id, info.kind, info.isSuper);
        mesh.position.set(pos.x, 0.65, pos.z);
        this.tilesGroup.add(mesh);
        this.tileMeshes.set(id, mesh);
        nextByCoord.set(coordKey(info.r, info.c), {
          id,
          group: mesh,
          kind: info.kind,
          isSuper: info.isSuper
        });
        const isMergedTarget =
          res.merges.some((m) => m.to.r === info.r && m.to.c === info.c) ||
          res.landmarkMerges.some((m) => m.to.r === info.r && m.to.c === info.c);
        this.popAnims.push({
          mesh,
          age: 0,
          duration: isMergedTarget ? 0.28 : 0.2,
          fromY: isMergedTarget ? 0.35 : 0.72
        });
        if (isMergedTarget) {
          const swatch = new THREE.Color(this.city.tiles[info.kind].swatch).getHex();
          this.spawnBurst(pos.x, 0.65, pos.z, info.isSuper ? 0xfacc15 : swatch, info.isSuper ? 22 : 12);
        } else {
          this.spawnBurst(pos.x, 0.16, pos.z, 0xe2e8f0, 5);
        }
      }
    }

    this.meshByCoord = nextByCoord;
  }

  private spawnBurst(x: number, y: number, z: number, color: number, count: number): void {
    const mat = new THREE.MeshLambertMaterial({ color });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(this.particleGeo, mat);
      const a = Math.random() * Math.PI * 2;
      const spd = 1.6 + Math.random() * 2.8;
      m.position.set(x, y, z);
      this.fxGroup.add(m);
      this.particles.push({
        mesh: m,
        vel: new THREE.Vector3(Math.cos(a) * spd, 2.8 + Math.random() * 3.0, Math.sin(a) * spd),
        life: 0,
        maxLife: 0.42 + Math.random() * 0.25,
        gravity: 11.5
      });
    }
  }

  private spawnFloatingLabel(
    worldPos: THREE.Vector3,
    text: string,
    variant: 'normal' | 'super' | 'penalty'
  ): void {
    const el = document.createElement('div');
    el.className = `world-float float-${variant}`;
    el.textContent = text;
    this.overlayEl.appendChild(el);
    this.floatingLabels.push({
      el,
      worldPos: worldPos.clone().add(new THREE.Vector3(0, 1.35, 0)),
      age: 0,
      maxAge: 0.95
    });
  }

  private clearFloatingLabels(): void {
    for (const fl of this.floatingLabels) {
      fl.el.remove();
    }
    this.floatingLabels = [];
  }

  private clearGroup(group: THREE.Group): void {
    while (group.children.length > 0) {
      group.remove(group.children[0]);
    }
  }

  private emitState(): void {
    this.callbacks.onStateChange(
      this.engine.getStats(),
      this.engine.getCurrentPiece(),
      this.engine.getHeldPiece(),
      this.city,
      {
        mode: this.mode,
        canUndo: this.canUndo(),
        craneCarry: this.engine.getCraneCarry(),
        hoveringHold: this.isHoveringHold
      }
    );
  }

  // --- Camera & Loop ---
  private updateCameraTransform(dt: number): void {
    if (this.mode === 'attract' || (this.mode === 'gameover' && this.viewTownMode)) {
      this.targetAngle = BASE_CAMERA_ANGLE + Math.sin(this.simTime * 0.4) * 0.34;
    }
    const diff = this.targetAngle - this.cameraAngle;
    this.cameraAngle += diff * Math.min(1, dt * 8.5 + (dt === 0 ? 1 : 0));

    this.cameraShake = Math.max(0, this.cameraShake - dt * 1.4);
    const sx = this.cameraShake > 0 ? (Math.random() - 0.5) * this.cameraShake * 0.7 : 0;
    const sy = this.cameraShake > 0 ? (Math.random() - 0.5) * this.cameraShake * 0.7 : 0;

    const horiz = this.cameraDistance * Math.cos(CAMERA_PITCH);
    const vert = this.cameraDistance * Math.sin(CAMERA_PITCH);
    const x = Math.cos(this.cameraAngle) * horiz + sx;
    const z = this.lookTargetZ + Math.sin(this.cameraAngle) * horiz;
    const y = this.lookTargetY + vert + sy;
    this.camera.position.set(x, y, z);
    this.camera.lookAt(sx * 0.35, this.lookTargetY, this.lookTargetZ);
  }

  private handleResize = (): void => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h);

    const aspect = w / h;
    const vFov = (CAMERA_FOV * Math.PI) / 180;
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * aspect);
    const padHalfW = (this.layout.cols * TILE_PITCH) / 2 + 0.6;
    const padHalfH = (this.layout.rows * TILE_PITCH) / 2 + (aspect > 1.15 ? 2.25 : 1.65);
    this.cameraDistance = Math.max(
      padHalfW / Math.tan(hFov / 2),
      padHalfH / Math.tan(vFov / 2)
    );
    this.lookTargetZ = aspect > 1.15 ? 0.65 : 0.4;
    this.camera.aspect = aspect;
    this.camera.far = this.cameraDistance + 95;
    this.camera.updateProjectionMatrix();
    this.scene.fog = new THREE.Fog(
      this.city.fogColor,
      this.cameraDistance + 11,
      this.cameraDistance + 48
    );
    this.updateCameraTransform(0);
  };

  private loop = (ts: number): void => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.loop);

    const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastFrameTs) / 1000));
    this.lastFrameTs = ts;
    this.simTime += dt;

    this.updateCameraTransform(dt);
    this.updateSurround?.(this.simTime, dt);

    // Subtle idle animations on floating pinnacles, characters, tails, wings, orbs & Super halos!
    for (const mesh of this.tileMeshes.values()) {
      const fp = mesh.userData.floatPivot as THREE.Object3D | undefined;
      if (fp) {
        fp.position.y = 0.34 + Math.sin(this.simTime * 2.1 + mesh.position.x * 0.7) * 0.08;
      }
      const ap = mesh.userData.animPivot as THREE.Object3D | undefined;
      if (ap) {
        ap.position.y = Math.abs(Math.sin(this.simTime * 3.1 + mesh.position.z * 0.9)) * 0.07;
      }
      const tail = mesh.userData.tailPivot as THREE.Object3D | undefined;
      if (tail) {
        tail.rotation.y = Math.sin(this.simTime * 5.2 + mesh.position.x) * 0.28;
      }
      const orbit = mesh.userData.orbitProp as THREE.Object3D | undefined;
      if (orbit) {
        orbit.rotation.y += dt * 1.9;
      }
      const wingL = mesh.userData.wingL as THREE.Object3D | undefined;
      const wingR = mesh.userData.wingR as THREE.Object3D | undefined;
      if (wingL && wingR) {
        const flap = Math.sin(this.simTime * 11 + mesh.position.z) * 0.22;
        wingL.rotation.z = flap;
        wingR.rotation.z = -flap;
      }
      const halo = mesh.userData.superHalo as THREE.Object3D | undefined;
      if (halo) {
        halo.rotation.y += dt * 1.4;
      }
    }

    if (this.corneredRings.length > 0) {
      const cs = 0.96 + Math.sin(this.simTime * 8) * 0.08;
      this.corneredMat.opacity = 0.55 + Math.sin(this.simTime * 8) * 0.3;
      for (const r of this.corneredRings) {
        r.scale.setScalar(cs);
      }
    }

    if (this.ghostGroup.visible) {
      const lerpAlpha = Math.min(1, dt * 28);
      this.ghostGroup.position.x += (this.ghostTargetPos.x - this.ghostGroup.position.x) * lerpAlpha;
      this.ghostGroup.position.z += (this.ghostTargetPos.z - this.ghostGroup.position.z) * lerpAlpha;
      const isElevated = this.engine.getCraneCarry() !== null || this.engine.getCurrentPiece() === 'crane';
      const targetY = this.isDragging
        ? (isElevated ? 0.7 : 0.44) + Math.sin(this.simTime * 5.0) * 0.05
        : (isElevated ? 0.38 : 0.08) + Math.sin(this.simTime * 3.2) * 0.05;
      this.ghostGroup.position.y += (targetY - this.ghostGroup.position.y) * Math.min(1, dt * 20);
      const targetScale = this.isDragging ? 1.08 : 1.0;
      const curScale = this.ghostGroup.scale.x + (targetScale - this.ghostGroup.scale.x) * Math.min(1, dt * 20);
      this.ghostGroup.scale.setScalar(curScale);
      if (this.ghostRing) {
        const rs = 0.94 + Math.sin(this.simTime * 6.5) * 0.06;
        this.ghostRing.scale.setScalar(rs);
      }
    }

    // Classic Triple Town animated preview on affected neighbors (bounce + pull toward target / trap shiver)
    if (this.mode === 'playing') {
      const busyMeshes = new Set<THREE.Object3D>();
      for (const p of this.popAnims) busyMeshes.add(p.mesh);
      for (const f of this.flyAnims) busyMeshes.add(f.mesh);
      for (const h of this.hopAnims) busyMeshes.add(h.mesh);

      const bounceWave = Math.abs(Math.sin(this.simTime * 7.5));
      for (const [key, entry] of this.meshByCoord.entries()) {
        if (busyMeshes.has(entry.group)) continue;
        const [rs, cs] = key.split(',');
        const base = this.coordToWorld(Number(rs), Number(cs));
        if (this.previewMergeKeys.has(key) && this.previewTargetWorld) {
          const pull = 0.08 + bounceWave * 0.1;
          entry.group.position.set(
            base.x + (this.previewTargetWorld.x - base.x) * pull,
            bounceWave * 0.24,
            base.z + (this.previewTargetWorld.z - base.z) * pull
          );
          entry.group.scale.setScalar(1.0 + Math.sin(this.simTime * 7.5) * 0.07);
        } else if (this.previewTrapKeys.has(key)) {
          entry.group.position.set(base.x + Math.sin(this.simTime * 28) * 0.07, 0, base.z);
          entry.group.scale.setScalar(1);
        } else {
          entry.group.position.set(base.x, 0, base.z);
          entry.group.scale.setScalar(1);
        }
      }
    }

    // Pop-in animations
    for (let i = this.popAnims.length - 1; i >= 0; i--) {
      const p = this.popAnims[i];
      p.age += dt;
      const t = Math.min(1, p.age / p.duration);
      const easeOutBack = 1 + 2.1 * Math.pow(t - 1, 3) + 1.1 * Math.pow(t - 1, 2);
      const yTarget = 0;
      p.mesh.position.y = p.fromY + (yTarget - p.fromY) * Math.min(1, t * 1.3);
      const baseScale = 1.0;
      p.mesh.scale.setScalar(baseScale * Math.max(0.2, easeOutBack));
      if (t >= 1) {
        p.mesh.position.y = yTarget;
        p.mesh.scale.setScalar(baseScale);
        this.popAnims.splice(i, 1);
      }
    }

    // Fly-in merge consume animations
    for (let i = this.flyAnims.length - 1; i >= 0; i--) {
      const f = this.flyAnims[i];
      f.age += dt;
      const t = Math.min(1, f.age / f.duration);
      f.mesh.position.lerpVectors(f.from, f.to, t);
      f.mesh.position.y += Math.sin(t * Math.PI) * 0.45;
      f.mesh.scale.setScalar(Math.max(0.01, 1 - t * 0.92));
      if (t >= 1) {
        this.tilesGroup.remove(f.mesh);
        this.flyAnims.splice(i, 1);
      }
    }

    // Bear hop & Ninja warp animations
    for (let i = this.hopAnims.length - 1; i >= 0; i--) {
      const h = this.hopAnims[i];
      h.age += dt;
      const t = Math.min(1, h.age / h.duration);
      if (h.isNinja) {
        if (t < 0.5) {
          h.mesh.position.copy(h.from);
          h.mesh.scale.setScalar(Math.max(0.05, 1 - t * 2));
        } else {
          h.mesh.position.copy(h.to);
          h.mesh.scale.setScalar(Math.min(1, (t - 0.5) * 2));
        }
      } else {
        h.mesh.position.lerpVectors(h.from, h.to, t);
        h.mesh.position.y = Math.sin(t * Math.PI) * 0.6;
      }
      if (t >= 1) {
        h.mesh.position.copy(h.to);
        h.mesh.scale.setScalar(1);
        this.hopAnims.splice(i, 1);
      }
    }

    // Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life += dt;
      pt.vel.y -= pt.gravity * dt;
      pt.mesh.position.addScaledVector(pt.vel, dt);
      pt.mesh.rotation.x += dt * 4;
      pt.mesh.rotation.z += dt * 3;
      const s = Math.max(0.01, 1 - pt.life / pt.maxLife);
      pt.mesh.scale.setScalar(s);
      if (pt.life >= pt.maxLife) {
        this.fxGroup.remove(pt.mesh);
        this.particles.splice(i, 1);
      }
    }

    // Ambient city motes
    for (const m of this.motes) {
      m.mesh.position.y += m.speedY * dt;
      m.mesh.position.x = m.baseX + Math.sin(this.simTime * 0.9 + m.phase) * 0.45 + m.driftX * Math.sin(this.simTime * 0.4);
      m.mesh.position.z = m.baseZ + Math.cos(this.simTime * 0.7 + m.phase) * 0.35;
      if (m.mesh.position.y < m.minY) m.mesh.position.y = m.maxY;
      if (m.mesh.position.y > m.maxY) m.mesh.position.y = m.minY;
    }

    // Highlight pulse + pulsing previewed merge meshes
    const pulseOpacity = 0.56 + Math.sin(this.simTime * 6.5) * 0.08;
    this.highlightBaseMats.merge.opacity = pulseOpacity;
    this.highlightBaseMats.trap.opacity = pulseOpacity + 0.06;

    // Project floating labels
    const cw = this.container.clientWidth || window.innerWidth;
    const ch = this.container.clientHeight || window.innerHeight;
    for (let i = this.floatingLabels.length - 1; i >= 0; i--) {
      const fl = this.floatingLabels[i];
      fl.age += dt;
      const t = fl.age / fl.maxAge;
      this.tmpVec.copy(fl.worldPos);
      this.tmpVec.y += t * 1.15;
      this.tmpVec.project(this.camera);
      const sx = (this.tmpVec.x * 0.5 + 0.5) * cw;
      const sy = (-this.tmpVec.y * 0.5 + 0.5) * ch;
      fl.el.style.transform = `translate(${sx}px, ${sy}px) translate(-50%, -50%) scale(${t < 0.18 ? 0.7 + (t / 0.18) * 0.45 : 1})`;
      fl.el.style.opacity = t > 0.65 ? String(Math.max(0, 1 - (t - 0.65) / 0.35)) : '1';
      if (t >= 1) {
        fl.el.remove();
        this.floatingLabels.splice(i, 1);
      }
    }

    // World-projected Floating Merge/Seal/Crane/Grant Pill + First-Run Nudge
    if (this.mode === 'playing') {
      const p = this.currentPreview;
      if (this.activeCoord && p && (p.valid || p.inspectedFeature) && this.shouldShowBoardPill(p)) {
        const wp = this.coordToWorld(this.activeCoord.r, this.activeCoord.c);
        this.tmpVec.set(wp.x, this.isDragging ? 1.85 : 1.55, wp.z).project(this.camera);
        const px = (this.tmpVec.x * 0.5 + 0.5) * cw;
        const py = (-this.tmpVec.y * 0.5 + 0.5) * ch;
        this.previewPillEl.textContent = this.formatBoardPillText(p);
        this.previewPillEl.className = `board-preview-pill${
          p.inspectedFeature
            ? ' is-feature'
            : p.trapsHazards.length > 0
              ? ' is-trap'
              : p.isSuper || p.chainCount > 1
                ? ' is-super'
                : ''
        }`;
        this.previewPillEl.style.transform = `translate(${px}px, ${py}px) translate(-50%, -100%)`;
        this.nudgeBadgeEl.classList.add('hidden');
      } else {
        this.previewPillEl.classList.add('hidden');
        if (this.engine.getStats().turns < 2 && !this.isDragging && this.activeCoord) {
          const wp = this.coordToWorld(this.activeCoord.r, this.activeCoord.c);
          this.tmpVec.set(wp.x, 1.35, wp.z).project(this.camera);
          this.nudgeBadgeEl.style.transform = `translate(${(this.tmpVec.x * 0.5 + 0.5) * cw}px, ${(-this.tmpVec.y * 0.5 + 0.5) * ch}px) translate(-50%, -100%)`;
          this.nudgeBadgeEl.classList.remove('hidden');
        } else {
          this.nudgeBadgeEl.classList.add('hidden');
        }
      }
    } else {
      this.previewPillEl.classList.add('hidden');
      this.nudgeBadgeEl.classList.add('hidden');
    }

    this.renderer.render(this.scene, this.camera);
  };

  private shouldShowBoardPill(p: PreviewInfo): boolean {
    return (
      Boolean(p.inspectedFeature) ||
      p.mergeCoords.length >= 3 ||
      p.trapsHazards.length > 0 ||
      p.mode === 'grant' ||
      p.mode === 'blueprint' ||
      p.mode === 'crane_pick' ||
      p.mode === 'crane_drop' ||
      p.mode === 'crane_cancel' ||
      p.mode === 'crane_seal'
    );
  }

  private formatBoardPillText(p: PreviewInfo): string {
    if (p.inspectedFeature) {
      if (p.inspectedFeature === 'water') return '🌊 Koi Pond · Merge beside +35%';
      if (p.inspectedFeature === 'harbor') return '⚓ Harbor Water · Non-buildable';
      if (p.inspectedFeature === 'subway') return '🚇 Shinjuku Station · Merge beside +40%';
      return '🌳 Central Park · Merge beside +25%';
    }
    if (p.mode === 'grant') {
      return `🏛 ${p.label.match(/\+[\d,]+/)?.[0] ?? '+20k'}`;
    }
    if (p.mode === 'crane_cancel') {
      return '↩ Keep Crane';
    }
    if (p.mode === 'crane_pick') {
      return '🏗 Lift & Move';
    }
    if (p.mode === 'crane_drop' && p.mergeCoords.length < 3 && p.trapsHazards.length === 0) {
      return '📦 Drop Here';
    }
    if (p.trapsHazards.length > 0 && p.mergeCoords.length < 3) {
      return `⛩ SEAL ×${p.trapsHazards.length}!`;
    }
    if (p.resultingKind) {
      const m = this.city.tiles[p.resultingKind];
      const tag = p.bonusTag ? ` · ${p.bonusTag}` : '';
      if (p.chainCount > 1) return `🔥 ×${p.chainCount} → ${m.shortName}${tag}`;
      if (p.isSuper) return `⭐ SUPER ${m.shortName}${tag}`;
      return `${m.icon} → ${m.shortName}${tag}`;
    }
    return p.label;
  }
}
