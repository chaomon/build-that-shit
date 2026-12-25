import * as THREE from 'three';
import type { BoardFeatureCell, BoardFeatureKind, CityBoardLayout, CityConfig, CityId, TileKind } from '../types';
import { buildHongKongTile } from './hongkong';
import { buildKyotoTile } from './kyoto';
import { buildNycTile } from './nyc';
import { addBox, addContactShadow, addStoneLantern, addSuperCrown, addVoxelTree } from './primitives';
import { buildTokyoTile } from './tokyo';

export { addBox, getVoxelMat } from './primitives';
export { createCitySurround, type SurroundUpdater } from './surround';

type FeatureGroup = {
  kind: BoardFeatureKind;
  cells: BoardFeatureCell[];
};

function groupContiguousFeatures(features: BoardFeatureCell[]): FeatureGroup[] {
  const byKey = new Map<string, BoardFeatureCell>();
  for (const f of features) {
    byKey.set(`${f.r},${f.c}`, f);
  }
  const visited = new Set<string>();
  const groups: FeatureGroup[] = [];

  for (const start of features) {
    const startKey = `${start.r},${start.c}`;
    if (visited.has(startKey)) continue;
    visited.add(startKey);
    const queue: BoardFeatureCell[] = [start];
    const cells: BoardFeatureCell[] = [];
    while (queue.length > 0) {
      const cur = queue.shift()!;
      cells.push(cur);
      for (const [dr, dc] of [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1]
      ]) {
        const key = `${cur.r + dr},${cur.c + dc}`;
        if (visited.has(key)) continue;
        const next = byKey.get(key);
        if (next && next.kind === start.kind) {
          visited.add(key);
          queue.push(next);
        }
      }
    }
    groups.push({ kind: start.kind, cells });
  }
  return groups;
}

function buildFeatureGroup(
  root: THREE.Group,
  group: FeatureGroup,
  layout: CityBoardLayout,
  tilePitch: number
): void {
  const minR = Math.min(...group.cells.map((f) => f.r));
  const maxR = Math.max(...group.cells.map((f) => f.r));
  const minC = Math.min(...group.cells.map((f) => f.c));
  const maxC = Math.max(...group.cells.map((f) => f.c));

  const spanW = (maxC - minC + 1) * tilePitch - 0.12;
  const spanD = (maxR - minR + 1) * tilePitch - 0.12;
  const cx = ((minC + maxC) / 2 - (layout.cols - 1) / 2) * tilePitch;
  const cz = ((minR + maxR) / 2 - (layout.rows - 1) / 2) * tilePitch;

  if (group.kind === 'water') {
    // Seamless multi-tile Kyoto Zen Koi Pond (zero seam between cells!)
    const rimT = 0.16;
    const rimCol = 0x9b9487;
    // Continuous deep jade water basin (top = -0.015)
    addBox(root, spanW - rimT, 0.1, spanD - rimT, cx, -0.065, cz, 0x2b8f94, {
      castShadow: false,
      receiveShadow: false
    });
    // Shallow aqua edge highlight strips tucked just inside stone rim (top = -0.012)
    addBox(root, spanW - rimT - 0.08, 0.01, 0.12, cx, -0.017, cz - spanD / 2 + rimT + 0.04, 0x4db6b3, {
      castShadow: false
    });
    addBox(root, spanW - rimT - 0.08, 0.01, 0.12, cx, -0.017, cz + spanD / 2 - rimT - 0.04, 0x4db6b3, {
      castShadow: false
    });
    // Continuous stone coping rim (4 non-overlapping bars, top = +0.055)
    addBox(root, spanW, 0.14, rimT, cx, -0.015, cz - spanD / 2 + rimT / 2, rimCol, { castShadow: false });
    addBox(root, spanW, 0.14, rimT, cx, -0.015, cz + spanD / 2 - rimT / 2, rimCol, { castShadow: false });
    addBox(root, rimT, 0.14, spanD - rimT * 2, cx - spanW / 2 + rimT / 2, -0.015, cz, rimCol, { castShadow: false });
    addBox(root, rimT, 0.14, spanD - rimT * 2, cx + spanW / 2 - rimT / 2, -0.015, cz, rimCol, { castShadow: false });

    // Mossy stone boulders hugging top & bottom corners of the pond
    addBox(root, 0.36, 0.24, 0.3, cx - 0.38, 0.06, cz - spanD / 2 + 0.34, 0x78716c, { castShadow: false });
    addBox(root, 0.24, 0.1, 0.22, cx - 0.34, 0.18, cz - spanD / 2 + 0.34, 0x52b788, { castShadow: false });
    addBox(root, 0.32, 0.2, 0.26, cx + 0.38, 0.04, cz + spanD / 2 - 0.34, 0x78716c, { castShadow: false });

    // Floating lily pads & pink lotus blossoms in north and south lobes
    const padSpots: Array<[number, number, boolean]> = [
      [cx + 0.24, cz - spanD * 0.26, true],
      [cx - 0.22, cz + spanD * 0.27, true],
      [cx + 0.26, cz + spanD * 0.18, false]
    ];
    for (const [px, pz, withFlower] of padSpots) {
      addBox(root, 0.38, 0.025, 0.34, px, -0.008, pz, 0x40916c, { castShadow: false });
      if (withFlower) {
        addBox(root, 0.18, 0.08, 0.18, px, 0.032, pz, 0xf9a8d4, { castShadow: false });
        addBox(root, 0.08, 0.05, 0.08, px, 0.075, pz, 0xfef08a, { castShadow: false });
      }
    }

    // Two bright orange/cream koi fish swimming smoothly in opposite lobes
    const addPondKoi = (kx: number, kz: number, yaw: number) => {
      const k = new THREE.Group();
      k.position.set(kx, -0.006, kz);
      k.rotation.y = yaw;
      addBox(k, 0.3, 0.035, 0.12, 0, 0, 0, 0xf97316, { castShadow: false });
      addBox(k, 0.12, 0.04, 0.13, 0.08, 0.003, 0, 0xfaf0dc, { castShadow: false });
      addBox(k, 0.12, 0.025, 0.09, -0.18, 0, 0, 0xf97316, { castShadow: false });
      root.add(k);
    };
    addPondKoi(cx - 0.18, cz - spanD * 0.2, 0.45);
    addPondKoi(cx + 0.18, cz + spanD * 0.31, -2.5);

    // Miniature arched vermilion wooden footbridge spanning horizontally across the center
    const bridgeW = spanW + 0.14;
    addBox(root, bridgeW, 0.08, 0.62, cx, 0.14, cz, 0xb89c82, { castShadow: false });
    addBox(root, bridgeW * 0.56, 0.05, 0.64, cx, 0.19, cz, 0xc7ac91, { castShadow: false });
    for (const sz of [-0.28, 0.28]) {
      addBox(root, bridgeW, 0.08, 0.07, cx, 0.31, cz + sz, 0xc93b2b, { castShadow: false });
      for (const sx of [-bridgeW / 2 + 0.1, 0, bridgeW / 2 - 0.1]) {
        addBox(root, 0.09, 0.32, 0.09, cx + sx, 0.3, cz + sz, 0x991b1b, { castShadow: false });
      }
    }
  } else if (group.kind === 'harbor') {
    // Seamless recessed Hong Kong harbor water cutout (top = -0.045, clearly below playable 0.00!)
    addBox(root, spanW + 0.08, 0.2, spanD + 0.08, cx, -0.145, cz, 0x1b6f6a, {
      castShadow: false,
      receiveShadow: false
    });
    // Pale sea-foam trim bars (top = -0.036)
    addBox(root, spanW - 0.12, 0.016, 0.12, cx, -0.044, cz - spanD / 2 + 0.12, 0x99d1cd, { castShadow: false });
    addBox(root, spanW - 0.12, 0.016, 0.12, cx, -0.044, cz + spanD / 2 - 0.12, 0x99d1cd, { castShadow: false });
    addBox(root, 0.12, 0.016, spanD - 0.28, cx - spanW / 2 + 0.12, -0.044, cz, 0x99d1cd, { castShadow: false });

    // Wooden pier fender beams, corner pilings & yellow/black harbor bollards on playable sides
    const harborSet = new Set(group.cells.map((c) => `${c.r},${c.c}`));
    for (const cell of group.cells) {
      const wx = (cell.c - (layout.cols - 1) / 2) * tilePitch;
      const wz = (cell.r - (layout.rows - 1) / 2) * tilePitch;
      const off = tilePitch / 2 - 0.1;
      const sides: Array<[number, number, number, number, number, number]> = [
        [0, -1, wx, wz - off, tilePitch - 0.14, 0.12],
        [0, 1, wx, wz + off, tilePitch - 0.14, 0.12],
        [-1, 0, wx - off, wz, 0.12, tilePitch - 0.14],
        [1, 0, wx + off, wz, 0.12, tilePitch - 0.14]
      ];
      for (const [dr, dc, bx, bz, bw, bd] of sides) {
        const nr = cell.r + dc;
        const nc = cell.c + dr;
        const inBounds = nr >= 0 && nr < layout.rows && nc >= 0 && nc < layout.cols;
        if (inBounds && !harborSet.has(`${nr},${nc}`)) {
          addBox(root, bw, 0.14, bd, bx, 0.02, bz, 0x7c4d35, { castShadow: false });
          // Yellow/black harbor mooring bollard
          addBox(root, 0.14, 0.18, 0.14, bx, 0.14, bz, 0x1e293b, { castShadow: false });
          addBox(root, 0.16, 0.08, 0.16, bx, 0.24, bz, 0xfacc15, { castShadow: false });
        }
      }
    }

    // Timber corner pilings
    addBox(root, 0.18, 0.34, 0.18, cx - spanW / 2 + 0.18, 0.04, cz - spanD / 2 + 0.18, 0x5c3825, { castShadow: false });
    addBox(root, 0.18, 0.34, 0.18, cx + spanW / 2 - 0.18, 0.04, cz + spanD / 2 - 0.18, 0x5c3825, { castShadow: false });

    // Moored miniature wooden sampan boat in multi-tile harbor cove!
    if (group.cells.length >= 2) {
      const boat = new THREE.Group();
      boat.position.set(cx + 0.06, -0.02, cz);
      boat.rotation.y = Math.PI / 2 - 0.15;
      addBox(boat, 1.38, 0.14, 0.56, 0, 0.07, 0, 0x7c4d35, { castShadow: false });
      addBox(boat, 1.12, 0.08, 0.42, 0, 0.15, 0, 0xa47148, { castShadow: false });
      addBox(boat, 0.68, 0.22, 0.48, -0.06, 0.24, 0, 0xc24943, { castShadow: false }); // muted red canopy
      addBox(boat, 0.72, 0.06, 0.44, -0.06, 0.36, 0, 0xfacc15, { castShadow: false });
      root.add(boat);
    }
  } else if (group.kind === 'crossing') {
    // Tokyo Shibuya Scramble Crossing: unmistakable permanent street intersection!
    addBox(root, spanW, 0.12, spanD, cx, -0.072, cz, 0x1e293b, {
      castShadow: false,
      receiveShadow: true
    });
    // White crosswalk zebra bars (top = +0.005)
    for (let i = -2; i <= 2; i++) {
      addBox(root, 0.13, 0.014, spanD - 0.34, cx + i * 0.25, -0.002, cz, 0xe2e8f0, {
        emissive: 0x94a3b8,
        emissiveIntensity: 0.22,
        castShadow: false
      });
    }
    // Glowing cyan X-scramble diagonals (top = +0.009, zero z-fight!)
    for (const ang of [Math.PI / 4, -Math.PI / 4]) {
      const diag = addBox(root, 0.13, 0.016, spanD - 0.24, cx, 0.001, cz, 0x38bdf8, {
        emissive: 0x38bdf8,
        emissiveIntensity: 0.72,
        castShadow: false
      });
      diag.rotation.y = ang;
    }
    // 4 glowing corner neon bollards
    const offX = spanW / 2 - 0.11;
    const offZ = spanD / 2 - 0.11;
    for (const [sx, sz, col] of [
      [-1, -1, 0x38bdf8],
      [1, -1, 0xf43f5e],
      [-1, 1, 0xf43f5e],
      [1, 1, 0x38bdf8]
    ] as Array<[number, number, number]>) {
      addBox(root, 0.12, 0.28, 0.12, cx + sx * offX, 0.14, cz + sz * offZ, col, {
        emissive: col,
        emissiveIntensity: 0.9,
        castShadow: false
      });
    }
    // 2 diagonally opposite miniature pedestrian traffic signal poles (top = +0.72)
    for (const [sx, sz, lightCol] of [
      [-1, -1, 0x38bdf8],
      [1, 1, 0xf43f5e]
    ] as Array<[number, number, number]>) {
      const px = cx + sx * (offX - 0.02);
      const pz = cz + sz * (offZ - 0.02);
      addBox(root, 0.07, 0.7, 0.07, px, 0.35, pz, 0x334155, { castShadow: false });
      addBox(root, 0.22, 0.16, 0.14, px, 0.64, pz, 0x0f172a, { castShadow: false });
      addBox(root, 0.12, 0.1, 0.16, px, 0.64, pz, lightCol, {
        emissive: lightCol,
        emissiveIntensity: 1.2,
        castShadow: false
      });
    }
  } else {
    // Seamless 3-tile NYC Central Park strip (zero seams between tiles!)
    addBox(root, spanW, 0.12, spanD, cx, -0.048, cz, 0x5c8b49, {
      castShadow: false,
      receiveShadow: true
    });
    // Low dark wrought-iron perimeter fence (4 non-overlapping edge bars, top = +0.20)
    const fCol = 0x2d333b;
    addBox(root, spanW - 0.06, 0.05, 0.05, cx, 0.14, cz - spanD / 2 + 0.05, fCol, { castShadow: false });
    addBox(root, spanW - 0.06, 0.05, 0.05, cx, 0.14, cz + spanD / 2 - 0.05, fCol, { castShadow: false });
    addBox(root, 0.05, 0.05, spanD - 0.14, cx - spanW / 2 + 0.05, 0.14, cz, fCol, { castShadow: false });
    addBox(root, 0.05, 0.05, spanD - 0.14, cx + spanW / 2 - 0.05, 0.14, cz, fCol, { castShadow: false });
    for (const fx of [cx - spanW / 2 + 0.05, cx - spanW / 6, cx + spanW / 6, cx + spanW / 2 - 0.05]) {
      for (const fz of [cz - spanD / 2 + 0.05, cz + spanD / 2 - 0.05]) {
        addBox(root, 0.09, 0.2, 0.09, fx, 0.1, fz, fCol, { castShadow: false });
      }
    }

    // Continuous sandy gravel footpath running end-to-end (top = +0.024)
    addBox(root, spanW - 0.24, 0.016, 0.34, cx, 0.016, cz + 0.32, 0xcbbf9e, { castShadow: false });

    // Center recessed park pond / fountain (rim top = +0.038, water top = +0.032)
    addBox(root, 1.38, 0.026, 0.72, cx, 0.025, cz - 0.22, 0xb8b2a6, { castShadow: false });
    addBox(root, 1.18, 0.02, 0.54, cx, 0.022, cz - 0.22, 0x3b8ea5, { castShadow: false });
    addBox(root, 0.16, 0.16, 0.16, cx, 0.09, cz - 0.22, 0xd6d3d1, { castShadow: false });
    addBox(root, 0.12, 0.1, 0.12, cx, 0.2, cz - 0.22, 0xbae6fd, {
      emissive: 0x38bdf8,
      emissiveIntensity: 0.45,
      castShadow: false
    });

    // Two miniature wooden benches flanking the center path
    for (const bx of [cx - 1.1, cx + 1.1]) {
      addBox(root, 0.5, 0.1, 0.16, bx, 0.07, cz + 0.38, 0x7c5a42, { castShadow: false });
      addBox(root, 0.5, 0.09, 0.06, bx, 0.14, cz + 0.44, 0x6b4b35, { castShadow: false });
    }

    // 5 lush layered green & golden-autumn park trees
    addVoxelTree(root, cx - 1.9, cz - 0.26, 0.02, [0x4e944f, 0x6ab04c, 0x82b366], 0x5c3d2e, 0.46);
    addVoxelTree(root, cx - 1.3, cz - 0.34, 0.02, [0xd97706, 0xb88b4b, 0x82b366], 0x5c3d2e, 0.38);
    addVoxelTree(root, cx - 0.92, cz + 0.02, 0.02, [0x4e944f, 0x6ab04c], 0x5c3d2e, 0.34);
    addVoxelTree(root, cx + 1.25, cz - 0.28, 0.02, [0xb88b4b, 0xd97706, 0x6ab04c], 0x5c3d2e, 0.42);
    addVoxelTree(root, cx + 1.9, cz - 0.2, 0.02, [0x4e944f, 0x6ab04c, 0x82b366], 0x5c3d2e, 0.44);
  }
}

export function createDioramaBase(city: CityConfig, layout: CityBoardLayout, tilePitch: number): THREE.Group {
  const root = new THREE.Group();
  const spanX = layout.cols * tilePitch;
  const spanZ = layout.rows * tilePitch;
  const halfX = spanX / 2;
  const halfZ = spanZ / 2;

  const featureMap = new Map<string, BoardFeatureKind>();
  for (const f of layout.features) {
    featureMap.set(`${f.r},${f.c}`, f.kind);
  }

  const slabColor = city.isNight
    ? 0x0b152b
    : city.id === 'kyoto'
      ? 0x5c4b3b
      : city.id === 'hongkong'
        ? 0x15544e
        : 0x3b3f46;

  addBox(root, spanX + 1.9, 0.9, spanZ + 1.9, 0, -0.6, 0, slabColor, {
    castShadow: false,
    receiveShadow: true
  });
  // Recessed curb so dark grout gaps between playable lots read crisply
  addBox(root, spanX + 1.24, 0.2, spanZ + 1.24, 0, -0.17, 0, city.curbColor, {
    castShadow: false,
    receiveShadow: true
  });
  addBox(root, spanX + 2.4, 0.28, spanZ + 2.4, 0, -1.08, 0, city.groundColor, {
    castShadow: false,
    receiveShadow: true
  });

  // Slightly lighter inner tabletop bevel tints so playable lots clearly look buildable
  const lightBevel = new THREE.Color(city.boardTileLight)
    .offsetHSL(0, 0, city.isNight ? 0.035 : 0.025)
    .getHex();
  const darkBevel = new THREE.Color(city.boardTileDark)
    .offsetHSL(0, 0, city.isNight ? 0.035 : 0.025)
    .getHex();

  const padSize = tilePitch - 0.16;
  for (let r = 0; r < layout.rows; r++) {
    for (let c = 0; c < layout.cols; c++) {
      if (featureMap.has(`${r},${c}`)) continue;
      const wx = (c - (layout.cols - 1) / 2) * tilePitch;
      const wz = (r - (layout.rows - 1) / 2) * tilePitch;
      const isLight = (r + c) % 2 === 0;
      addBox(root, padSize, 0.1, padSize, wx, -0.05, wz, isLight ? city.boardTileLight : city.boardTileDark, {
        castShadow: false,
        receiveShadow: true
      });
      addBox(root, padSize - 0.18, 0.012, padSize - 0.18, wx, -0.003, wz, isLight ? lightBevel : darkBevel, {
        castShadow: false,
        receiveShadow: true
      });
    }
  }

  // Render contiguous same-kind feature cells as seamless unified multi-tile landmarks
  const featureGroups = groupContiguousFeatures(layout.features);
  for (const fg of featureGroups) {
    buildFeatureGroup(root, fg, layout, tilePitch);
  }

  const rimX = halfX + 0.68;
  const rimZ = halfZ + 0.68;
  const farX = halfX + 0.96;
  const farZ = halfZ + 0.96;

  if (city.id === 'kyoto') {
    addBox(root, spanX + 1.8, 0.16, 0.58, 0, -0.78, farZ + 0.05, 0x38a3a5, { castShadow: false });
    addBox(root, 0.58, 0.16, spanZ + 1.22, farX + 0.05, -0.78, -0.29, 0x38a3a5, { castShadow: false });
    addStoneLantern(root, -rimX, rimZ, 0.88);
    addStoneLantern(root, rimX, -rimZ, 0.88);
    addVoxelTree(root, -rimX - 0.1, -rimZ - 0.1, 0.68, [0xf9a8d4, 0xf472b6, 0xfce7f3], 0x5c3d2e, 0.78);
    [
      [rimX + 0.12, rimZ + 0.06, 1.35],
      [rimX - 0.08, rimZ + 0.18, 1.08],
      [rimX + 0.22, rimZ - 0.12, 1.2]
    ].forEach(([bx, bz, bh]) => {
      addBox(root, 0.11, bh, 0.11, bx, bh / 2 - 0.05, bz, 0x4caf50);
      addBox(root, 0.36, 0.24, 0.36, bx, bh + 0.04, bz, 0x388e3c);
    });
  } else if (city.id === 'tokyo') {
    addBox(root, spanX + 1.12, 0.08, 0.09, 0, -0.02, rimZ - 0.08, 0x38bdf8, {
      emissive: 0x38bdf8,
      emissiveIntensity: 1.05,
      castShadow: false
    });
    addBox(root, spanX + 1.12, 0.08, 0.09, 0, -0.02, -rimZ + 0.08, 0xf43f5e, {
      emissive: 0xf43f5e,
      emissiveIntensity: 1.05,
      castShadow: false
    });
    addBox(root, 0.09, 0.08, spanZ + 0.94, rimX - 0.08, -0.02, 0, 0xf43f5e, {
      emissive: 0xf43f5e,
      emissiveIntensity: 1.05,
      castShadow: false
    });
    addBox(root, 0.09, 0.08, spanZ + 0.94, -rimX + 0.08, -0.02, 0, 0x38bdf8, {
      emissive: 0x38bdf8,
      emissiveIntensity: 1.05,
      castShadow: false
    });
    for (const [cx, cz, col] of [
      [-rimX, -rimZ, 0x38bdf8],
      [rimX, -rimZ, 0xf43f5e],
      [-rimX, rimZ, 0x10b981],
      [rimX, rimZ, 0xfacc15]
    ] as Array<[number, number, number]>) {
      addBox(root, 0.18, 0.76, 0.18, cx, 0.25, cz, 0x1e293b);
      addBox(root, 0.26, 0.3, 0.26, cx, 0.74, cz, col, {
        emissive: col,
        emissiveIntensity: 1.2
      });
    }
  } else if (city.id === 'hongkong') {
    addBox(root, spanX + 0.4, 0.03, 0.16, 0, 0.005, halfZ + 0.22, 0xd9a441, { castShadow: false });
    addBox(root, 0.16, 0.03, spanZ + 0.24, halfX + 0.22, 0.005, -0.08, 0xd9a441, { castShadow: false });
    addBox(root, spanX + 1.8, 0.14, 0.62, 0, -0.78, farZ + 0.06, 0x0d9488, { castShadow: false });
    addBox(root, 0.62, 0.14, spanZ + 1.18, farX + 0.06, -0.78, -0.31, 0x0d9488, { castShadow: false });
    for (const [cx, cz] of [
      [-rimX, -rimZ],
      [rimX, -rimZ],
      [-rimX, rimZ],
      [rimX, rimZ]
    ]) {
      addBox(root, 0.18, 0.52, 0.18, cx, 0.2, cz, 0xdc2626);
      addBox(root, 0.26, 0.12, 0.26, cx, 0.5, cz, 0xfacc15);
    }
  } else {
    for (let i = -2; i <= 2; i += 2) {
      addBox(root, 1.3, 0.04, 0.18, i * tilePitch, 0.005, halfZ + 0.22, 0xeab308, { castShadow: false });
      addBox(root, 0.18, 0.04, 1.3, halfX + 0.22, 0.005, i * tilePitch, 0xeab308, { castShadow: false });
    }
    addBox(root, 1.15, 0.03, 0.36, -1.6, 0.005, -halfZ - 0.24, 0x2d333b, { castShadow: false });
    addBox(root, 0.36, 0.03, 1.15, -halfX - 0.24, 0.005, 1.6, 0x2d333b, { castShadow: false });
    addBox(root, 0.18, 0.38, 0.18, rimX, 0.12, rimZ, 0xdc2626);
    addBox(root, 0.13, 0.94, 0.13, -rimX, 0.36, -rimZ, 0x1e293b);
    addBox(root, 0.24, 0.24, 0.24, -rimX, 0.92, -rimZ, 0xfef08a, {
      emissive: 0xfbbf24,
      emissiveIntensity: 0.78
    });
  }

  return root;
}

export function createTileMesh(
  cityId: CityId,
  kind: TileKind | 'blueprint' | 'crane',
  isSuper: boolean
): THREE.Group {
  const group = new THREE.Group();
  const isFloating = kind === 'b8' || kind === 'b9' || kind === 'blueprint';
  addContactShadow(group, isFloating ? 0.88 : kind === 'b1' ? 0.68 : 0.98);

  let topY = 1.0;
  if (cityId === 'kyoto') {
    topY = buildKyotoTile(group, kind);
  } else if (cityId === 'tokyo') {
    topY = buildTokyoTile(group, kind);
  } else if (cityId === 'hongkong') {
    topY = buildHongKongTile(group, kind);
  } else {
    topY = buildNycTile(group, kind);
  }

  if (isSuper) {
    addSuperCrown(group, topY);
  }

  return group;
}

export function createAttractBoardLayout(layout: CityBoardLayout): Array<{
  r: number;
  c: number;
  kind: TileKind | 'blueprint' | 'crane';
  isSuper?: boolean;
}> {
  const blocked = new Set(layout.features.map((f) => `${f.r},${f.c}`));
  const candidates: Array<{ r: number; c: number; kind: TileKind | 'blueprint' | 'crane'; isSuper?: boolean }> = [
    { r: 1, c: 2, kind: 'b8', isSuper: true },
    { r: 1, c: 4, kind: 'b6' },
    { r: 2, c: 1, kind: 'b7' },
    { r: 2, c: 3, kind: 'b5' },
    { r: 2, c: 5, kind: 'grand_landmark' },
    { r: 3, c: 2, kind: 'b4' },
    { r: 3, c: 4, kind: 'b3' },
    { r: 4, c: 1, kind: 'b3' },
    { r: 4, c: 3, kind: 'roamer' },
    { r: 4, c: 5, kind: 'b2' },
    { r: 5, c: 2, kind: 'b2' },
    { r: 5, c: 4, kind: 'b4' },
    { r: 3, c: 0, kind: 'jumper' },
    { r: 1, c: 1, kind: 'b1' },
    { r: 0, c: 3, kind: 'b4' },
    { r: 0, c: 5, kind: 'landmark' },
    { r: 5, c: 0, kind: 'crane' },
    { r: 0, c: 1, kind: 'blueprint' },
    { r: 6, c: 3, kind: 'b6' },
    { r: 6, c: 5, kind: 'b3' },
    { r: 4, c: 6, kind: 'b5' },
    { r: 2, c: 6, kind: 'b4' }
  ];
  return candidates.filter(
    (item) => item.r >= 0 && item.r < layout.rows && item.c >= 0 && item.c < layout.cols && !blocked.has(`${item.r},${item.c}`)
  );
}
