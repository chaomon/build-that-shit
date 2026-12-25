import * as THREE from 'three';
import type { CityConfig } from '../types';
import { addBox } from './primitives';

export type SurroundUpdater = (simTime: number, dt: number) => void;

type SurroundBoxOpts = {
  emissive?: number;
  emissiveIntensity?: number;
};

/** Helper to place non-shadow-casting background boxes for crisp 60fps mobile perf. */
function addBgBox(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  color: number,
  opts?: SurroundBoxOpts
): THREE.Mesh {
  return addBox(parent, w, h, d, x, y, z, color, {
    castShadow: false,
    receiveShadow: false,
    emissive: opts?.emissive,
    emissiveIntensity: opts?.emissiveIntensity
  });
}

/** Deterministic PRNG so each city's surrounding scenery is identical and balanced every load. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Returns position and tangent heading along a square loop of half-extents (halfW, halfD).
 * Movers that share a loop MUST share the same `speed` and `dir` so spacing never shrinks.
 */
function sampleRectLoop(
  progress: number,
  halfW: number,
  halfD: number
): { x: number; z: number; yaw: number } {
  const w = halfW * 2;
  const d = halfD * 2;
  const perim = 2 * (w + d);
  let s = (((progress % 1) + 1) % 1) * perim;

  if (s < w) {
    // Bottom edge: left -> right
    return { x: -halfW + s, z: halfD, yaw: 0 };
  }
  s -= w;
  if (s < d) {
    // Right edge: bottom -> top
    return { x: halfW, z: halfD - s, yaw: Math.PI / 2 };
  }
  s -= d;
  if (s < w) {
    // Top edge: right -> left
    return { x: halfW - s, z: -halfD, yaw: Math.PI };
  }
  s -= w;
  // Left edge: top -> bottom
  return { x: -halfW, z: -halfD + s, yaw: -Math.PI / 2 };
}

function buildSoftPlane(w: number, d: number, y: number, color: number): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(w, d);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({ color, depthWrite: true });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = y;
  mesh.receiveShadow = false;
  mesh.castShadow = false;
  return mesh;
}

function addSoftTreeCluster(
  parent: THREE.Object3D,
  x: number,
  z: number,
  baseY: number,
  leafColors: number[],
  trunkColor: number,
  scale: number,
  rng: () => number
): void {
  const h = (0.7 + rng() * 0.55) * scale;
  addBgBox(parent, 0.2 * scale, h, 0.2 * scale, x, baseY + h / 2, z, trunkColor);
  const c1 = leafColors[Math.floor(rng() * leafColors.length)];
  const c2 = leafColors[Math.floor(rng() * leafColors.length)];
  addBgBox(parent, 1.18 * scale, 0.52 * scale, 1.12 * scale, x, baseY + h + 0.14 * scale, z, c1);
  addBgBox(
    parent,
    0.78 * scale,
    0.42 * scale,
    0.76 * scale,
    x + (rng() - 0.5) * 0.16 * scale,
    baseY + h + 0.48 * scale,
    z + (rng() - 0.5) * 0.16 * scale,
    c2
  );
}

function addBgLantern(parent: THREE.Object3D, x: number, y: number, z: number, glowCol = 0xffe4a0): void {
  addBgBox(parent, 0.26, 0.08, 0.26, x, y + 0.04, z, 0xa8a296);
  addBgBox(parent, 0.12, 0.34, 0.12, x, y + 0.24, z, 0x9c9588);
  addBgBox(parent, 0.2, 0.18, 0.2, x, y + 0.48, z, glowCol, {
    emissive: glowCol,
    emissiveIntensity: 0.42
  });
  addBgBox(parent, 0.32, 0.08, 0.32, x, y + 0.61, z, 0x8f887b);
}

type LaneMover = {
  group: THREE.Group;
  phase: number;
  bobAmp?: number;
  bobFreq?: number;
  tail?: THREE.Mesh;
  wake?: THREE.Mesh;
};

type TrafficLane = {
  halfW: number;
  halfD: number;
  speed: number; // Strictly identical for every mover in this lane -> zero rear-ends!
  dir: 1 | -1;
  movers: LaneMover[];
};

function updateLanes(lanes: TrafficLane[], baseY: number, simTime: number): void {
  for (const lane of lanes) {
    const baseProg = simTime * lane.speed * lane.dir;
    for (const m of lane.movers) {
      const progress = baseProg + m.phase;
      const p = sampleRectLoop(progress, lane.halfW, lane.halfD);
      m.group.position.x = p.x;
      m.group.position.z = p.z;
      m.group.rotation.y = p.yaw + (lane.dir === 1 ? 0 : Math.PI);
      if (m.bobAmp && m.bobFreq) {
        m.group.position.y = baseY + 0.03 + Math.sin(simTime * m.bobFreq + m.phase * 18) * m.bobAmp;
      }
      if (m.tail) {
        m.tail.rotation.y = Math.sin(simTime * 5.2 + m.phase * 25) * 0.34;
      }
      if (m.wake) {
        m.wake.scale.x = 0.85 + Math.sin(simTime * 4.5 + m.phase * 25) * 0.14;
      }
    }
  }
}

function buildKyotoSurround(root: THREE.Group, half: number): SurroundUpdater {
  const rng = mulberry32(101);
  const baseY = -1.16;

  // Vast muted sage garden ground blending cleanly into warm cream fog
  root.add(buildSoftPlane(120, 120, baseY - 0.04, 0xb8bfa2));

  // Calm jade moat encircling the board island (wide enough for 2 clean koi lanes)
  const moatInner = half + 1.55; // ~6.5
  const moatOuter = half + 4.15; // ~9.1
  const moatSpan = moatOuter * 2;
  const moatWidth = moatOuter - moatInner; // 2.6
  const moatMid = (moatInner + moatOuter) / 2; // ~7.8
  const waterY = baseY - 0.005; // top at baseY + 0.025 (strictly below gravel apron top!)
  const waterCol = 0x73a8a3;
  addBgBox(root, moatSpan, 0.06, moatWidth, 0, waterY, moatMid, waterCol);
  addBgBox(root, moatSpan, 0.06, moatWidth, 0, waterY, -moatMid, waterCol);
  addBgBox(root, moatWidth, 0.06, moatSpan - moatWidth * 2, moatMid, waterY, 0, waterCol);
  addBgBox(root, moatWidth, 0.06, moatSpan - moatWidth * 2, -moatMid, waterY, 0, waterCol);

  // Subtle pale stone retaining wall (shortened east/west bars so corners never overlap/z-fight)
  const stoneCol = 0xc5bca9;
  addBgBox(root, moatSpan + 0.56, 0.1, 0.26, 0, baseY + 0.035, moatOuter + 0.13, stoneCol);
  addBgBox(root, moatSpan + 0.56, 0.1, 0.26, 0, baseY + 0.035, -moatOuter - 0.13, stoneCol);
  addBgBox(root, 0.26, 0.1, moatSpan, moatOuter + 0.13, baseY + 0.035, 0, stoneCol);
  addBgBox(root, 0.26, 0.1, moatSpan, -moatOuter - 0.13, baseY + 0.035, 0, stoneCol);

  // Karesansui (raked Zen gravel) courtyard apron strictly above water level with non-coplanar ridges
  addBgBox(root, moatInner * 2, 0.06, moatInner * 2, 0, baseY + 0.025, 0, 0xddd1b8);
  for (let i = -3; i <= 3; i++) {
    const off = i * 1.9;
    addBgBox(root, 0.1, 0.02, moatInner * 2 - 0.2, off, baseY + 0.06, 0, 0xd0c3a8);
    addBgBox(root, moatInner * 2 - 0.2, 0.024, 0.1, 0, baseY + 0.066, off, 0xd0c3a8);
  }
  // Tiny mossy garden boulders sitting in the raked gravel corners
  for (const [rx, rz] of [
    [-moatInner + 0.55, -moatInner + 0.55],
    [moatInner - 0.55, -moatInner + 0.55],
    [-moatInner + 0.55, moatInner - 0.55],
    [moatInner - 0.55, moatInner - 0.55]
  ]) {
    addBgBox(root, 0.55, 0.22, 0.45, rx, baseY + 0.12, rz, 0x9b968a);
    addBgBox(root, 0.36, 0.12, 0.32, rx + 0.12, baseY + 0.09, rz + 0.12, 0x8ea37a);
  }

  // Shallow jade stream linking Kyoto's indented Koi Pond straight out to the surrounding west moat
  addBgBox(root, moatInner - half + 0.16, 0.04, 1.72, -(half + moatInner) / 2, baseY + 0.07, 0, waterCol);
  // Subtle pale stone banks along the connecting garden stream
  addBgBox(root, moatInner - half + 0.06, 0.08, 0.16, -(half + moatInner) / 2, baseY + 0.09, -0.92, stoneCol);
  addBgBox(root, moatInner - half + 0.06, 0.08, 0.16, -(half + moatInner) / 2, baseY + 0.09, 0.92, stoneCol);

  // Arched wooden footbridges with stone lantern pairs on left & back-right
  const addFootbridge = (bx: number, bz: number, rotateY: number) => {
    const g = new THREE.Group();
    g.position.set(bx, baseY + 0.22, bz);
    g.rotation.y = rotateY;
    // Bridge deck raised slightly above koi lane so fish swim cleanly underneath!
    addBgBox(g, 1.32, 0.12, 2.75, 0, 0.16, 0, 0xb89c82);
    addBgBox(g, 1.32, 0.1, 0.65, 0, 0.06, -1.35, 0xad9178);
    addBgBox(g, 1.32, 0.1, 0.65, 0, 0.06, 1.35, 0xad9178);
    addBgBox(g, 0.1, 0.28, 2.8, -0.58, 0.32, 0, 0xb96a57);
    addBgBox(g, 0.1, 0.28, 2.8, 0.58, 0.32, 0, 0xb96a57);
    for (const pz of [-1.15, -0.38, 0.38, 1.15]) {
      addBgBox(g, 0.14, 0.38, 0.14, -0.58, 0.3, pz, 0x9e5443);
      addBgBox(g, 0.14, 0.38, 0.14, 0.58, 0.3, pz, 0x9e5443);
    }
    root.add(g);
  };
  addFootbridge(-moatMid, 1.2, Math.PI / 2);
  addFootbridge(1.8, -moatMid, 0);

  // Flanking stone lanterns at the bridge approaches
  addBgLantern(root, -moatOuter - 0.65, baseY, 0.15);
  addBgLantern(root, -moatOuter - 0.65, baseY, 2.25);
  addBgLantern(root, 0.75, baseY, -moatOuter - 0.65);
  addBgLantern(root, 2.85, baseY, -moatOuter - 0.65);

  // Stepping-stone garden paths leading from each bridge toward the outer scenery
  for (let i = 1; i <= 6; i++) {
    addBgBox(
      root,
      0.56,
      0.06,
      0.52,
      -moatOuter - 0.65 - i * 0.88,
      baseY + 0.02,
      1.2 + Math.sin(i * 0.8) * 0.35,
      0xc7beaa
    );
    addBgBox(
      root,
      0.52,
      0.06,
      0.56,
      1.8 + Math.sin(i * 0.75) * 0.4,
      baseY + 0.02,
      -moatOuter - 0.65 - i * 0.88,
      0xc7beaa
    );
  }

  // Soft muted vermilion Torii gate framing the north stepping-stone path
  const toriiX = 1.95;
  const toriiZ = -moatOuter - 3.6;
  addBgBox(root, 0.22, 1.75, 0.22, toriiX - 0.82, baseY + 0.87, toriiZ, 0xb85e4d);
  addBgBox(root, 0.22, 1.75, 0.22, toriiX + 0.82, baseY + 0.87, toriiZ, 0xb85e4d);
  addBgBox(root, 2.08, 0.16, 0.28, toriiX, baseY + 1.48, toriiZ, 0xb85e4d);
  addBgBox(root, 2.38, 0.2, 0.36, toriiX, baseY + 1.78, toriiZ, 0x994a3c);
  addBgBox(root, 2.48, 0.1, 0.4, toriiX, baseY + 1.92, toriiZ, 0x5c5349);

  // Small muted wooden Tea Pavilion tucked on the west flank overlooking the moat
  const pavX = -moatOuter - 3.9;
  const pavZ = -2.2;
  addBgBox(root, 2.5, 0.22, 2.2, pavX, baseY + 0.11, pavZ, 0x9e8c77);
  addBgBox(root, 1.9, 1.05, 1.65, pavX, baseY + 0.74, pavZ, 0xd4c6ae);
  addBgBox(root, 0.48, 0.62, 0.08, pavX, baseY + 0.62, pavZ + 0.84, 0xf2dfb8, {
    emissive: 0xffe4a0,
    emissiveIntensity: 0.25
  });
  addBgBox(root, 2.95, 0.28, 2.65, pavX, baseY + 1.38, pavZ, 0x6b675c);
  addBgBox(root, 2.1, 0.26, 1.85, pavX, baseY + 1.62, pavZ, 0x5e5a50);

  // Small traditional courtyard house cluster on the east flank
  const hutX = moatOuter + 3.6;
  const hutZ = 2.1;
  addBgBox(root, 2.2, 0.95, 2.0, hutX, baseY + 0.48, hutZ, 0xc9b9a3);
  addBgBox(root, 2.65, 0.26, 2.45, hutX, baseY + 1.05, hutZ, 0x646158);
  addBgBox(root, 1.8, 0.22, 1.6, hutX, baseY + 1.26, hutZ, 0x58554c);
  addBgBox(root, 1.5, 0.78, 1.4, hutX + 1.6, baseY + 0.39, hutZ - 1.35, 0xc4b59e);
  addBgBox(root, 1.85, 0.22, 1.75, hutX + 1.6, baseY + 0.88, hutZ - 1.35, 0x646158);

  // Gentle mossy garden mounds around all 4 outer sides
  const hillCols = [0x9fae8a, 0xa8b694, 0x94a47e];
  const hillSpots: Array<[number, number, number, number, number]> = [
    [-13.5, -9.8, 5.6, 1.25, 4.8],
    [13.4, -9.2, 6.2, 1.35, 5.0],
    [-14.2, 5.8, 5.0, 1.05, 5.4],
    [13.6, 7.2, 5.4, 1.15, 5.0],
    [-5.5, -14.0, 6.8, 1.25, 4.4],
    [6.8, -14.5, 6.0, 1.1, 4.2],
    [-8.6, 13.4, 5.0, 0.95, 4.0],
    [9.2, 13.2, 5.6, 1.05, 4.4]
  ];
  for (const [hx, hz, hw, hh, hd] of hillSpots) {
    const col = hillCols[Math.floor(rng() * hillCols.length)];
    addBgBox(root, hw, hh, hd, hx, baseY + hh / 2 - 0.1, hz, col);
    addBgBox(root, hw * 0.62, hh * 0.55, hd * 0.62, hx + (rng() - 0.5) * 0.6, baseY + hh * 0.9, hz, col);
  }

  // Soft muted sakura & bamboo trees scattered cleanly outside the moat & paths
  const sakuraPalette = [0xebc4d2, 0xe2b1c2, 0xf2dae3];
  const bambooPalette = [0x88a982, 0x7a9c75, 0x96b38f];
  for (let i = 0; i < 42; i++) {
    const angle = (i / 42) * Math.PI * 2 + (rng() - 0.5) * 0.14;
    const dist = moatOuter + 2.0 + rng() * 9.5;
    const tx = Math.cos(angle) * dist;
    const tz = Math.sin(angle) * dist;
    if (Math.abs(tx) < moatOuter + 1.0 && Math.abs(tz) < moatOuter + 1.0) continue;
    // Keep clear of tea pavilion, hut, and torii path
    if (Math.hypot(tx - pavX, tz - pavZ) < 2.8) continue;
    if (Math.hypot(tx - hutX, tz - hutZ) < 2.9) continue;
    if (Math.abs(tx - toriiX) < 1.9 && tz < -moatOuter && tz > toriiZ - 1.6) continue;
    if (tx < -moatOuter && Math.abs(tz - 1.2) < 1.4) continue;

    if (rng() < 0.44) {
      addSoftTreeCluster(root, tx, tz, baseY, sakuraPalette, 0x8a7263, 0.85 + rng() * 0.45, rng);
    } else {
      const count = 2 + Math.floor(rng() * 3);
      for (let b = 0; b < count; b++) {
        const bh = 1.0 + rng() * 1.2;
        const bx = tx + (rng() - 0.5) * 0.7;
        const bz = tz + (rng() - 0.5) * 0.7;
        const col = bambooPalette[Math.floor(rng() * bambooPalette.length)];
        addBgBox(root, 0.12, bh, 0.12, bx, baseY + bh / 2, bz, 0x6f8f69);
        addBgBox(root, 0.54, 0.28, 0.54, bx, baseY + bh + 0.06, bz, col);
      }
    }
  }

  // Decorative lily pads & corner reeds tucked along the moat edges (clear of koi lanes)
  const corners = [
    [-moatOuter + 0.45, -moatOuter + 0.45],
    [moatOuter - 0.45, -moatOuter + 0.45],
    [-moatOuter + 0.45, moatOuter - 0.45],
    [moatOuter - 0.45, moatOuter - 0.45]
  ];
  for (const [cx, cz] of corners) {
    addBgBox(root, 0.48, 0.04, 0.44, cx, waterY + 0.045, cz, 0x63916e);
    addBgBox(root, 0.18, 0.09, 0.18, cx + 0.04, waterY + 0.09, cz, 0xf2c6d4);
    addBgBox(root, 0.08, 0.36, 0.08, cx - 0.24, waterY + 0.16, cz + 0.16, 0x5c8a62);
    addBgBox(root, 0.08, 0.28, 0.08, cx - 0.14, waterY + 0.12, cz + 0.24, 0x6c9c70);
  }

  // 2 strictly separated koi lanes (width=0.20, lane separation = 1.24 units -> zero collisions!)
  const makeKoi = (col: number, accent: number): { group: THREE.Group; tail: THREE.Mesh } => {
    const g = new THREE.Group();
    addBgBox(g, 0.42, 0.08, 0.18, 0, 0, 0, col);
    addBgBox(g, 0.16, 0.09, 0.2, 0.1, 0.01, 0, accent);
    const tail = addBgBox(g, 0.18, 0.05, 0.12, -0.26, 0, 0, col);
    g.position.y = waterY + 0.06;
    root.add(g);
    return { group: g, tail };
  };

  const outerKoiLane: TrafficLane = {
    halfW: moatMid + 0.62,
    halfD: moatMid + 0.62,
    speed: 0.015,
    dir: 1,
    movers: [0, 0.25, 0.5, 0.75].map((phase, idx) => {
      const cols: Array<[number, number]> = [
        [0xdc775e, 0xfaf0dc],
        [0xf5ebd6, 0xdc775e],
        [0xe39b56, 0xe39b56],
        [0xc95f50, 0xfaf0dc]
      ];
      const built = makeKoi(cols[idx][0], cols[idx][1]);
      return { group: built.group, tail: built.tail, phase };
    })
  };
  const innerKoiLane: TrafficLane = {
    halfW: moatMid - 0.62,
    halfD: moatMid - 0.62,
    speed: 0.012,
    dir: -1,
    movers: [0.1, 0.433, 0.766].map((phase, idx) => {
      const cols: Array<[number, number]> = [
        [0xf4d2b8, 0xd98062],
        [0xd98062, 0xfaf0dc],
        [0xf5ebd6, 0xc95f50]
      ];
      const built = makeKoi(cols[idx][0], cols[idx][1]);
      return { group: built.group, tail: built.tail, phase };
    })
  };
  const lanes = [outerKoiLane, innerKoiLane];

  // Soft expanding water ripples
  type Ripple = { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; phase: number; speed: number };
  const ripples: Ripple[] = [];
  const rippleGeo = new THREE.RingGeometry(0.18, 0.26, 20);
  rippleGeo.rotateX(-Math.PI / 2);
  for (let i = 0; i < 6; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xe6f4f1,
      transparent: true,
      opacity: 0.24,
      depthWrite: false
    });
    const mesh = new THREE.Mesh(rippleGeo, mat);
    const p = sampleRectLoop((i + 0.2) / 6, moatMid, moatMid);
    mesh.position.set(p.x, waterY + 0.055, p.z);
    root.add(mesh);
    ripples.push({ mesh, mat, phase: i * 1.15, speed: 0.34 + i * 0.03 });
  }

  // Pair of gentle butterflies drifting near the sakura trees outside the board
  const butterflies = [0, 1].map((idx) => {
    const g = new THREE.Group();
    const col = idx === 0 ? 0xfce7f3 : 0xfef3c7;
    const wl = addBgBox(g, 0.14, 0.03, 0.18, -0.08, 0, 0, col);
    const wr = addBgBox(g, 0.14, 0.03, 0.18, 0.08, 0, 0, col);
    root.add(g);
    return { group: g, wl, wr, centerX: idx === 0 ? -moatOuter - 2.6 : moatOuter + 2.4, centerZ: idx === 0 ? 3.5 : -3.4, phase: idx * 2.1 };
  });

  return (simTime: number) => {
    updateLanes(lanes, baseY, simTime);
    for (const rp of ripples) {
      const cycle = (((simTime * rp.speed + rp.phase) % 1) + 1) % 1;
      rp.mesh.scale.setScalar(0.55 + cycle * 2.2);
      rp.mat.opacity = (1 - cycle) * 0.24;
    }
    for (const bf of butterflies) {
      const t = simTime * 0.55 + bf.phase;
      bf.group.position.set(
        bf.centerX + Math.sin(t) * 1.6,
        baseY + 1.4 + Math.sin(t * 2.4) * 0.4,
        bf.centerZ + Math.cos(t * 0.85) * 1.8
      );
      bf.group.rotation.y = Math.atan2(Math.cos(t) * 1.6, -Math.sin(t * 0.85) * 1.5);
      const flap = Math.sin(simTime * 12 + bf.phase) * 0.65;
      bf.wl.rotation.z = flap;
      bf.wr.rotation.z = -flap;
    }
  };
}

function buildTokyoSurround(root: THREE.Group, half: number): SurroundUpdater {
  const rng = mulberry32(202);
  const baseY = -1.16;

  // Vast deep slate ground receding seamlessly into midnight fog
  root.add(buildSoftPlane(125, 125, baseY - 0.04, 0x091124));

  // Recessed dark avenue ring wrapping the board plaza
  const roadInner = half + 1.5;
  const roadOuter = half + 4.15;
  const roadMid = (roadInner + roadOuter) / 2;
  const roadW = roadOuter - roadInner; // 2.65
  const roadSpan = roadOuter * 2;
  const roadCol = 0x162138;
  addBgBox(root, roadSpan, 0.06, roadW, 0, baseY + 0.01, roadMid, roadCol);
  addBgBox(root, roadSpan, 0.06, roadW, 0, baseY + 0.01, -roadMid, roadCol);
  addBgBox(root, roadW, 0.06, roadSpan - roadW * 2, roadMid, baseY + 0.01, 0, roadCol);
  addBgBox(root, roadW, 0.06, roadSpan - roadW * 2, -roadMid, baseY + 0.01, 0, roadCol);

  // Subtle sidewalk curb & lane dash markings + corner crosswalks
  addBgBox(root, roadInner * 2 + 0.14, 0.08, roadInner * 2 + 0.14, 0, baseY + 0.02, 0, 0x1d2944);
  const dashCol = 0x38507a;
  for (let i = -3; i <= 3; i++) {
    const off = i * 2.1;
    addBgBox(root, 0.9, 0.07, 0.08, off, baseY + 0.02, roadMid, dashCol);
    addBgBox(root, 0.9, 0.07, 0.08, off, baseY + 0.02, -roadMid, dashCol);
    addBgBox(root, 0.08, 0.07, 0.9, roadMid, baseY + 0.02, off, dashCol);
    addBgBox(root, 0.08, 0.07, 0.9, -roadMid, baseY + 0.02, off, dashCol);
  }
  const zebraCol = 0x4b638c;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      for (let k = -1; k <= 1; k++) {
        addBgBox(root, 0.72, 0.07, 0.2, sx * (roadInner + 0.55), baseY + 0.026, sz * roadMid + k * 0.52, zebraCol);
      }
      // Corner neon streetlamp
      addBgBox(root, 0.12, 0.8, 0.12, sx * (roadInner - 0.18), baseY + 0.4, sz * (roadInner - 0.18), 0x263554);
      const lampCol = sx * sz > 0 ? 0x38bdf8 : 0xf472b6;
      addBgBox(root, 0.22, 0.12, 0.22, sx * (roadInner - 0.18), baseY + 0.84, sz * (roadInner - 0.18), lampCol, {
        emissive: lampCol,
        emissiveIntensity: 0.7
      });
    }
  }

  // Lit pedestrian concourse & zebra crosswalk linking the north-edge Shinjuku Subway Station to the avenue
  const walkLen = roadInner - half + 0.18;
  const walkZ = -(half + roadInner) / 2;
  addBgBox(root, 2.72, 0.04, walkLen, 0, baseY + 0.075, walkZ, 0x263554);
  for (const sx of [-1, 1]) {
    addBgBox(root, 0.1, 0.05, walkLen, sx * 1.4, baseY + 0.08, walkZ, 0x38bdf8, {
      emissive: 0x38bdf8,
      emissiveIntensity: 0.65
    });
  }
  for (let k = -3; k <= 3; k++) {
    addBgBox(root, 0.2, 0.07, roadW - 0.5, k * 0.36, baseY + 0.026, -roadMid, 0x6b84ad);
  }

  // Dual-track elevated Shinkansen viaduct sweeping along the back (north) canyon edge
  // Track A (eastbound): z = railZ + 0.55, Track B (westbound): z = railZ - 0.55 (1.10 apart, car width 0.48 -> zero overlap!)
  const railZ = -roadOuter - 2.65;
  addBgBox(root, 56, 0.2, 2.05, 0, baseY + 0.85, railZ, 0x1b2740);
  addBgBox(root, 56, 0.06, 0.09, 0, baseY + 0.98, railZ + 0.95, 0x3d5b8a);
  addBgBox(root, 56, 0.06, 0.09, 0, baseY + 0.98, railZ, 0x2d4368);
  addBgBox(root, 56, 0.06, 0.09, 0, baseY + 0.98, railZ - 0.95, 0x3d5b8a);
  for (let x = -22; x <= 22; x += 6) {
    addBgBox(root, 0.5, 0.9, 1.55, x, baseY + 0.4, railZ, 0x141e33);
  }

  // Richer midnight skyline encircling all 4 flanks (setbacks, helipads, soft neon billboards, window dots)
  const towerCols = [0x111d36, 0x162442, 0x1a2b4f, 0x121f3a, 0x1e2c4a];
  const winCols = [0x38bdf8, 0xf43f5e, 0xfacc15, 0x818cf8, 0x2dd4bf];
  const beacons: Array<{ mat: THREE.MeshBasicMaterial; phase: number }> = [];
  let helipadsBuilt = 0;

  for (let i = 0; i < 52; i++) {
    const angle = (i / 52) * Math.PI * 2 + (rng() - 0.5) * 0.1;
    const dist = roadOuter + 2.3 + rng() * 10.5;
    const bx = Math.cos(angle) * dist;
    const bz = Math.sin(angle) * dist;
    if (Math.abs(bx) < roadOuter + 1.1 && Math.abs(bz) < roadOuter + 1.1) continue;
    // Strict clearance around dual elevated railway
    if (Math.abs(bz - railZ) < 2.25) continue;

    const bw = 1.6 + rng() * 2.2;
    const bd = 1.6 + rng() * 2.2;
    const distFactor = Math.min(1, (dist - roadOuter) / 8.5);
    const bh = 0.85 + rng() * (1.2 + distFactor * 3.1);
    const col = towerCols[Math.floor(rng() * towerCols.length)];
    addBgBox(root, bw, bh, bd, bx, baseY + bh / 2, bz, col);

    // Rooftop details: helipad, setback crown, or AC units
    if (helipadsBuilt < 2 && Math.abs(bx) > roadOuter + 2.5 && bw > 2.2 && bd > 2.2 && bz > -6) {
      addBgBox(root, 1.4, 0.08, 1.4, bx, baseY + bh + 0.04, bz, 0x283857);
      addBgBox(root, 0.12, 0.09, 0.65, bx - 0.24, baseY + bh + 0.045, bz, 0xfacc15, { emissive: 0xfacc15, emissiveIntensity: 0.35 });
      addBgBox(root, 0.12, 0.09, 0.65, bx + 0.24, baseY + bh + 0.045, bz, 0xfacc15, { emissive: 0xfacc15, emissiveIntensity: 0.35 });
      addBgBox(root, 0.42, 0.09, 0.12, bx, baseY + bh + 0.045, bz, 0xfacc15, { emissive: 0xfacc15, emissiveIntensity: 0.35 });
      helipadsBuilt += 1;
    } else if (rng() < 0.45) {
      addBgBox(root, bw * 0.58, 0.55, bd * 0.58, bx, baseY + bh + 0.27, bz, 0x1e2e52);
    } else if (rng() < 0.6) {
      addBgBox(root, bw * 0.38, 0.24, bd * 0.38, bx + (rng() - 0.5) * 0.3, baseY + bh + 0.12, bz, 0x22365e);
    }

    // Soft neon trim / billboard accents
    if (rng() < 0.5) {
      const wc = winCols[Math.floor(rng() * winCols.length)];
      addBgBox(root, bw * 0.72, 0.09, 0.08, bx, baseY + bh - 0.15, bz + bd / 2 + 0.02, wc, {
        emissive: wc,
        emissiveIntensity: 0.48
      });
    }
    if (rng() < 0.72) {
      const wc = winCols[Math.floor(rng() * winCols.length)];
      const dotCount = 2 + Math.floor(rng() * 3);
      for (let d = 0; d < dotCount; d++) {
        addBgBox(
          root,
          0.22,
          0.14,
          0.05,
          bx + (rng() - 0.5) * (bw * 0.66),
          baseY + 0.3 + rng() * Math.max(0.35, bh - 0.55),
          bz + bd / 2 + 0.02,
          wc,
          { emissive: wc, emissiveIntensity: 0.38 }
        );
      }
    }
    if (beacons.length < 6 && distFactor > 0.38 && rng() < 0.35) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.55 });
      const bMesh = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.18), mat);
      bMesh.position.set(bx, baseY + bh + 0.46, bz);
      root.add(bMesh);
      beacons.push({ mat, phase: rng() * Math.PI * 2 });
    }
  }

  // Strictly separated traffic lanes (uniform speed per lane -> zero collisions!)
  const makeCar = (col: number, isTaxi = false): THREE.Group => {
    const g = new THREE.Group();
    addBgBox(g, 0.62, 0.16, 0.32, 0, 0.09, 0, col);
    addBgBox(g, 0.3, 0.12, 0.28, -0.02, 0.21, 0, 0x1e293b);
    if (isTaxi) {
      addBgBox(g, 0.12, 0.06, 0.14, -0.02, 0.29, 0, 0x38bdf8, { emissive: 0x38bdf8, emissiveIntensity: 0.85 });
    }
    addBgBox(g, 0.05, 0.07, 0.08, 0.32, 0.1, 0.09, 0xfef08a, { emissive: 0xfef08a, emissiveIntensity: 1.1 });
    addBgBox(g, 0.05, 0.07, 0.08, 0.32, 0.1, -0.09, 0xfef08a, { emissive: 0xfef08a, emissiveIntensity: 1.1 });
    addBgBox(g, 0.05, 0.07, 0.08, -0.32, 0.1, 0.09, 0xf43f5e, { emissive: 0xf43f5e, emissiveIntensity: 1.0 });
    addBgBox(g, 0.05, 0.07, 0.08, -0.32, 0.1, -0.09, 0xf43f5e, { emissive: 0xf43f5e, emissiveIntensity: 1.0 });
    g.position.y = baseY + 0.05;
    root.add(g);
    return g;
  };

  const outerCarCols = [0x334155, 0x475569, 0x1e293b, 0x64748b, 0x2c3b52];
  const innerCarCols = [0x475569, 0x1e293b, 0x334155, 0x526073, 0x273449];
  const lanes: TrafficLane[] = [
    {
      halfW: roadMid + 0.65,
      halfD: roadMid + 0.65,
      speed: 0.028,
      dir: 1,
      movers: outerCarCols.map((col, idx) => ({ group: makeCar(col, idx === 2), phase: idx / outerCarCols.length }))
    },
    {
      halfW: roadMid - 0.65,
      halfD: roadMid - 0.65,
      speed: 0.022,
      dir: -1,
      movers: innerCarCols.map((col, idx) => ({ group: makeCar(col, idx === 0), phase: idx / innerCarCols.length }))
    }
  ];

  // Two opposing elevated commuter trains on separate parallel tracks (1.10 apart, width 0.48)
  const buildTrain = (z: number, accentCol: number): THREE.Group => {
    const tg = new THREE.Group();
    for (let i = 0; i < 5; i++) {
      const cx = (i - 2) * 1.48;
      addBgBox(tg, 1.32, 0.34, 0.48, cx, baseY + 1.15, z, 0x334b6e);
      addBgBox(tg, 1.1, 0.13, 0.51, cx, baseY + 1.18, z, accentCol, {
        emissive: accentCol,
        emissiveIntensity: 0.55
      });
      addBgBox(tg, 1.34, 0.06, 0.52, cx, baseY + 1.34, z, 0x64748b);
    }
    root.add(tg);
    return tg;
  };
  const trainEast = buildTrain(railZ + 0.55, 0x7dd3fc);
  const trainWest = buildTrain(railZ - 0.55, 0xfda4af);

  return (simTime: number) => {
    updateLanes(lanes, baseY, simTime);
    const span = 60;
    trainEast.position.x = (((simTime * 2.9) % span) + span) % span - span / 2;
    trainWest.position.x = span / 2 - ((((simTime * 2.3 + 22) % span) + span) % span);
    for (const b of beacons) {
      b.mat.opacity = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(simTime * 2.2 + b.phase));
    }
  };
}

function buildHongKongSurround(root: THREE.Group, half: number): SurroundUpdater {
  const rng = mulberry32(303);
  const baseY = -1.16;

  // Vast calm Victoria Harbour jade-teal water extending to horizon fog
  root.add(buildSoftPlane(130, 130, baseY - 0.04, 0x3d8e8a));

  // Victoria Harbour water flows seamlessly underneath and into Hong Kong's carved-out "L" harbor corners!
  const wallOuter = half + 1.85;

  // Star Ferry piers docked neatly along the outer playable waterfront edges (clear of carved-out corners)
  const addPier = (px: number, pz: number, rotY: number) => {
    const p = new THREE.Group();
    p.position.set(px, baseY + 0.06, pz);
    p.rotation.y = rotY;
    addBgBox(p, 1.55, 0.18, 1.45, 0, 0, 0, 0xa8a397);
    addBgBox(p, 0.9, 0.45, 1.1, -0.2, 0.28, 0, 0xd4d0c5);
    addBgBox(p, 1.05, 0.12, 1.25, -0.2, 0.54, 0, 0x2c7856); // Star Ferry green roof
    addBgBox(p, 0.14, 0.22, 0.14, 0.65, 0.12, -0.58, 0x6b675e);
    addBgBox(p, 0.14, 0.22, 0.14, 0.65, 0.12, 0.58, 0x6b675e);
    root.add(p);
  };
  addPier(half - 0.1, 2.2, 0);
  addPier(-half - 0.1, -1.6, Math.PI);
  addPier(1.8, half + 0.85, -Math.PI / 2);

  // Harbor rock islets & tiny muted red-and-white lighthouses outside shipping channels
  const addIslet = (ix: number, iz: number, withLight: boolean) => {
    addBgBox(root, 2.2, 0.34, 1.9, ix, baseY + 0.1, iz, 0x878379);
    addBgBox(root, 1.5, 0.22, 1.35, ix + 0.1, baseY + 0.32, iz, 0x6d9170);
    if (withLight) {
      addBgBox(root, 0.34, 0.78, 0.34, ix, baseY + 0.72, iz, 0xe8e4da);
      addBgBox(root, 0.36, 0.22, 0.36, ix, baseY + 0.85, iz, 0xc24943);
      addBgBox(root, 0.26, 0.2, 0.26, ix, baseY + 1.2, iz, 0xfef08a, { emissive: 0xfef08a, emissiveIntensity: 0.7 });
    }
  };
  addIslet(-wallOuter - 10.6, -wallOuter - 1.5, true);
  addIslet(wallOuter + 10.8, 3.2, true);

  // Sweeping misty Victoria Peak / Lion Rock ridge & pastel mid-rise clusters well behind all boat channels
  const hillCols = [0x6d9991, 0x7ba199, 0x608a82];
  const blockCols = [0xd0cdc3, 0xbfd0cd, 0xd8c8b6, 0xb8c4c7, 0xd4beb4];
  const distantClusters: Array<[number, number, number, number]> = [
    [-20.5, -14.2, 7.6, 2.4],
    [20.2, -13.6, 7.8, 2.7],
    [-6.8, -19.6, 9.2, 2.3],
    [7.2, -19.8, 8.8, 2.6],
    [-20.4, 8.8, 6.2, 2.0],
    [20.0, 9.2, 6.6, 2.1]
  ];
  for (const [cx, cz, cw, ch] of distantClusters) {
    const hcol = hillCols[Math.floor(rng() * hillCols.length)];
    addBgBox(root, cw, ch, cw * 0.6, cx, baseY + ch / 2 - 0.1, cz, hcol);
    addBgBox(root, cw * 0.56, ch * 0.6, cw * 0.36, cx + (rng() - 0.5) * 1.1, baseY + ch * 1.05, cz, hcol);
    const n = 3 + Math.floor(rng() * 3);
    for (let j = 0; j < n; j++) {
      const bw = 0.95 + rng() * 1.15;
      const bd = 0.95 + rng() * 1.05;
      const bh = 1.5 + rng() * 2.6;
      const bx = cx + (rng() - 0.5) * (cw * 0.78);
      const bz = cz + (cz < 0 ? 1.85 : -1.85) + (rng() - 0.5) * 0.65;
      const bc = blockCols[Math.floor(rng() * blockCols.length)];
      addBgBox(root, bw, bh, bd, bx, baseY + bh / 2, bz, bc);
      // Tiny recessed accent stripe on occasional pastel blocks
      if (rng() < 0.45) {
        addBgBox(root, bw * 0.72, 0.12, 0.05, bx, baseY + bh - 0.32, bz + bd / 2 + 0.02, 0x7ea6a3);
      }
    }
  }

  // Subtle distant Tsing Ma-style suspension bridge silhouette spanning the far north-east harbor corner
  const brX = 19.6;
  const brZ = -19.0;
  const brGroup = new THREE.Group();
  brGroup.position.set(brX, baseY + 0.1, brZ);
  brGroup.rotation.y = Math.PI / 4;
  addBgBox(brGroup, 11.5, 0.16, 0.65, 0, 1.05, 0, 0x9ab0ad);
  for (const px of [-3.4, 3.4]) {
    addBgBox(brGroup, 0.28, 2.3, 0.22, px, 1.15, -0.24, 0xb0c2bf);
    addBgBox(brGroup, 0.28, 2.3, 0.22, px, 1.15, 0.24, 0xb0c2bf);
    addBgBox(brGroup, 0.3, 0.18, 0.62, px, 2.15, 0, 0xb0c2bf);
  }
  root.add(brGroup);

  // 4 STRICTLY SEPARATED concentric harbour channels (1.50 units center-to-center; max boat width = 0.56 -> 0.94+ water gap!)
  // Every boat sharing a channel uses identical speed & direction -> ZERO head-on & ZERO rear-end collisions forever!
  const createFerry = (): { group: THREE.Group; wake: THREE.Mesh } => {
    const g = new THREE.Group();
    const wake = addBgBox(g, 0.78, 0.03, 0.42, -0.96, -0.02, 0, 0xc9ebe8);
    addBgBox(g, 1.24, 0.22, 0.54, 0, 0.1, 0, 0x166534);
    addBgBox(g, 1.06, 0.22, 0.46, 0, 0.28, 0, 0xf5f0e6);
    addBgBox(g, 0.22, 0.18, 0.22, 0, 0.45, 0, 0x94a3b8);
    addBgBox(g, 0.24, 0.08, 0.24, 0, 0.55, 0, 0xf5f0e6);
    g.position.y = baseY + 0.03;
    root.add(g);
    return { group: g, wake };
  };

  const createJunk = (): { group: THREE.Group; wake: THREE.Mesh } => {
    const g = new THREE.Group();
    const wake = addBgBox(g, 0.62, 0.03, 0.34, -0.78, -0.02, 0, 0xc9ebe8);
    addBgBox(g, 1.02, 0.18, 0.42, 0, 0.09, 0, 0x7c4d35);
    addBgBox(g, 0.07, 0.85, 0.07, 0.08, 0.52, 0, 0x5c3825);
    addBgBox(g, 0.48, 0.62, 0.08, 0.06, 0.56, 0, 0xc24943);
    addBgBox(g, 0.32, 0.42, 0.08, -0.28, 0.44, 0, 0xb03e39);
    g.position.y = baseY + 0.03;
    root.add(g);
    return { group: g, wake };
  };

  const createTug = (): { group: THREE.Group; wake: THREE.Mesh } => {
    const g = new THREE.Group();
    const wake = addBgBox(g, 0.52, 0.03, 0.28, -0.64, -0.02, 0, 0xc9ebe8);
    addBgBox(g, 0.82, 0.18, 0.36, 0, 0.09, 0, 0x0f766e);
    addBgBox(g, 0.42, 0.24, 0.3, -0.06, 0.26, 0, 0xf1ece1);
    addBgBox(g, 0.14, 0.18, 0.14, -0.14, 0.42, 0, 0xdc2626);
    g.position.y = baseY + 0.03;
    root.add(g);
    return { group: g, wake };
  };

  const createBarge = (): { group: THREE.Group; wake: THREE.Mesh } => {
    const g = new THREE.Group();
    const wake = addBgBox(g, 0.9, 0.03, 0.46, -1.25, -0.02, 0, 0xc9ebe8);
    addBgBox(g, 1.65, 0.2, 0.56, 0, 0.1, 0, 0x334155);
    addBgBox(g, 0.5, 0.22, 0.44, -0.32, 0.28, 0, 0xb45309); // Container 1
    addBgBox(g, 0.5, 0.22, 0.44, 0.25, 0.28, 0, 0x0d9488); // Container 2
    addBgBox(g, 0.28, 0.3, 0.46, 0.64, 0.3, 0, 0xe8e4da); // Bridge
    g.position.y = baseY + 0.03;
    root.add(g);
    return { group: g, wake };
  };

  const lanes: TrafficLane[] = [
    {
      halfW: wallOuter + 2.95,
      halfD: wallOuter + 2.95,
      speed: 0.011,
      dir: 1,
      movers: [0.05, 0.55].map((phase) => {
        const b = createFerry();
        return { group: b.group, wake: b.wake, phase, bobAmp: 0.022, bobFreq: 1.8 };
      })
    },
    {
      halfW: wallOuter + 4.45,
      halfD: wallOuter + 4.45,
      speed: 0.009,
      dir: -1,
      movers: [0.22, 0.72].map((phase) => {
        const b = createJunk();
        return { group: b.group, wake: b.wake, phase, bobAmp: 0.028, bobFreq: 2.1 };
      })
    },
    {
      halfW: wallOuter + 5.95,
      halfD: wallOuter + 5.95,
      speed: 0.013,
      dir: 1,
      movers: [0.38, 0.88].map((phase) => {
        const b = createTug();
        return { group: b.group, wake: b.wake, phase, bobAmp: 0.024, bobFreq: 2.3 };
      })
    },
    {
      halfW: wallOuter + 7.45,
      halfD: wallOuter + 7.45,
      speed: 0.007,
      dir: -1,
      movers: [0.46].map((phase) => {
        const b = createBarge();
        return { group: b.group, wake: b.wake, phase, bobAmp: 0.016, bobFreq: 1.4 };
      })
    }
  ];

  // Gentle sunlight water-glint sparkles
  type Glint = { mat: THREE.MeshBasicMaterial; phase: number; speed: number };
  const glints: Glint[] = [];
  const glintGeo = new THREE.BoxGeometry(0.45, 0.03, 0.14);
  for (let i = 0; i < 18; i++) {
    const angle = (i / 18) * Math.PI * 2 + rng() * 0.25;
    const dist = wallOuter + 2.0 + rng() * 8.5;
    const mat = new THREE.MeshBasicMaterial({ color: 0xeafaf8, transparent: true, opacity: 0.25, depthWrite: false });
    const mesh = new THREE.Mesh(glintGeo, mat);
    mesh.position.set(Math.cos(angle) * dist, baseY + 0.025, Math.sin(angle) * dist);
    root.add(mesh);
    glints.push({ mat, phase: rng() * Math.PI * 2, speed: 0.8 + rng() * 0.8 });
  }

  // Pair of slow harbor gulls circling wide above the outer water
  const gulls = [0, 1].map((idx) => {
    const g = new THREE.Group();
    const wl = addBgBox(g, 0.34, 0.04, 0.1, -0.17, 0, 0, 0xf8fafc);
    const wr = addBgBox(g, 0.34, 0.04, 0.1, 0.17, 0, 0, 0xf8fafc);
    root.add(g);
    return { group: g, wl, wr, radius: wallOuter + 5.6 + idx * 1.8, speed: 0.14 + idx * 0.03, phase: idx * Math.PI };
  });

  return (simTime: number) => {
    updateLanes(lanes, baseY, simTime);
    for (const gl of glints) {
      gl.mat.opacity = Math.max(0, Math.sin(simTime * gl.speed + gl.phase)) * 0.4;
    }
    for (const gull of gulls) {
      const a = simTime * gull.speed + gull.phase;
      gull.group.position.set(
        Math.cos(a) * gull.radius,
        baseY + 4.8 + Math.sin(a * 2.0) * 0.35,
        Math.sin(a) * gull.radius
      );
      gull.group.rotation.y = -a;
      const flap = Math.sin(simTime * 4.2 + gull.phase) * 0.28;
      gull.wl.rotation.z = flap;
      gull.wr.rotation.z = -flap;
    }
  };
}

function buildNycSurround(root: THREE.Group, half: number): SurroundUpdater {
  const rng = mulberry32(404);
  const baseY = -1.16;

  // Vast warm-slate Manhattan ground fading gently into golden-hour haze
  root.add(buildSoftPlane(125, 125, baseY - 0.04, 0x767b84));

  // Perimeter asphalt avenue ring
  const roadInner = half + 1.45;
  const roadOuter = half + 4.15;
  const roadMid = (roadInner + roadOuter) / 2;
  const roadW = roadOuter - roadInner; // 2.7
  const roadSpan = roadOuter * 2;
  const asphaltCol = 0x5c626d;
  addBgBox(root, roadSpan, 0.06, roadW, 0, baseY + 0.01, roadMid, asphaltCol);
  addBgBox(root, roadSpan, 0.06, roadW, 0, baseY + 0.01, -roadMid, asphaltCol);
  addBgBox(root, roadW, 0.06, roadSpan - roadW * 2, roadMid, baseY + 0.01, 0, asphaltCol);
  addBgBox(root, roadW, 0.06, roadSpan - roadW * 2, -roadMid, baseY + 0.01, 0, asphaltCol);

  // Sidewalk concrete apron right around the diorama base
  addBgBox(root, roadInner * 2 + 0.16, 0.09, roadInner * 2 + 0.16, 0, baseY + 0.03, 0, 0xbab4aa);

  // Faded amber centerline dashes & corner crosswalk stripes + warm streetlamps
  const lineCol = 0xc9a959;
  const stripeCol = 0xd4d0c6;
  for (let i = -3; i <= 3; i++) {
    const off = i * 2.05;
    addBgBox(root, 0.85, 0.07, 0.09, off, baseY + 0.02, roadMid, lineCol);
    addBgBox(root, 0.85, 0.07, 0.09, off, baseY + 0.02, -roadMid, lineCol);
    addBgBox(root, 0.09, 0.07, 0.85, roadMid, baseY + 0.02, off, lineCol);
    addBgBox(root, 0.09, 0.07, 0.85, -roadMid, baseY + 0.02, off, lineCol);
  }
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      for (let k = -1; k <= 1; k++) {
        addBgBox(root, 0.72, 0.07, 0.2, sx * (roadInner + 0.52), baseY + 0.026, sz * roadMid + k * 0.52, stripeCol);
      }
      addBgBox(root, 0.1, 0.82, 0.1, sx * (roadInner - 0.18), baseY + 0.42, sz * (roadInner - 0.18), 0x3b424d);
      addBgBox(root, 0.2, 0.16, 0.2, sx * (roadInner - 0.18), baseY + 0.86, sz * (roadInner - 0.18), 0xfde68a, {
        emissive: 0xfbbf24,
        emissiveIntensity: 0.52
      });
    }
  }

  // Two subtle green-railed Subway Entrances on outer sidewalk corners
  for (const [sx, sz] of [
    [roadOuter + 0.9, -roadMid + 1.8],
    [-roadOuter - 0.9, roadMid - 1.8]
  ]) {
    addBgBox(root, 0.95, 0.12, 1.35, sx, baseY + 0.04, sz, 0x3b424d);
    addBgBox(root, 0.1, 0.36, 1.35, sx - 0.45, baseY + 0.2, sz, 0x3d6e4c);
    addBgBox(root, 0.1, 0.36, 1.35, sx + 0.45, baseY + 0.2, sz, 0x3d6e4c);
    addBgBox(root, 0.16, 0.16, 0.16, sx - 0.45, baseY + 0.46, sz + 0.65, 0x86efac, {
      emissive: 0x22c55e,
      emissiveIntensity: 0.5
    });
  }

  // Expanded Central Park strip (north-west) with pond, footpath, benches & autumn/olive trees
  const parkZ = -roadOuter - 4.7;
  addBgBox(root, 14.2, 0.08, 6.8, -8.8, baseY + 0.02, parkZ, 0x82996d);
  // Park pond
  addBgBox(root, 3.6, 0.09, 2.2, -10.8, baseY + 0.025, parkZ + 0.4, 0x679ca6);
  addBgBox(root, 4.0, 0.085, 2.55, -10.8, baseY + 0.018, parkZ + 0.4, 0xc9bc9f);
  // Sandy park path
  addBgBox(root, 12.6, 0.088, 0.72, -8.8, baseY + 0.024, parkZ - 1.4, 0xcbbf9e);
  // Small benches
  addBgBox(root, 0.7, 0.16, 0.22, -6.2, baseY + 0.12, parkZ - 0.9, 0x7c5a42);
  addBgBox(root, 0.7, 0.16, 0.22, -12.6, baseY + 0.12, parkZ - 0.9, 0x7c5a42);

  const parkCols = [0x6e8c5b, 0x7a9666, 0x8aa172, 0xb88b4b, 0xa8764a];
  for (let i = 0; i < 12; i++) {
    const tx = -15.2 + rng() * 12.4;
    const tz = parkZ - 2.6 + rng() * 5.2;
    // Keep pond center clear
    if (Math.abs(tx + 10.8) < 2.2 && Math.abs(tz - (parkZ + 0.4)) < 1.55) continue;
    addSoftTreeCluster(root, tx, tz, baseY + 0.04, parkCols, 0x736052, 0.8 + rng() * 0.4, rng);
  }

  // Small pocket plaza with muted awning umbrellas on the east flank
  const plzX = roadOuter + 3.2;
  const plzZ = 3.2;
  addBgBox(root, 3.6, 0.09, 3.4, plzX, baseY + 0.03, plzZ, 0xb5afa5);
  for (const [ux, uz, uc] of [
    [-0.85, -0.7, 0xc26c52],
    [0.85, -0.7, 0x528296],
    [0, 0.75, 0xc9a04e]
  ]) {
    addBgBox(root, 0.09, 0.55, 0.09, plzX + ux, baseY + 0.34, plzZ + uz, 0x5c5852);
    addBgBox(root, 0.95, 0.14, 0.95, plzX + ux, baseY + 0.64, plzZ + uz, uc);
  }

  // Soft warm-hazed brownstone & midtown rooftop blocks encircling outer sides
  const blockCols = [0x998276, 0x878b94, 0xa89280, 0x7f8590, 0x917a6e];
  for (let i = 0; i < 40; i++) {
    const angle = (i / 40) * Math.PI * 2 + (rng() - 0.5) * 0.12;
    const dist = roadOuter + 2.4 + rng() * 9.8;
    const bx = Math.cos(angle) * dist;
    const bz = Math.sin(angle) * dist;
    if (Math.abs(bx) < roadOuter + 1.2 && Math.abs(bz) < roadOuter + 1.2) continue;
    // Leave Central Park & pocket plaza open
    if (bx < -1.4 && bx > -16.6 && bz < -roadOuter - 0.8 && bz > -roadOuter - 8.6) continue;
    if (Math.hypot(bx - plzX, bz - plzZ) < 2.8) continue;

    const bw = 1.8 + rng() * 2.1;
    const bd = 1.8 + rng() * 2.1;
    const distFactor = Math.min(1, (dist - roadOuter) / 8);
    const bh = 0.8 + rng() * (1.2 + distFactor * 2.6);
    const col = blockCols[Math.floor(rng() * blockCols.length)];
    addBgBox(root, bw, bh, bd, bx, baseY + bh / 2, bz, col);
    // Art-deco setback or parapet rim
    if (rng() < 0.42) {
      addBgBox(root, bw * 0.62, 0.5, bd * 0.62, bx, baseY + bh + 0.25, bz, col);
    }
    // Warm tiny office window strip on some buildings
    if (rng() < 0.48) {
      addBgBox(root, bw * 0.72, 0.12, 0.05, bx, baseY + bh * 0.65, bz + bd / 2 + 0.02, 0xf6df9f, {
        emissive: 0xf5d073,
        emissiveIntensity: 0.28
      });
    }
    // Iconic rooftop water tower on occasional buildings
    if (rng() < 0.3) {
      addBgBox(root, 0.42, 0.44, 0.42, bx + 0.25, baseY + bh + 0.28, bz - 0.2, 0x8f745a);
      addBgBox(root, 0.5, 0.14, 0.5, bx + 0.25, baseY + bh + 0.54, bz - 0.2, 0x6f6862);
    }
  }

  // Strictly separated avenue lanes (uniform speed per lane -> zero collisions!)
  const makeVehicle = (col: number, kind: 'cab' | 'car' | 'van'): THREE.Group => {
    const g = new THREE.Group();
    if (kind === 'van') {
      addBgBox(g, 0.82, 0.32, 0.36, -0.04, 0.18, 0, 0xd8d3ca);
      addBgBox(g, 0.22, 0.18, 0.32, 0.34, 0.14, 0, 0x9ca3af);
    } else {
      addBgBox(g, 0.64, 0.16, 0.34, 0, 0.09, 0, col);
      addBgBox(g, 0.32, 0.12, 0.3, -0.02, 0.21, 0, 0x4b5563);
      if (kind === 'cab') {
        addBgBox(g, 0.14, 0.06, 0.16, -0.02, 0.29, 0, 0xfef08a);
      }
    }
    g.position.y = baseY + 0.05;
    root.add(g);
    return g;
  };

  const outerSpecs: Array<[number, 'cab' | 'car' | 'van']> = [
    [0xe4b838, 'cab'],
    [0x7b8594, 'car'],
    [0xe4b838, 'cab'],
    [0xd8d3ca, 'van'],
    [0xe4b838, 'cab']
  ];
  const innerSpecs: Array<[number, 'cab' | 'car' | 'van']> = [
    [0xe4b838, 'cab'],
    [0x636c7a, 'car'],
    [0xe4b838, 'cab'],
    [0x8f96a1, 'car'],
    [0xe4b838, 'cab']
  ];
  const lanes: TrafficLane[] = [
    {
      halfW: roadMid + 0.66,
      halfD: roadMid + 0.66,
      speed: 0.023,
      dir: 1,
      movers: outerSpecs.map(([col, k], idx) => ({ group: makeVehicle(col, k), phase: idx / outerSpecs.length }))
    },
    {
      halfW: roadMid - 0.66,
      halfD: roadMid - 0.66,
      speed: 0.019,
      dir: -1,
      movers: innerSpecs.map(([col, k], idx) => ({ group: makeVehicle(col, k), phase: idx / innerSpecs.length }))
    }
  ];

  // Slow rooftop steam wisps drifting up from far avenue vents
  type SteamPuff = { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; baseX: number; baseZ: number; phase: number };
  const puffs: SteamPuff[] = [];
  const puffGeo = new THREE.BoxGeometry(0.45, 0.36, 0.45);
  const ventSpots: Array<[number, number]> = [
    [-roadOuter - 2.6, 4.2],
    [roadOuter + 2.8, -3.5],
    [4.4, -roadOuter - 2.6],
    [-2.5, roadOuter + 2.5]
  ];
  for (let i = 0; i < ventSpots.length; i++) {
    for (let j = 0; j < 2; j++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xf1ece3, transparent: true, opacity: 0.22, depthWrite: false });
      const mesh = new THREE.Mesh(puffGeo, mat);
      mesh.position.set(ventSpots[i][0], baseY + 1.0, ventSpots[i][1]);
      root.add(mesh);
      puffs.push({ mesh, mat, baseX: ventSpots[i][0], baseZ: ventSpots[i][1], phase: i * 1.1 + j * 0.5 });
    }
  }

  // Tiny distant Midtown pigeons circling smoothly above Central Park
  const pigeons = [0, 1, 2].map((idx) => {
    const g = new THREE.Group();
    const wl = addBgBox(g, 0.22, 0.03, 0.09, -0.11, 0, 0, 0x64748b);
    const wr = addBgBox(g, 0.22, 0.03, 0.09, 0.11, 0, 0, 0x64748b);
    root.add(g);
    return { group: g, wl, wr, cx: -9.8, cz: parkZ, r: 2.2 + idx * 0.9, speed: 0.35 + idx * 0.05, phase: idx * 2.1 };
  });

  return (simTime: number) => {
    updateLanes(lanes, baseY, simTime);
    for (const pf of puffs) {
      const cycle = (((simTime * 0.22 + pf.phase) % 1) + 1) % 1;
      pf.mesh.position.y = baseY + 0.5 + cycle * 2.2;
      pf.mesh.position.x = pf.baseX + Math.sin(simTime * 0.8 + pf.phase) * 0.22 + cycle * 0.4;
      pf.mesh.scale.setScalar(0.75 + cycle * 1.2);
      pf.mat.opacity = Math.sin(cycle * Math.PI) * 0.22;
    }
    for (const p of pigeons) {
      const a = simTime * p.speed + p.phase;
      p.group.position.set(p.cx + Math.cos(a) * p.r, baseY + 3.4 + Math.sin(a * 2.0) * 0.25, p.cz + Math.sin(a) * p.r);
      p.group.rotation.y = -a;
      const flap = Math.sin(simTime * 11 + p.phase) * 0.38;
      p.wl.rotation.z = flap;
      p.wr.rotation.z = -flap;
    }
  };
}

export function createCitySurround(
  city: CityConfig,
  rows: number,
  cols: number,
  tilePitch: number
): { group: THREE.Group; update: SurroundUpdater } {
  const group = new THREE.Group();
  const half = (Math.max(rows, cols) * tilePitch) / 2;

  let update: SurroundUpdater;
  if (city.id === 'kyoto') {
    update = buildKyotoSurround(group, half);
  } else if (city.id === 'tokyo') {
    update = buildTokyoSurround(group, half);
  } else if (city.id === 'hongkong') {
    update = buildHongKongSurround(group, half);
  } else {
    update = buildNycSurround(group, half);
  }

  return { group, update };
}
