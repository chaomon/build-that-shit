import * as THREE from 'three';
import type { CityConfig, CityId, TileKind } from '../types';
import { buildHongKongTile } from './hongkong';
import { buildKyotoTile } from './kyoto';
import { buildNycTile } from './nyc';
import { addBox, addContactShadow, addStoneLantern, addSuperCrown, addVoxelTree } from './primitives';
import { buildTokyoTile } from './tokyo';

export { addBox, getVoxelMat } from './primitives';
export { createCitySurround, type SurroundUpdater } from './surround';

export function createDioramaBase(city: CityConfig, gridSize: number, tilePitch: number): THREE.Group {
  const root = new THREE.Group();
  const span = gridSize * tilePitch;
  const half = span / 2;

  const slabColor = city.isNight
    ? 0x0b152b
    : city.id === 'kyoto'
      ? 0x5c4b3b
      : city.id === 'hongkong'
        ? 0x15544e
        : 0x3b3f46;
  addBox(root, span + 1.9, 0.9, 1.9 + span, 0, -0.6, 0, slabColor, {
    castShadow: false,
    receiveShadow: true
  });
  addBox(root, span + 1.24, 0.24, span + 1.24, 0, -0.15, 0, city.curbColor, {
    castShadow: false,
    receiveShadow: true
  });
  addBox(root, span + 2.4, 0.28, span + 2.4, 0, -1.08, 0, city.groundColor, {
    castShadow: false,
    receiveShadow: true
  });

  const padSize = tilePitch - 0.1;
  for (let r = 0; r < gridSize; r++) {
    for (let c = 0; c < gridSize; c++) {
      const wx = (c - (gridSize - 1) / 2) * tilePitch;
      const wz = (r - (gridSize - 1) / 2) * tilePitch;
      const isStore = r === 0 && c === 0;
      if (isStore) {
        const depotCol = city.isNight ? 0x172554 : city.id === 'kyoto' ? 0x7c5c3e : 0x334155;
        addBox(root, padSize, 0.12, padSize, wx, -0.06, wz, depotCol, {
          castShadow: false,
          receiveShadow: true
        });
        const trimCol = city.isNight ? 0x38bdf8 : 0xfbbf24;
        const off = padSize / 2 - 0.07;
        addBox(root, padSize, 0.09, 0.13, wx, 0.045, wz + off, trimCol, {
          emissive: trimCol,
          emissiveIntensity: 0.52,
          castShadow: false
        });
        addBox(root, padSize, 0.09, 0.13, wx, 0.045, wz - off, trimCol, {
          emissive: trimCol,
          emissiveIntensity: 0.52,
          castShadow: false
        });
        addBox(root, 0.13, 0.09, padSize - 0.22, wx + off, 0.045, wz, trimCol, {
          emissive: trimCol,
          emissiveIntensity: 0.52,
          castShadow: false
        });
        addBox(root, 0.13, 0.09, padSize - 0.22, wx - off, 0.045, wz, trimCol, {
          emissive: trimCol,
          emissiveIntensity: 0.52,
          castShadow: false
        });
        for (const sx of [-1, 1]) {
          for (const sz of [-1, 1]) {
            addBox(root, 0.16, 0.3, 0.16, wx + sx * off, 0.18, wz + sz * off, trimCol, {
              emissive: trimCol,
              emissiveIntensity: 0.42
            });
          }
        }
      } else {
        const isLight = (r + c) % 2 === 0;
        addBox(root, padSize, 0.12, padSize, wx, -0.06, wz, isLight ? city.boardTileLight : city.boardTileDark, {
          castShadow: false,
          receiveShadow: true
        });
      }
    }
  }

  const rim = half + 0.68;
  const far = half + 0.96;
  if (city.id === 'kyoto') {
    addBox(root, span + 1.8, 0.16, 0.58, 0, -0.78, far + 0.05, 0x38a3a5, { castShadow: false });
    addBox(root, 0.58, 0.16, span + 1.22, far + 0.05, -0.78, -0.29, 0x38a3a5, { castShadow: false });
    addStoneLantern(root, -rim, rim, 0.88);
    addStoneLantern(root, rim, -rim, 0.88);
    addVoxelTree(root, -rim - 0.1, -rim - 0.1, 0.68, [0xf9a8d4, 0xf472b6, 0xfce7f3], 0x5c3d2e, 0.78);
    [
      [rim + 0.12, rim + 0.06, 1.35],
      [rim - 0.08, rim + 0.18, 1.08],
      [rim + 0.22, rim - 0.12, 1.2]
    ].forEach(([bx, bz, bh]) => {
      addBox(root, 0.11, bh, 0.11, bx, bh / 2 - 0.05, bz, 0x4caf50);
      addBox(root, 0.36, 0.24, 0.36, bx, bh + 0.04, bz, 0x388e3c);
    });
  } else if (city.id === 'tokyo') {
    addBox(root, span + 1.12, 0.08, 0.09, 0, -0.02, rim - 0.08, 0x38bdf8, {
      emissive: 0x38bdf8,
      emissiveIntensity: 1.05,
      castShadow: false
    });
    addBox(root, span + 1.12, 0.08, 0.09, 0, -0.02, -rim + 0.08, 0xf43f5e, {
      emissive: 0xf43f5e,
      emissiveIntensity: 1.05,
      castShadow: false
    });
    addBox(root, 0.09, 0.08, span + 0.94, rim - 0.08, -0.02, 0, 0xf43f5e, {
      emissive: 0xf43f5e,
      emissiveIntensity: 1.05,
      castShadow: false
    });
    addBox(root, 0.09, 0.08, span + 0.94, -rim + 0.08, -0.02, 0, 0x38bdf8, {
      emissive: 0x38bdf8,
      emissiveIntensity: 1.05,
      castShadow: false
    });
    for (const [cx, cz, col] of [
      [-rim, -rim, 0x38bdf8],
      [rim, -rim, 0xf43f5e],
      [-rim, rim, 0x10b981],
      [rim, rim, 0xfacc15]
    ] as Array<[number, number, number]>) {
      addBox(root, 0.18, 0.76, 0.18, cx, 0.25, cz, 0x1e293b);
      addBox(root, 0.26, 0.3, 0.26, cx, 0.74, cz, col, {
        emissive: col,
        emissiveIntensity: 1.2
      });
    }
  } else if (city.id === 'hongkong') {
    addBox(root, span + 0.4, 0.03, 0.16, 0, 0.005, half + 0.22, 0xd9a441, { castShadow: false });
    addBox(root, 0.16, 0.03, span + 0.24, half + 0.22, 0.005, -0.08, 0xd9a441, { castShadow: false });
    addBox(root, span + 1.8, 0.14, 0.62, 0, -0.78, far + 0.06, 0x0d9488, { castShadow: false });
    addBox(root, 0.62, 0.14, span + 1.18, far + 0.06, -0.78, -0.31, 0x0d9488, { castShadow: false });
    for (const [cx, cz] of [
      [-rim, -rim],
      [rim, -rim],
      [-rim, rim],
      [rim, rim]
    ]) {
      addBox(root, 0.18, 0.52, 0.18, cx, 0.2, cz, 0xdc2626);
      addBox(root, 0.26, 0.12, 0.26, cx, 0.5, cz, 0xfacc15);
    }
  } else {
    for (let i = -2; i <= 2; i += 2) {
      addBox(root, 1.3, 0.04, 0.18, i * tilePitch, 0.005, half + 0.22, 0xeab308, { castShadow: false });
      addBox(root, 0.18, 0.04, 1.3, half + 0.22, 0.005, i * tilePitch, 0xeab308, { castShadow: false });
    }
    addBox(root, 1.15, 0.03, 0.36, -1.6, 0.005, -half - 0.24, 0x2d333b, { castShadow: false });
    addBox(root, 0.36, 0.03, 1.15, -half - 0.24, 0.005, 1.6, 0x2d333b, { castShadow: false });
    addBox(root, 0.18, 0.38, 0.18, rim, 0.12, rim, 0xdc2626);
    addBox(root, 0.13, 0.94, 0.13, -rim, 0.36, -rim, 0x1e293b);
    addBox(root, 0.24, 0.24, 0.24, -rim, 0.92, -rim, 0xfef08a, {
      emissive: 0xfbbf24,
      emissiveIntensity: 0.78
    });
  }

  return root;
}

export function createTileMesh(
  cityId: CityId,
  kind: TileKind | 'crystal' | 'bot',
  isSuper: boolean
): THREE.Group {
  const group = new THREE.Group();
  const isFloating = kind === 'b8' || kind === 'b9' || kind === 'crystal';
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

export function createAttractBoardLayout(): Array<{
  r: number;
  c: number;
  kind: TileKind;
  isSuper?: boolean;
}> {
  return [
    { r: 1, c: 2, kind: 'b8', isSuper: true },
    { r: 1, c: 4, kind: 'b6' },
    { r: 2, c: 1, kind: 'b7' },
    { r: 2, c: 3, kind: 'b5' },
    { r: 2, c: 5, kind: 'shrine2' },
    { r: 3, c: 2, kind: 'b4' },
    { r: 3, c: 4, kind: 'b3' },
    { r: 4, c: 1, kind: 'b3' },
    { r: 4, c: 3, kind: 'bear' },
    { r: 4, c: 5, kind: 'mountain' },
    { r: 5, c: 2, kind: 'b2' },
    { r: 5, c: 4, kind: 'chest' },
    { r: 3, c: 0, kind: 'ninja' },
    { r: 1, c: 1, kind: 'b1' },
    { r: 0, c: 3, kind: 'b4' },
    { r: 0, c: 5, kind: 'shrine1' }
  ];
}
