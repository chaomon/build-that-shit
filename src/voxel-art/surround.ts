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

/** Returns position and heading tangent along a rounded-corner square loop at given perimeter progress [0..1). */
function sampleRectLoop(
  progress: number,
  halfW: number,
  halfD: number
): { x: number; z: number; yaw: number } {
  const w = halfW * 2;
  const d = halfD * 2;
  const perim = 2 * (w + d);
  let s = ((progress % 1) + 1) % 1 * perim;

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
  addBgBox(parent, 1.15 * scale, 0.52 * scale, 1.1 * scale, x, baseY + h + 0.14 * scale, z, c1);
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

function buildKyotoSurround(root: THREE.Group, half: number): SurroundUpdater {
  const rng = mulberry32(101);
  const baseY = -1.16;

  // Vast muted sage garden ground blending cleanly into warm cream fog
  root.add(buildSoftPlane(110, 110, baseY - 0.04, 0xb8bfa2));

  // Calm jade moat encircling the board island
  const moatInner = half + 1.55; // ~6.5
  const moatOuter = half + 3.65; // ~8.6
  const moatSpan = moatOuter * 2;
  const moatWidth = moatOuter - moatInner;
  const moatMid = (moatInner + moatOuter) / 2;
  const waterY = baseY + 0.01;
  const waterCol = 0x76aba6;
  addBgBox(root, moatSpan, 0.08, moatWidth, 0, waterY, moatMid, waterCol);
  addBgBox(root, moatSpan, 0.08, moatWidth, 0, waterY, -moatMid, waterCol);
  addBgBox(root, moatWidth, 0.08, moatSpan - moatWidth * 2, moatMid, waterY, 0, waterCol);
  addBgBox(root, moatWidth, 0.08, moatSpan - moatWidth * 2, -moatMid, waterY, 0, waterCol);

  // Subtle pale raked-zen gravel apron hugging the diorama base
  addBgBox(root, moatInner * 2 + 0.25, 0.06, moatInner * 2 + 0.25, 0, baseY + 0.02, 0, 0xddd1b8);
  // Soft inner foam/stone border along moat edges
  const stoneCol = 0xc5bca9;
  addBgBox(root, moatSpan + 0.3, 0.1, 0.24, 0, baseY + 0.03, moatOuter + 0.08, stoneCol);
  addBgBox(root, moatSpan + 0.3, 0.1, 0.24, 0, baseY + 0.03, -moatOuter - 0.08, stoneCol);
  addBgBox(root, 0.24, 0.1, moatSpan + 0.3, moatOuter + 0.08, baseY + 0.03, 0, stoneCol);
  addBgBox(root, 0.24, 0.1, moatSpan + 0.3, -moatOuter - 0.08, baseY + 0.03, 0, stoneCol);

  // Low-contrast arched wooden footbridges on left & back-right
  const addFootbridge = (bx: number, bz: number, rotateY: number) => {
    const g = new THREE.Group();
    g.position.set(bx, baseY + 0.08, bz);
    g.rotation.y = rotateY;
    addBgBox(g, 1.3, 0.14, 2.35, 0, 0.08, 0, 0xb89c82);
    addBgBox(g, 0.1, 0.28, 2.45, -0.58, 0.22, 0, 0xb96a57);
    addBgBox(g, 0.1, 0.28, 2.45, 0.58, 0.22, 0, 0xb96a57);
    for (const pz of [-0.95, 0, 0.95]) {
      addBgBox(g, 0.14, 0.36, 0.14, -0.58, 0.22, pz, 0x9e5443);
      addBgBox(g, 0.14, 0.36, 0.14, 0.58, 0.22, pz, 0x9e5443);
    }
    root.add(g);
  };
  addFootbridge(-moatMid, 1.2, Math.PI / 2);
  addFootbridge(1.8, -moatMid, 0);

  // Gentle mossy garden mounds & stepping stones around all 4 outer sides
  const hillCols = [0x9fae8a, 0xa8b694, 0x94a47e];
  const hillSpots: Array<[number, number, number, number, number]> = [
    [-12.5, -9.5, 5.2, 1.1, 4.4],
    [13.0, -8.5, 5.8, 1.25, 4.8],
    [-13.5, 4.5, 4.8, 0.95, 5.4],
    [12.8, 6.2, 5.2, 1.05, 5.0],
    [-4.5, -13.2, 6.4, 1.15, 4.2],
    [5.8, -13.8, 5.6, 1.0, 4.0],
    [-8.2, 12.6, 4.8, 0.9, 3.8],
    [8.8, 12.4, 5.2, 0.95, 4.2]
  ];
  for (const [hx, hz, hw, hh, hd] of hillSpots) {
    const col = hillCols[Math.floor(rng() * hillCols.length)];
    addBgBox(root, hw, hh, hd, hx, baseY + hh / 2 - 0.1, hz, col);
    addBgBox(root, hw * 0.62, hh * 0.55, hd * 0.62, hx + (rng() - 0.5) * 0.6, baseY + hh * 0.9, hz, col);
  }

  // Soft muted sakura & bamboo trees scattered cleanly outside the moat
  const sakuraPalette = [0xebc4d2, 0xe2b1c2, 0xf2dae3];
  const bambooPalette = [0x88a982, 0x7a9c75, 0x96b38f];
  for (let i = 0; i < 30; i++) {
    const angle = (i / 30) * Math.PI * 2 + (rng() - 0.5) * 0.18;
    const dist = moatOuter + 1.6 + rng() * 8.5;
    const tx = Math.cos(angle) * dist;
    const tz = Math.sin(angle) * dist;
    if (Math.abs(tx) < moatOuter + 0.9 && Math.abs(tz) < moatOuter + 0.9) continue;
    if (rng() < 0.42) {
      addSoftTreeCluster(root, tx, tz, baseY, sakuraPalette, 0x8a7263, 0.85 + rng() * 0.45, rng);
    } else {
      // Muted bamboo tuft
      const count = 2 + Math.floor(rng() * 2);
      for (let b = 0; b < count; b++) {
        const bh = 1.0 + rng() * 1.1;
        const bx = tx + (rng() - 0.5) * 0.6;
        const bz = tz + (rng() - 0.5) * 0.6;
        const col = bambooPalette[Math.floor(rng() * bambooPalette.length)];
        addBgBox(root, 0.12, bh, 0.12, bx, baseY + bh / 2, bz, 0x6f8f69);
        addBgBox(root, 0.52, 0.28, 0.52, bx, baseY + bh + 0.06, bz, col);
      }
    }
  }

  // Subtle flat lily pads on the moat
  for (let i = 0; i < 10; i++) {
    const p = sampleRectLoop((i + rng() * 0.5) / 10, moatMid + (rng() - 0.5) * 0.9, moatMid + (rng() - 0.5) * 0.9);
    const padCol = i % 3 === 0 ? 0x63916e : 0x71a07c;
    addBgBox(root, 0.42, 0.04, 0.38, p.x, waterY + 0.045, p.z, padCol);
    if (i % 4 === 0) {
      addBgBox(root, 0.16, 0.08, 0.16, p.x + 0.04, waterY + 0.09, p.z, 0xf2c6d4);
    }
  }

  // Animated Koi fish gliding leisurely through the moat
  type Koi = { group: THREE.Group; tail: THREE.Mesh; progress: number; speed: number; offset: number; dir: 1 | -1 };
  const kois: Koi[] = [];
  const koiColors = [0xdc775e, 0xf5ebd6, 0xe39b56, 0xc95f50, 0xf4d2b8, 0xd98062];
  for (let i = 0; i < 6; i++) {
    const g = new THREE.Group();
    const col = koiColors[i % koiColors.length];
    addBgBox(g, 0.42, 0.08, 0.18, 0, 0, 0, col);
    addBgBox(g, 0.16, 0.09, 0.2, 0.1, 0.01, 0, i % 2 === 0 ? 0xfaf0dc : col);
    const tail = addBgBox(g, 0.18, 0.05, 0.12, -0.26, 0, 0, col);
    g.position.y = waterY + 0.06;
    root.add(g);
    kois.push({
      group: g,
      tail,
      progress: i / 6,
      speed: 0.014 + (i % 3) * 0.004,
      offset: (i % 2 === 0 ? -0.35 : 0.35),
      dir: i % 2 === 0 ? 1 : -1
    });
  }

  // Soft expanding water ripples
  type Ripple = { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; phase: number; speed: number };
  const ripples: Ripple[] = [];
  const rippleGeo = new THREE.RingGeometry(0.18, 0.26, 20);
  rippleGeo.rotateX(-Math.PI / 2);
  for (let i = 0; i < 4; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xe6f4f1,
      transparent: true,
      opacity: 0.25,
      depthWrite: false
    });
    const mesh = new THREE.Mesh(rippleGeo, mat);
    const p = sampleRectLoop((i + 0.3) / 4, moatMid, moatMid);
    mesh.position.set(p.x, waterY + 0.055, p.z);
    root.add(mesh);
    ripples.push({ mesh, mat, phase: i * 1.4, speed: 0.35 + i * 0.04 });
  }

  return (simTime: number, dt: number) => {
    for (const k of kois) {
      k.progress += k.speed * k.dir * dt;
      const p = sampleRectLoop(k.progress, moatMid + k.offset, moatMid + k.offset);
      k.group.position.x = p.x;
      k.group.position.z = p.z;
      k.group.rotation.y = p.yaw + (k.dir === 1 ? 0 : Math.PI);
      k.tail.rotation.y = Math.sin(simTime * 5.2 + k.offset * 10) * 0.35;
    }
    for (const rp of ripples) {
      const cycle = ((simTime * rp.speed + rp.phase) % 1 + 1) % 1;
      rp.mesh.scale.setScalar(0.6 + cycle * 2.2);
      rp.mat.opacity = (1 - cycle) * 0.26;
    }
  };
}

function buildTokyoSurround(root: THREE.Group, half: number): SurroundUpdater {
  const rng = mulberry32(202);
  const baseY = -1.16;

  // Vast deep slate ground receding seamlessly into midnight fog
  root.add(buildSoftPlane(120, 120, baseY - 0.04, 0x091124));

  // Recessed dark avenue ring wrapping the board plaza
  const roadInner = half + 1.55;
  const roadOuter = half + 3.9;
  const roadMid = (roadInner + roadOuter) / 2;
  const roadW = roadOuter - roadInner;
  const roadSpan = roadOuter * 2;
  const roadCol = 0x162138;
  addBgBox(root, roadSpan, 0.06, roadW, 0, baseY + 0.01, roadMid, roadCol);
  addBgBox(root, roadSpan, 0.06, roadW, 0, baseY + 0.01, -roadMid, roadCol);
  addBgBox(root, roadW, 0.06, roadSpan - roadW * 2, roadMid, baseY + 0.01, 0, roadCol);
  addBgBox(root, roadW, 0.06, roadSpan - roadW * 2, -roadMid, baseY + 0.01, 0, roadCol);

  // Faint lane dash markings
  const dashCol = 0x33476b;
  for (let i = -3; i <= 3; i++) {
    const off = i * 2.1;
    addBgBox(root, 0.9, 0.07, 0.09, off, baseY + 0.02, roadMid, dashCol);
    addBgBox(root, 0.9, 0.07, 0.09, off, baseY + 0.02, -roadMid, dashCol);
    addBgBox(root, 0.09, 0.07, 0.9, roadMid, baseY + 0.02, off, dashCol);
    addBgBox(root, 0.09, 0.07, 0.9, -roadMid, baseY + 0.02, off, dashCol);
  }

  // Elevated railway track sweeping along the back (north) canyon edge
  const railZ = -roadOuter - 2.3;
  addBgBox(root, 48, 0.18, 0.95, 0, baseY + 0.85, railZ, 0x1d2942);
  addBgBox(root, 48, 0.06, 0.08, 0, baseY + 0.97, railZ + 0.34, 0x38527a);
  addBgBox(root, 48, 0.06, 0.08, 0, baseY + 0.97, railZ - 0.34, 0x38527a);
  for (let x = -18; x <= 18; x += 6) {
    addBgBox(root, 0.45, 0.9, 0.55, x, baseY + 0.4, railZ, 0x162138);
  }

  // Subtle distant rooftop silhouettes encircling all 4 flanks
  const towerCols = [0x111d36, 0x162442, 0x1a2a4d, 0x121e38];
  const winCols = [0x38bdf8, 0xf43f5e, 0xfacc15, 0x818cf8];
  const beacons: Array<{ mat: THREE.MeshBasicMaterial; phase: number }> = [];

  for (let i = 0; i < 40; i++) {
    const angle = (i / 40) * Math.PI * 2 + (rng() - 0.5) * 0.12;
    const dist = roadOuter + 2.1 + rng() * 9.5;
    const bx = Math.cos(angle) * dist;
    const bz = Math.sin(angle) * dist;
    if (Math.abs(bx) < roadOuter + 1.0 && Math.abs(bz) < roadOuter + 1.0) continue;
    // Keep narrow clearance around the elevated train line
    if (Math.abs(bz - railZ) < 1.35) continue;

    const bw = 1.6 + rng() * 2.1;
    const bd = 1.6 + rng() * 2.1;
    // Keep near buildings low so they don't tower over the board's edge
    const distFactor = Math.min(1, (dist - roadOuter) / 8);
    const bh = 0.8 + rng() * (1.2 + distFactor * 2.8);
    const col = towerCols[Math.floor(rng() * towerCols.length)];
    addBgBox(root, bw, bh, bd, bx, baseY + bh / 2, bz, col);
    // Faint rooftop AC unit or glowing rim strip
    if (rng() < 0.55) {
      addBgBox(root, bw * 0.42, 0.24, bd * 0.42, bx + (rng() - 0.5) * 0.3, baseY + bh + 0.12, bz, 0x203257);
    }
    if (rng() < 0.45) {
      const wc = winCols[Math.floor(rng() * winCols.length)];
      addBgBox(root, bw * 0.65, 0.08, 0.08, bx, baseY + bh - 0.14, bz + bd / 2 + 0.01, wc, {
        emissive: wc,
        emissiveIntensity: 0.48
      });
    }
    // Scattered soft glowing window dots facing camera
    if (rng() < 0.7) {
      const wc = winCols[Math.floor(rng() * winCols.length)];
      const dotCount = 1 + Math.floor(rng() * 3);
      for (let d = 0; d < dotCount; d++) {
        addBgBox(
          root,
          0.22,
          0.14,
          0.05,
          bx + (rng() - 0.5) * (bw * 0.62),
          baseY + 0.35 + rng() * Math.max(0.3, bh - 0.6),
          bz + bd / 2 + 0.02,
          wc,
          { emissive: wc, emissiveIntensity: 0.4 }
        );
      }
    }
    // Slow-blinking rooftop beacon on a few distant spires
    if (beacons.length < 4 && distFactor > 0.45 && rng() < 0.35) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.6 });
      const bMesh = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.18), mat);
      bMesh.position.set(bx, baseY + bh + 0.36, bz);
      root.add(bMesh);
      beacons.push({ mat, phase: rng() * Math.PI * 2 });
    }
  }

  // Tiny sleek voxel cars cruising the outer perimeter lanes
  type Car = { group: THREE.Group; progress: number; speed: number; laneOffset: number; dir: 1 | -1 };
  const cars: Car[] = [];
  const carColors = [0x334155, 0x475569, 0x1e293b, 0x64748b];
  for (let i = 0; i < 8; i++) {
    const g = new THREE.Group();
    const col = carColors[i % carColors.length];
    addBgBox(g, 0.62, 0.16, 0.32, 0, 0.09, 0, col);
    addBgBox(g, 0.3, 0.12, 0.28, -0.02, 0.21, 0, 0x1e293b);
    // Headlights (front = +x) & taillights (back = -x)
    addBgBox(g, 0.05, 0.07, 0.08, 0.32, 0.1, 0.09, 0xfef08a, { emissive: 0xfef08a, emissiveIntensity: 1.1 });
    addBgBox(g, 0.05, 0.07, 0.08, 0.32, 0.1, -0.09, 0xfef08a, { emissive: 0xfef08a, emissiveIntensity: 1.1 });
    addBgBox(g, 0.05, 0.07, 0.08, -0.32, 0.1, 0.09, 0xf43f5e, { emissive: 0xf43f5e, emissiveIntensity: 1.0 });
    addBgBox(g, 0.05, 0.07, 0.08, -0.32, 0.1, -0.09, 0xf43f5e, { emissive: 0xf43f5e, emissiveIntensity: 1.0 });
    g.position.y = baseY + 0.05;
    root.add(g);
    const dir: 1 | -1 = i % 2 === 0 ? 1 : -1;
    cars.push({
      group: g,
      progress: i / 8,
      speed: 0.024 + (i % 3) * 0.004,
      laneOffset: dir === 1 ? 0.55 : -0.55,
      dir
    });
  }

  // Elevated 5-car Shinjuku commuter train gliding slowly along the north track
  const trainGroup = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const cx = (i - 2) * 1.48;
    addBgBox(trainGroup, 1.32, 0.36, 0.52, cx, baseY + 1.15, railZ, 0x334b6e);
    addBgBox(trainGroup, 1.1, 0.14, 0.55, cx, baseY + 1.18, railZ, 0x7dd3fc, {
      emissive: 0x38bdf8,
      emissiveIntensity: 0.52
    });
    addBgBox(trainGroup, 1.34, 0.06, 0.56, cx, baseY + 1.35, railZ, 0x64748b);
  }
  root.add(trainGroup);

  return (simTime: number, dt: number) => {
    for (const c of cars) {
      c.progress += c.speed * c.dir * dt;
      const p = sampleRectLoop(c.progress, roadMid + c.laneOffset, roadMid + c.laneOffset);
      c.group.position.x = p.x;
      c.group.position.z = p.z;
      c.group.rotation.y = p.yaw + (c.dir === 1 ? 0 : Math.PI);
    }
    // Smooth continuous sweep of the elevated train left->right with wrap
    const span = 52;
    trainGroup.position.x = (((simTime * 2.4) % span) + span) % span - span / 2;
    for (const b of beacons) {
      b.mat.opacity = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(simTime * 2.2 + b.phase));
    }
  };
}

function buildHongKongSurround(root: THREE.Group, half: number): SurroundUpdater {
  const rng = mulberry32(303);
  const baseY = -1.16;

  // Vast calm Victoria Harbour jade-teal water extending to horizon fog
  root.add(buildSoftPlane(120, 120, baseY - 0.04, 0x3f8f8b));

  // Stone seawall promenade apron hugging the board island
  const wallOuter = half + 1.85;
  addBgBox(root, wallOuter * 2, 0.18, wallOuter * 2, 0, baseY + 0.04, 0, 0xbab4a7);
  // Pale sea-foam trim around the seawall
  addBgBox(root, wallOuter * 2 + 0.55, 0.05, wallOuter * 2 + 0.55, 0, baseY + 0.0, 0, 0x99d1cd);

  // Small concrete piers jutting out from left & right flanks
  addBgBox(root, 2.2, 0.2, 1.4, -wallOuter - 1.0, baseY + 0.06, 1.4, 0xa8a397);
  addBgBox(root, 2.2, 0.2, 1.4, wallOuter + 1.0, baseY + 0.06, -1.6, 0xa8a397);

  // Muted distant terraced hills & harbor skyline clusters well outside the water channel
  const hillCols = [0x6f9991, 0x7da29a, 0x628b84];
  const blockCols = [0xd0cdc3, 0xc0cbc8, 0xd8c8b6, 0xb8c4c7];

  const distantClusters: Array<[number, number, number, number]> = [
    [-16.5, -10.5, 6.2, 2.1],
    [16.8, -9.8, 6.8, 2.4],
    [-6.5, -15.6, 7.6, 1.9],
    [6.8, -15.8, 7.2, 2.2],
    [-17.2, 6.5, 5.4, 1.7],
    [17.0, 7.0, 5.8, 1.8]
  ];
  for (const [cx, cz, cw, ch] of distantClusters) {
    const hcol = hillCols[Math.floor(rng() * hillCols.length)];
    addBgBox(root, cw, ch, cw * 0.65, cx, baseY + ch / 2 - 0.1, cz, hcol);
    // Soft low-contrast pastel mid-rise silhouettes perched in front of the hills
    const n = 2 + Math.floor(rng() * 3);
    for (let j = 0; j < n; j++) {
      const bw = 1.0 + rng() * 1.1;
      const bd = 1.0 + rng() * 1.0;
      const bh = 1.4 + rng() * 2.1;
      const bx = cx + (rng() - 0.5) * (cw * 0.72);
      const bz = cz + (cz < 0 ? 1.8 : -1.8) + (rng() - 0.5) * 0.8;
      const bc = blockCols[Math.floor(rng() * blockCols.length)];
      addBgBox(root, bw, bh, bd, bx, baseY + bh / 2, bz, bc);
    }
  }

  // Animated Star Ferries & Red-Sail Junk Boats gliding across the harbor channel
  type Boat = { group: THREE.Group; wake: THREE.Mesh; progress: number; speed: number; halfW: number; halfD: number; dir: 1 | -1 };
  const boats: Boat[] = [];

  const createFerry = (): { group: THREE.Group; wake: THREE.Mesh } => {
    const g = new THREE.Group();
    const wake = addBgBox(g, 0.75, 0.03, 0.44, -0.95, -0.02, 0, 0xc9ebe8);
    addBgBox(g, 1.25, 0.22, 0.54, 0, 0.1, 0, 0x166534); // Star Ferry green hull
    addBgBox(g, 1.08, 0.22, 0.46, 0, 0.28, 0, 0xf5f0e6); // Cream upper deck
    addBgBox(g, 0.22, 0.18, 0.22, 0, 0.45, 0, 0x94a3b8); // Small funnel
    addBgBox(g, 0.24, 0.08, 0.24, 0, 0.55, 0, 0xf5f0e6);
    g.position.y = baseY + 0.03;
    root.add(g);
    return { group: g, wake };
  };

  const createJunk = (): { group: THREE.Group; wake: THREE.Mesh } => {
    const g = new THREE.Group();
    const wake = addBgBox(g, 0.6, 0.03, 0.34, -0.78, -0.02, 0, 0xc9ebe8);
    addBgBox(g, 1.02, 0.18, 0.42, 0, 0.09, 0, 0x7c4d35); // Wooden hull
    addBgBox(g, 0.07, 0.85, 0.07, 0.08, 0.52, 0, 0x5c3825);
    addBgBox(g, 0.48, 0.62, 0.08, 0.06, 0.56, 0, 0xc24943); // Iconic muted red sail
    addBgBox(g, 0.32, 0.42, 0.08, -0.28, 0.44, 0, 0xb03e39);
    g.position.y = baseY + 0.03;
    root.add(g);
    return { group: g, wake };
  };

  const configs: Array<{ kind: 'ferry' | 'junk'; p: number; spd: number; r: number; dir: 1 | -1 }> = [
    { kind: 'ferry', p: 0.14, spd: 0.011, r: wallOuter + 3.2, dir: 1 },
    { kind: 'ferry', p: 0.64, spd: 0.01, r: wallOuter + 3.4, dir: -1 },
    { kind: 'junk', p: 0.38, spd: 0.008, r: wallOuter + 5.1, dir: 1 },
    { kind: 'junk', p: 0.86, spd: 0.009, r: wallOuter + 5.3, dir: -1 }
  ];
  for (const cfg of configs) {
    const built = cfg.kind === 'ferry' ? createFerry() : createJunk();
    boats.push({
      group: built.group,
      wake: built.wake,
      progress: cfg.p,
      speed: cfg.spd,
      halfW: cfg.r,
      halfD: cfg.r,
      dir: cfg.dir
    });
  }

  // Gentle sunlight water-glint sparkles
  type Glint = { mat: THREE.MeshBasicMaterial; phase: number; speed: number };
  const glints: Glint[] = [];
  const glintGeo = new THREE.BoxGeometry(0.45, 0.03, 0.14);
  for (let i = 0; i < 14; i++) {
    const angle = (i / 14) * Math.PI * 2 + rng() * 0.3;
    const dist = wallOuter + 1.8 + rng() * 7.8;
    const mat = new THREE.MeshBasicMaterial({ color: 0xeafaf8, transparent: true, opacity: 0.25, depthWrite: false });
    const mesh = new THREE.Mesh(glintGeo, mat);
    mesh.position.set(Math.cos(angle) * dist, baseY + 0.025, Math.sin(angle) * dist);
    root.add(mesh);
    glints.push({ mat, phase: rng() * Math.PI * 2, speed: 0.8 + rng() * 0.8 });
  }

  return (simTime: number, dt: number) => {
    for (const b of boats) {
      b.progress += b.speed * b.dir * dt;
      const p = sampleRectLoop(b.progress, b.halfW, b.halfD);
      b.group.position.x = p.x;
      b.group.position.z = p.z;
      b.group.position.y = baseY + 0.03 + Math.sin(simTime * 1.8 + b.progress * 18) * 0.025;
      b.group.rotation.y = p.yaw + (b.dir === 1 ? 0 : Math.PI);
      b.wake.scale.x = 0.85 + Math.sin(simTime * 4.5 + b.progress * 25) * 0.15;
    }
    for (const gl of glints) {
      gl.mat.opacity = Math.max(0, Math.sin(simTime * gl.speed + gl.phase)) * 0.42;
    }
  };
}

function buildNycSurround(root: THREE.Group, half: number): SurroundUpdater {
  const rng = mulberry32(404);
  const baseY = -1.16;

  // Vast warm-slate Manhattan ground fading gently into golden-hour haze
  root.add(buildSoftPlane(120, 120, baseY - 0.04, 0x767b84));

  // Perimeter asphalt avenue ring
  const roadInner = half + 1.45;
  const roadOuter = half + 3.85;
  const roadMid = (roadInner + roadOuter) / 2;
  const roadW = roadOuter - roadInner;
  const roadSpan = roadOuter * 2;
  const asphaltCol = 0x5c626d;
  addBgBox(root, roadSpan, 0.06, roadW, 0, baseY + 0.01, roadMid, asphaltCol);
  addBgBox(root, roadSpan, 0.06, roadW, 0, baseY + 0.01, -roadMid, asphaltCol);
  addBgBox(root, roadW, 0.06, roadSpan - roadW * 2, roadMid, baseY + 0.01, 0, asphaltCol);
  addBgBox(root, roadW, 0.06, roadSpan - roadW * 2, -roadMid, baseY + 0.01, 0, asphaltCol);

  // Sidewalk concrete apron right around the diorama base
  addBgBox(root, roadInner * 2 + 0.15, 0.09, roadInner * 2 + 0.15, 0, baseY + 0.03, 0, 0xbab4aa);

  // Faded amber centerline dashes & corner crosswalk stripes
  const lineCol = 0xc9a959;
  const stripeCol = 0xd2cec4;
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
        addBgBox(root, 0.72, 0.07, 0.18, sx * (roadInner + 0.45), baseY + 0.02, sz * roadMid + k * 0.44, stripeCol);
      }
    }
  }

  // Recessed muted Central Park green strip along the north-west outer flank
  addBgBox(root, 12.0, 0.08, 6.2, -9.5, baseY + 0.02, -roadOuter - 4.4, 0x82996d);
  const parkCols = [0x6e8c5b, 0x7a9666, 0x8aa172];
  for (let i = 0; i < 9; i++) {
    const tx = -14.2 + rng() * 9.2;
    const tz = -roadOuter - 2.1 - rng() * 4.2;
    addSoftTreeCluster(root, tx, tz, baseY + 0.04, parkCols, 0x736052, 0.85 + rng() * 0.35, rng);
  }

  // Soft warm-hazed brownstone & midtown rooftop blocks encircling outer sides
  const blockCols = [0x998276, 0x878b94, 0xa89280, 0x7f8590];
  for (let i = 0; i < 34; i++) {
    const angle = (i / 34) * Math.PI * 2 + (rng() - 0.5) * 0.14;
    const dist = roadOuter + 2.2 + rng() * 9.2;
    const bx = Math.cos(angle) * dist;
    const bz = Math.sin(angle) * dist;
    if (Math.abs(bx) < roadOuter + 1.0 && Math.abs(bz) < roadOuter + 1.0) continue;
    // Leave Central Park strip open
    if (bx < -3.0 && bx > -16.0 && bz < -roadOuter - 0.8 && bz > -roadOuter - 7.8) continue;

    const bw = 1.8 + rng() * 2.1;
    const bd = 1.8 + rng() * 2.1;
    const distFactor = Math.min(1, (dist - roadOuter) / 8);
    const bh = 0.75 + rng() * (1.1 + distFactor * 2.4);
    const col = blockCols[Math.floor(rng() * blockCols.length)];
    addBgBox(root, bw, bh, bd, bx, baseY + bh / 2, bz, col);
    // Tiny iconic rooftop water tower on occasional buildings
    if (rng() < 0.28) {
      addBgBox(root, 0.42, 0.44, 0.42, bx + 0.25, baseY + bh + 0.28, bz - 0.2, 0x8f745a);
      addBgBox(root, 0.5, 0.14, 0.5, bx + 0.25, baseY + bh + 0.54, bz - 0.2, 0x6f6862);
    }
  }

  // Tiny yellow cabs & soft commuter cars cruising the outer perimeter avenues
  type Car = { group: THREE.Group; progress: number; speed: number; laneOffset: number; dir: 1 | -1 };
  const cars: Car[] = [];
  const carColors = [0xe4b838, 0xe4b838, 0xe4b838, 0x7b8594, 0xe4b838, 0xd8d3ca, 0xe4b838, 0x636c7a];
  for (let i = 0; i < carColors.length; i++) {
    const g = new THREE.Group();
    const col = carColors[i];
    addBgBox(g, 0.64, 0.16, 0.34, 0, 0.09, 0, col);
    addBgBox(g, 0.32, 0.12, 0.3, -0.02, 0.21, 0, 0x4b5563);
    if (col === 0xe4b838) {
      addBgBox(g, 0.14, 0.06, 0.16, -0.02, 0.29, 0, 0xfef08a);
    }
    g.position.y = baseY + 0.05;
    root.add(g);
    const dir: 1 | -1 = i % 2 === 0 ? 1 : -1;
    cars.push({
      group: g,
      progress: i / carColors.length,
      speed: 0.02 + (i % 3) * 0.004,
      laneOffset: dir === 1 ? 0.55 : -0.55,
      dir
    });
  }

  // Slow rooftop steam wisps drifting up from far avenue vents
  type SteamPuff = { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; baseX: number; baseZ: number; phase: number };
  const puffs: SteamPuff[] = [];
  const puffGeo = new THREE.BoxGeometry(0.45, 0.36, 0.45);
  const ventSpots: Array<[number, number]> = [
    [-roadOuter - 2.6, 4.2],
    [roadOuter + 2.8, -3.5],
    [4.4, -roadOuter - 2.6]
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

  return (simTime: number, dt: number) => {
    for (const c of cars) {
      c.progress += c.speed * c.dir * dt;
      const p = sampleRectLoop(c.progress, roadMid + c.laneOffset, roadMid + c.laneOffset);
      c.group.position.x = p.x;
      c.group.position.z = p.z;
      c.group.rotation.y = p.yaw + (c.dir === 1 ? 0 : Math.PI);
    }
    for (const pf of puffs) {
      const cycle = ((simTime * 0.22 + pf.phase) % 1 + 1) % 1;
      pf.mesh.position.y = baseY + 0.5 + cycle * 2.2;
      pf.mesh.position.x = pf.baseX + Math.sin(simTime * 0.8 + pf.phase) * 0.22 + cycle * 0.4;
      pf.mesh.scale.setScalar(0.75 + cycle * 1.2);
      pf.mat.opacity = Math.sin(cycle * Math.PI) * 0.22;
    }
  };
}

export function createCitySurround(
  city: CityConfig,
  gridSize: number,
  tilePitch: number
): { group: THREE.Group; update: SurroundUpdater } {
  const group = new THREE.Group();
  const half = (gridSize * tilePitch) / 2;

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
