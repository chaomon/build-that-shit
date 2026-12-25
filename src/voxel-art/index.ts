import * as THREE from 'three';
import type { BoardFeatureKind, CityBoardLayout, CityConfig, CityId, TileKind } from '../types';
import { buildHongKongTile } from './hongkong';
import { buildKyotoTile } from './kyoto';
import { buildNycTile } from './nyc';
import { addBox, addContactShadow, addStoneLantern, addSuperCrown, addVoxelTree } from './primitives';
import { buildTokyoTile } from './tokyo';

export { addBox, getVoxelMat } from './primitives';
export { createCitySurround, type SurroundUpdater } from './surround';

function buildFeatureTile(
  root: THREE.Group,
  kind: BoardFeatureKind,
  wx: number,
  wz: number,
  padSize: number
): void {
  if (kind === 'water') {
    // Kyoto Zen Koi Pond tile: recessed stone basin + jade water + lily pad + pink lotus!
    addBox(root, padSize, 0.14, padSize, wx, -0.09, wz, 0x9b9589, { castShadow: false, receiveShadow: true });
    addBox(root, padSize - 0.18, 0.1, padSize - 0.18, wx, -0.05, wz, 0x38a3a5, {
      castShadow: false,
      receiveShadow: false
    });
    addBox(root, 0.42, 0.05, 0.38, wx - 0.24, 0.02, wz - 0.2, 0x40916c, { castShadow: false });
    addBox(root, 0.2, 0.12, 0.2, wx - 0.2, 0.08, wz - 0.2, 0xf9a8d4, { castShadow: false });
    // Tiny bright koi fish accent
    addBox(root, 0.28, 0.06, 0.12, wx + 0.22, 0.015, wz + 0.24, 0xf97316, { castShadow: false });
    addBox(root, 0.1, 0.07, 0.14, wx + 0.3, 0.02, wz + 0.24, 0xfaf0dc, { castShadow: false });
    // Subtle corner pond rock
    addBox(root, 0.32, 0.22, 0.26, wx + 0.42, 0.06, wz - 0.4, 0x78716c, { castShadow: false });
  } else if (kind === 'harbor') {
    // Hong Kong Waterfront Notched Cutout: deep jade harbor water + wooden pier pilings!
    addBox(root, padSize + 0.08, 0.2, padSize + 0.08, wx, -0.22, wz, 0x1b7a75, {
      castShadow: false,
      receiveShadow: false
    });
    addBox(root, 0.16, 0.34, 0.16, wx - 0.56, -0.02, wz - 0.56, 0x7c4d35, { castShadow: false });
    addBox(root, 0.16, 0.34, 0.16, wx + 0.56, -0.02, wz + 0.56, 0x7c4d35, { castShadow: false });
    addBox(root, 0.46, 0.04, 0.16, wx, -0.1, wz + 0.1, 0x99d1cd, { castShadow: false });
  } else if (kind === 'crossing') {
    // Tokyo Shibuya Scramble Crossing: dark asphalt + glowing crosswalk stripes + neon corner bollards!
    addBox(root, padSize, 0.12, padSize, wx, -0.06, wz, 0x1e293b, {
      castShadow: false,
      receiveShadow: true
    });
    for (let i = -2; i <= 2; i++) {
      addBox(root, 0.14, 0.03, padSize - 0.34, wx + i * 0.26, 0.015, wz, 0xe2e8f0, {
        emissive: 0x94a3b8,
        emissiveIntensity: 0.22,
        castShadow: false
      });
    }
    const diag = addBox(root, 0.14, 0.035, padSize - 0.28, wx, 0.022, wz, 0x38bdf8, {
      emissive: 0x38bdf8,
      emissiveIntensity: 0.65,
      castShadow: false
    });
    diag.rotation.y = Math.PI / 4;
    for (const [sx, sz, col] of [
      [-1, -1, 0x38bdf8],
      [1, -1, 0xf43f5e],
      [-1, 1, 0xf43f5e],
      [1, 1, 0x38bdf8]
    ] as Array<[number, number, number]>) {
      const off = padSize / 2 - 0.12;
      addBox(root, 0.12, 0.28, 0.12, wx + sx * off, 0.14, wz + sz * off, col, {
        emissive: col,
        emissiveIntensity: 0.9,
        castShadow: false
      });
    }
  } else {
    // NYC Central Park Strip: lush lawn + mini park trees + sandy edge + wooden bench!
    addBox(root, padSize, 0.12, padSize, wx, -0.06, wz, 0x5d8b4b, {
      castShadow: false,
      receiveShadow: true
    });
    addBox(root, padSize - 0.14, 0.05, 0.26, wx, 0.02, wz + 0.42, 0xcbbf9e, { castShadow: false });
    addVoxelTree(root, wx - 0.32, wz - 0.18, 0.02, [0x4e944f, 0x6ab04c, 0x82b366], 0x5c3d2e, 0.42);
    addVoxelTree(root, wx + 0.34, wz - 0.22, 0.02, [0xd97706, 0xb88b4b, 0x6ab04c], 0x5c3d2e, 0.36);
    addBox(root, 0.42, 0.1, 0.14, wx + 0.04, 0.09, wz + 0.36, 0x7c5a42, { castShadow: false });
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
  addBox(root, spanX + 1.24, 0.24, spanZ + 1.24, 0, -0.15, 0, city.curbColor, {
    castShadow: false,
    receiveShadow: true
  });
  addBox(root, spanX + 2.4, 0.28, spanZ + 2.4, 0, -1.08, 0, city.groundColor, {
    castShadow: false,
    receiveShadow: true
  });

  const padSize = tilePitch - 0.1;
  for (let r = 0; r < layout.rows; r++) {
    for (let c = 0; c < layout.cols; c++) {
      const wx = (c - (layout.cols - 1) / 2) * tilePitch;
      const wz = (r - (layout.rows - 1) / 2) * tilePitch;
      const feature = featureMap.get(`${r},${c}`);
      if (feature) {
        buildFeatureTile(root, feature, wx, wz, padSize);
      } else {
        const isLight = (r + c) % 2 === 0;
        addBox(root, padSize, 0.12, padSize, wx, -0.06, wz, isLight ? city.boardTileLight : city.boardTileDark, {
          castShadow: false,
          receiveShadow: true
        });
      }
    }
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
