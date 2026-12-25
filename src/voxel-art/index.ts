import * as THREE from 'three';
import type { BoardFeatureCell, BoardFeatureKind, CityBoardLayout, CityConfig, CityId, TileKind } from '../types';
import { buildHongKongTile } from './hongkong';
import { buildKyotoTile } from './kyoto';
import { buildNycTile } from './nyc';
import { addBox, addContactShadow, addStoneLantern, addSuperCrown, addVoxelTree } from './primitives';
import { buildTokyoTile } from './tokyo';

export { addBox, getVoxelMat } from './primitives';
export { createCitySurround, type SurroundUpdater } from './surround';

const BORDER_W = 0.24;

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

function getBorderRimStyle(
  city: CityConfig,
  isVertical: boolean
): { color: number; emissive: number; emissiveIntensity: number; h: number; y: number } {
  if (city.id === 'kyoto') {
    return { color: 0x6e5b49, emissive: 0x000000, emissiveIntensity: 0, h: 0.06, y: 0.015 };
  }
  if (city.id === 'tokyo') {
    const col = isVertical ? 0xf43f5e : 0x38bdf8;
    return { color: col, emissive: col, emissiveIntensity: 1.05, h: 0.07, y: 0.02 };
  }
  if (city.id === 'hongkong') {
    return { color: 0xd9a441, emissive: 0x000000, emissiveIntensity: 0, h: 0.06, y: 0.015 };
  }
  return { color: 0xa39f96, emissive: 0x000000, emissiveIntensity: 0, h: 0.06, y: 0.015 };
}

function addBorderSegment(
  root: THREE.Group,
  city: CityConfig,
  w: number,
  d: number,
  x: number,
  z: number,
  isVertical: boolean
): void {
  if (w <= 0.01 || d <= 0.01) return;
  // Raised border collar (top = -0.01)
  addBox(root, w, 0.26, d, x, -0.14, z, city.curbColor, {
    castShadow: false,
    receiveShadow: true
  });
  // Vertical island slab wall wrapping outer edges, C-indents & O-courtyards
  const slabColor = city.isNight
    ? 0x0b152b
    : city.id === 'kyoto'
      ? 0x5c4b3b
      : city.id === 'hongkong'
        ? 0x15544e
        : 0x3b3f46;
  addBox(root, w, 0.8, d, x, -0.67, z, slabColor, {
    castShadow: false,
    receiveShadow: true
  });
  // City-specific top rim accent
  const rim = getBorderRimStyle(city, isVertical);
  addBox(root, w, rim.h, d, x, rim.y, z, rim.color, {
    castShadow: false,
    receiveShadow: false,
    emissive: rim.emissive,
    emissiveIntensity: rim.emissiveIntensity
  });
  // NYC subtle amber curb stripe on top of Midtown stone border
  if (city.id === 'nyc') {
    const sw = isVertical ? 0.07 : Math.max(0.08, w - 0.16);
    const sd = isVertical ? Math.max(0.08, d - 0.16) : 0.07;
    addBox(root, sw, 0.02, sd, x, 0.055, z, 0xd9a441, { castShadow: false });
  }
}

function buildFeatureGroup(
  root: THREE.Group,
  group: FeatureGroup,
  layout: CityBoardLayout,
  playableSet: Set<string>,
  tilePitch: number
): void {
  const minR = Math.min(...group.cells.map((f) => f.r));
  const maxR = Math.max(...group.cells.map((f) => f.r));
  const minC = Math.min(...group.cells.map((f) => f.c));
  const maxC = Math.max(...group.cells.map((f) => f.c));

  // Compute exact carved-out opening inside the BORDER_W collars on sides bordering playable tiles
  const northTouches = group.cells.some((f) => f.r === minR && playableSet.has(`${f.r - 1},${f.c}`));
  const southTouches = group.cells.some((f) => f.r === maxR && playableSet.has(`${f.r + 1},${f.c}`));
  const westTouches = group.cells.some((f) => f.c === minC && playableSet.has(`${f.r},${f.c - 1}`));
  const eastTouches = group.cells.some((f) => f.c === maxC && playableSet.has(`${f.r},${f.c + 1}`));

  const outerMinX = (minC - layout.cols / 2) * tilePitch;
  const outerMaxX = (maxC + 1 - layout.cols / 2) * tilePitch;
  const outerMinZ = (minR - layout.rows / 2) * tilePitch;
  const outerMaxZ = (maxR + 1 - layout.rows / 2) * tilePitch;

  const innerMinX = outerMinX + (westTouches ? BORDER_W : 0);
  const innerMaxX = outerMaxX - (eastTouches ? BORDER_W : 0);
  const innerMinZ = outerMinZ + (northTouches ? BORDER_W : 0);
  const innerMaxZ = outerMaxZ - (southTouches ? BORDER_W : 0);

  const spanW = innerMaxX - innerMinX;
  const spanD = innerMaxZ - innerMinZ;
  const cx = (innerMinX + innerMaxX) / 2;
  const cz = (innerMinZ + innerMaxZ) / 2;

  if (group.kind === 'water') {
    // Kyoto Backwards-"C" Zen Koi Pond nestled inside the indented border (open on the west!)
    addBox(root, spanW + 0.04, 0.24, spanD + 0.04, cx, -0.36, cz, 0x2b8f94, {
      castShadow: false,
      receiveShadow: false
    });
    // Shallow aqua edge highlight along east/north/south rock wall
    addBox(root, spanW - 0.12, 0.02, 0.14, cx, -0.23, innerMinZ + 0.1, 0x4db6b3, { castShadow: false });
    addBox(root, spanW - 0.12, 0.02, 0.14, cx, -0.23, innerMaxZ - 0.1, 0x4db6b3, { castShadow: false });
    // Stepped mossy stones lining the carved-out pond bed
    addBox(root, 0.36, 0.26, 0.3, innerMaxX - 0.28, -0.18, innerMinZ + 0.3, 0x78716c, { castShadow: false });
    addBox(root, 0.24, 0.1, 0.22, innerMaxX - 0.24, -0.05, innerMinZ + 0.3, 0x52b788, { castShadow: false });
    addBox(root, 0.32, 0.22, 0.28, innerMaxX - 0.28, -0.2, innerMaxZ - 0.3, 0x78716c, { castShadow: false });
    // Floating lily pads & pink lotus blossoms
    const padSpots: Array<[number, number, boolean]> = [
      [cx + 0.18, cz - spanD * 0.25, true],
      [cx - 0.14, cz + spanD * 0.25, true],
      [cx + 0.2, cz + spanD * 0.18, false]
    ];
    for (const [px, pz, withFlower] of padSpots) {
      addBox(root, 0.36, 0.025, 0.32, px, -0.225, pz, 0x40916c, { castShadow: false });
      if (withFlower) {
        addBox(root, 0.18, 0.08, 0.18, px, -0.18, pz, 0xf9a8d4, { castShadow: false });
        addBox(root, 0.08, 0.05, 0.08, px, -0.135, pz, 0xfef08a, { castShadow: false });
      }
    }
    // Two bright orange/cream koi fish swimming inside the pond indent
    const addPondKoi = (kx: number, kz: number, yaw: number) => {
      const k = new THREE.Group();
      k.position.set(kx, -0.22, kz);
      k.rotation.y = yaw;
      addBox(k, 0.3, 0.035, 0.12, 0, 0, 0, 0xf97316, { castShadow: false });
      addBox(k, 0.12, 0.04, 0.13, 0.08, 0.003, 0, 0xfaf0dc, { castShadow: false });
      addBox(k, 0.12, 0.025, 0.09, -0.18, 0, 0, 0xf97316, { castShadow: false });
      root.add(k);
    };
    addPondKoi(cx - 0.12, cz - spanD * 0.2, 0.45);
    addPondKoi(cx + 0.16, cz + spanD * 0.3, -2.5);

    // Miniature arched vermilion wooden footbridge spanning inside the pond opening
    const bridgeW = Math.max(1.1, spanW + 0.08);
    addBox(root, bridgeW, 0.08, 0.62, cx, -0.02, cz, 0xb89c82, { castShadow: false });
    addBox(root, bridgeW * 0.56, 0.05, 0.64, cx, 0.03, cz, 0xc7ac91, { castShadow: false });
    for (const sz of [-0.28, 0.28]) {
      addBox(root, bridgeW, 0.08, 0.07, cx, 0.15, cz + sz, 0xc93b2b, { castShadow: false });
      for (const sx of [-bridgeW / 2 + 0.1, 0, bridgeW / 2 - 0.1]) {
        addBox(root, 0.09, 0.32, 0.09, cx + sx, 0.14, cz + sz, 0x991b1b, { castShadow: false });
      }
    }
    // Cascading jade stream lip linking the indented pond down into Kyoto's outer west stream/moat
    addBox(root, 0.36, 0.9, spanD * 0.52, outerMinX - 0.12, -0.78, cz, 0x4db6b3, { castShadow: false });
  } else if (group.kind === 'harbor') {
    // Hong Kong "L" Waterfront Cutout: ZERO opaque slab! Drops straight down to real Victoria Harbour water (y = -1.16)
    const waterLevelY = -1.13;
    // Tall timber pier pilings dropping from the gold-rimmed island wall right into the water
    const corners: Array<[number, number]> = [
      [innerMinX + 0.14, innerMinZ + 0.14],
      [innerMaxX - 0.14, innerMinZ + 0.14],
      [innerMinX + 0.14, innerMaxZ - 0.14],
      [innerMaxX - 0.14, innerMaxZ - 0.14]
    ];
    for (const [px, pz] of corners) {
      addBox(root, 0.16, 1.32, 0.16, px, -0.5, pz, 0x5c3825, { castShadow: false });
    }
    // Subtle pale sea-foam pixels hugging the recessed island wall at harbor water level
    if (westTouches) {
      addBox(root, 0.18, 0.03, spanD, innerMinX + 0.1, waterLevelY, cz, 0x99d1cd, { castShadow: false });
    }
    if (eastTouches) {
      addBox(root, 0.18, 0.03, spanD, innerMaxX - 0.1, waterLevelY, cz, 0x99d1cd, { castShadow: false });
    }
    if (northTouches) {
      addBox(root, spanW, 0.03, 0.18, cx, waterLevelY, innerMinZ + 0.1, 0x99d1cd, { castShadow: false });
    }
    if (southTouches) {
      addBox(root, spanW, 0.03, 0.18, cx, waterLevelY, innerMaxZ - 0.1, 0x99d1cd, { castShadow: false });
    }
    // Yellow/black harbor mooring bollards perched along the inner playable waterfront borders
    if (westTouches) {
      addBox(root, 0.16, 0.18, 0.16, innerMinX - BORDER_W / 2, 0.12, cz, 0x1e293b, { castShadow: false });
      addBox(root, 0.18, 0.08, 0.18, innerMinX - BORDER_W / 2, 0.22, cz, 0xfacc15, { castShadow: false });
    }
    if (eastTouches) {
      addBox(root, 0.16, 0.18, 0.16, innerMaxX + BORDER_W / 2, 0.12, cz, 0x1e293b, { castShadow: false });
      addBox(root, 0.18, 0.08, 0.18, innerMaxX + BORDER_W / 2, 0.22, cz, 0xfacc15, { castShadow: false });
    }
    // Moored miniature wooden sampan boat floating RIGHT ON the real background harbor water!
    if (group.cells.length >= 2) {
      const boat = new THREE.Group();
      boat.position.set(cx + 0.1, waterLevelY + 0.05, cz);
      boat.rotation.y = Math.PI / 2 - 0.12;
      addBox(boat, 1.38, 0.16, 0.56, 0, 0.08, 0, 0x7c4d35, { castShadow: false });
      addBox(boat, 1.1, 0.08, 0.42, 0, 0.18, 0, 0xa47148, { castShadow: false });
      addBox(boat, 0.68, 0.24, 0.48, -0.06, 0.28, 0, 0xc24943, { castShadow: false });
      addBox(boat, 0.72, 0.06, 0.44, -0.06, 0.42, 0, 0xfacc15, { castShadow: false });
      // Subtle floating wake rim around sampan
      addBox(boat, 1.56, 0.025, 0.72, 0, -0.02, 0, 0x99d1cd, { castShadow: false });
      root.add(boat);
    }
  } else if (group.kind === 'subway') {
    // Tokyo North-Edge Shinjuku Neon Subway Station opening directly onto the north avenue & Shinkansen!
    addBox(root, spanW + 0.04, 0.9, spanD + 0.04, cx, -0.67, cz, 0x162138, {
      castShadow: false,
      receiveShadow: true
    });
    const topY = -0.22;

    // Illuminated descending subway staircase steps leading north into the dark tunnel mouth
    for (let s = 0; s < 4; s++) {
      const sz = innerMaxZ - 0.28 - s * 0.22;
      const sy = topY - s * 0.07;
      addBox(root, spanW - 0.44, 0.08, 0.22, cx, sy, sz, 0x263554, { castShadow: false });
      addBox(root, spanW - 0.46, 0.015, 0.04, cx, sy + 0.045, sz + 0.09, 0x38bdf8, {
        emissive: 0x38bdf8,
        emissiveIntensity: 0.72,
        castShadow: false
      });
    }
    // Dark recessed tunnel portal under the north exit apron
    addBox(root, spanW - 0.44, 0.28, 0.24, cx, topY - 0.1, outerMinZ + 0.14, 0x090f1d, { castShadow: false });

    // Side pedestrian handrails flanking the stairs
    for (const sx of [-1, 1]) {
      const rx = cx + sx * (spanW / 2 - 0.18);
      addBox(root, 0.06, 0.24, spanD - 0.22, rx, topY + 0.12, cz + 0.06, 0x64748b, { castShadow: false });
      addBox(root, 0.07, 0.04, spanD - 0.22, rx, topY + 0.25, cz + 0.06, 0x38bdf8, {
        emissive: 0x38bdf8,
        emissiveIntensity: 0.65,
        castShadow: false
      });
    }

    // Subtle glowing ticket-gate bar at south entry lip
    addBox(root, spanW - 0.56, 0.05, 0.09, cx, topY + 0.03, innerMaxZ - 0.12, 0xf43f5e, {
      emissive: 0xf43f5e,
      emissiveIntensity: 0.78,
      castShadow: false
    });

    // Sleek low-profile Tokyo Metro steel & neon canopy (max height +0.58 -> never blocks rear tiles!)
    for (const sx of [-1, 1]) {
      const px = cx + sx * (spanW / 2 - 0.18);
      addBox(root, 0.1, 0.66, 0.1, px, topY + 0.33, innerMaxZ - 0.24, 0x334155, { castShadow: false });
      addBox(root, 0.1, 0.66, 0.1, px, topY + 0.33, outerMinZ + 0.22, 0x334155, { castShadow: false });
    }
    addBox(root, spanW - 0.12, 0.1, spanD - 0.16, cx, topY + 0.68, cz, 0x1e293b, { castShadow: false });
    // Glowing cyan & magenta neon canopy rim trim
    addBox(root, spanW - 0.08, 0.045, 0.07, cx, topY + 0.74, innerMaxZ - 0.1, 0x38bdf8, {
      emissive: 0x38bdf8,
      emissiveIntensity: 1.05,
      castShadow: false
    });
    addBox(root, spanW - 0.08, 0.045, 0.07, cx, topY + 0.74, outerMinZ + 0.1, 0xf43f5e, {
      emissive: 0xf43f5e,
      emissiveIntensity: 1.05,
      castShadow: false
    });

    // Iconic glowing Shinjuku Metro sign totem along the south rim of the station canopy
    addBox(root, 0.96, 0.22, 0.12, cx, topY + 0.84, innerMaxZ - 0.14, 0x0f172a, { castShadow: false });
    addBox(root, 0.72, 0.1, 0.14, cx, topY + 0.84, innerMaxZ - 0.14, 0x38bdf8, {
      emissive: 0x38bdf8,
      emissiveIntensity: 1.25,
      castShadow: false
    });
    addBox(root, 0.16, 0.16, 0.16, cx - 0.44, topY + 0.84, innerMaxZ - 0.14, 0xf43f5e, {
      emissive: 0xf43f5e,
      emissiveIntensity: 1.15,
      castShadow: false
    });

    // North exit ramp/apron connecting seamlessly across outerMinZ down toward North Shinjuku Avenue!
    addBox(root, spanW - 0.12, 0.12, 0.48, cx, -0.78, outerMinZ - 0.22, 0x263554, { castShadow: false });
    addBox(root, 0.08, 0.04, 0.48, cx - spanW / 2 + 0.1, -0.71, outerMinZ - 0.22, 0x38bdf8, {
      emissive: 0x38bdf8,
      emissiveIntensity: 0.7,
      castShadow: false
    });
    addBox(root, 0.08, 0.04, 0.48, cx + spanW / 2 - 0.1, -0.71, outerMinZ - 0.22, 0x38bdf8, {
      emissive: 0x38bdf8,
      emissiveIntensity: 0.7,
      castShadow: false
    });
  } else {
    // NYC "O" Central Park recessed cleanly inside the Midtown stone/amber inner border!
    const topY = -0.18;
    const isVertical = spanD > spanW;
    addBox(root, spanW + 0.02, 0.94, spanD + 0.02, cx, topY - 0.47, cz, 0x5c8b49, {
      castShadow: false,
      receiveShadow: true
    });

    if (isVertical) {
      // North–south sandy gravel footpath running end-to-end inside the courtyard
      addBox(root, 0.28, 0.016, spanD - 0.18, cx + 0.24, topY + 0.01, cz, 0xcbbf9e, { castShadow: false });

      // Center recessed park pond / fountain
      addBox(root, 0.56, 0.026, 1.18, cx - 0.14, topY + 0.015, cz, 0xb8b2a6, { castShadow: false });
      addBox(root, 0.42, 0.02, 1.02, cx - 0.14, topY + 0.018, cz, 0x3b8ea5, { castShadow: false });
      addBox(root, 0.15, 0.16, 0.15, cx - 0.14, topY + 0.09, cz, 0xd6d3d1, { castShadow: false });
      addBox(root, 0.12, 0.1, 0.12, cx - 0.14, topY + 0.2, cz, 0xbae6fd, {
        emissive: 0x38bdf8,
        emissiveIntensity: 0.45,
        castShadow: false
      });

      // Two miniature wooden benches flanking the path
      for (const bz of [cz - 1.05, cz + 1.05]) {
        addBox(root, 0.15, 0.1, 0.44, cx + 0.28, topY + 0.06, bz, 0x7c5a42, { castShadow: false });
        addBox(root, 0.06, 0.08, 0.44, cx + 0.34, topY + 0.13, bz, 0x6b4b35, { castShadow: false });
      }

      // 5 compact green & golden-autumn park trees neatly inside the north–south strip
      addVoxelTree(root, cx - 0.18, cz - 1.72, topY + 0.01, [0x4e944f, 0x6ab04c, 0x82b366], 0x5c3d2e, 0.4);
      addVoxelTree(root, cx - 0.22, cz - 1.18, topY + 0.01, [0xd97706, 0xb88b4b, 0x82b366], 0x5c3d2e, 0.34);
      addVoxelTree(root, cx + 0.22, cz + 0.04, topY + 0.01, [0x4e944f, 0x6ab04c], 0x5c3d2e, 0.3);
      addVoxelTree(root, cx - 0.2, cz + 1.15, topY + 0.01, [0xb88b4b, 0xd97706, 0x6ab04c], 0x5c3d2e, 0.36);
      addVoxelTree(root, cx - 0.16, cz + 1.72, topY + 0.01, [0x4e944f, 0x6ab04c, 0x82b366], 0x5c3d2e, 0.38);
    } else {
      // Continuous sandy gravel footpath running end-to-end inside the courtyard
      addBox(root, spanW - 0.18, 0.016, 0.3, cx, topY + 0.01, cz + 0.24, 0xcbbf9e, { castShadow: false });

      // Center recessed park pond / fountain
      addBox(root, 1.28, 0.026, 0.56, cx, topY + 0.015, cz - 0.18, 0xb8b2a6, { castShadow: false });
      addBox(root, 1.1, 0.02, 0.42, cx, topY + 0.018, cz - 0.18, 0x3b8ea5, { castShadow: false });
      addBox(root, 0.15, 0.16, 0.15, cx, topY + 0.09, cz - 0.18, 0xd6d3d1, { castShadow: false });
      addBox(root, 0.12, 0.1, 0.12, cx, topY + 0.2, cz - 0.18, 0xbae6fd, {
        emissive: 0x38bdf8,
        emissiveIntensity: 0.45,
        castShadow: false
      });

      // Two miniature wooden benches flanking the path
      for (const bx of [cx - 1.05, cx + 1.05]) {
        addBox(root, 0.46, 0.1, 0.15, bx, topY + 0.06, cz + 0.28, 0x7c5a42, { castShadow: false });
        addBox(root, 0.46, 0.08, 0.06, bx, topY + 0.13, cz + 0.34, 0x6b4b35, { castShadow: false });
      }

      // 5 lush layered green & golden-autumn park trees
      addVoxelTree(root, cx - 1.72, cz - 0.18, topY + 0.01, [0x4e944f, 0x6ab04c, 0x82b366], 0x5c3d2e, 0.44);
      addVoxelTree(root, cx - 1.18, cz - 0.24, topY + 0.01, [0xd97706, 0xb88b4b, 0x82b366], 0x5c3d2e, 0.38);
      addVoxelTree(root, cx - 0.85, cz + 0.04, topY + 0.01, [0x4e944f, 0x6ab04c], 0x5c3d2e, 0.32);
      addVoxelTree(root, cx + 1.15, cz - 0.2, topY + 0.01, [0xb88b4b, 0xd97706, 0x6ab04c], 0x5c3d2e, 0.4);
      addVoxelTree(root, cx + 1.72, cz - 0.16, topY + 0.01, [0x4e944f, 0x6ab04c, 0x82b366], 0x5c3d2e, 0.42);
    }
  }
}

export function createDioramaBase(city: CityConfig, layout: CityBoardLayout, tilePitch: number): THREE.Group {
  const root = new THREE.Group();
  const featureSet = new Set(layout.features.map((f) => `${f.r},${f.c}`));
  const playableSet = new Set<string>();
  for (let r = 0; r < layout.rows; r++) {
    for (let c = 0; c < layout.cols; c++) {
      const k = `${r},${c}`;
      if (!featureSet.has(k)) playableSet.add(k);
    }
  }

  const slabColor = city.isNight
    ? 0x0b152b
    : city.id === 'kyoto'
      ? 0x5c4b3b
      : city.id === 'hongkong'
        ? 0x15544e
        : 0x3b3f46;

  // Slightly lighter inner tabletop bevel tints so playable lots unmistakably look buildable
  const lightBevel = new THREE.Color(city.boardTileLight)
    .offsetHSL(0, 0, city.isNight ? 0.035 : 0.025)
    .getHex();
  const darkBevel = new THREE.Color(city.boardTileDark)
    .offsetHSL(0, 0, city.isNight ? 0.035 : 0.025)
    .getHex();

  const padSize = tilePitch - 0.16;

  // 1. Per-playable-cell island base + tabletop socket bevels (NO solid box under carved-out features!)
  for (let r = 0; r < layout.rows; r++) {
    for (let c = 0; c < layout.cols; c++) {
      if (!playableSet.has(`${r},${c}`)) continue;
      const wx = (c - (layout.cols - 1) / 2) * tilePitch;
      const wz = (r - (layout.rows - 1) / 2) * tilePitch;
      const isLight = (r + c) % 2 === 0;

      // Ground base, slab body & recessed curb (leaving dark grout between playable lots)
      addBox(root, tilePitch, 0.16, tilePitch, wx, -1.11, wz, city.groundColor, {
        castShadow: false,
        receiveShadow: true
      });
      addBox(root, tilePitch, 0.8, tilePitch, wx, -0.67, wz, slabColor, {
        castShadow: false,
        receiveShadow: true
      });
      addBox(root, tilePitch, 0.2, tilePitch, wx, -0.17, wz, city.curbColor, {
        castShadow: false,
        receiveShadow: true
      });

      // Playable tile pad (top = 0.000) & inner bevel socket (top = +0.003)
      addBox(root, padSize, 0.1, padSize, wx, -0.05, wz, isLight ? city.boardTileLight : city.boardTileDark, {
        castShadow: false,
        receiveShadow: true
      });
      addBox(root, padSize - 0.18, 0.012, padSize - 0.18, wx, -0.003, wz, isLight ? lightBevel : darkBevel, {
        castShadow: false,
        receiveShadow: true
      });

      // 2. Procedural shaped perimeter border along every exposed playable edge (outer + C/L/O cutouts!)
      // Horizontal North / South edges (trim inward by BORDER_W at concave corners so zero z-fighting)
      for (const dr of [-1, 1]) {
        if (playableSet.has(`${r + dr},${c}`)) continue;
        const trimWest = playableSet.has(`${r + dr},${c - 1}`) ? BORDER_W : 0;
        const trimEast = playableSet.has(`${r + dr},${c + 1}`) ? BORDER_W : 0;
        const xStart = wx - tilePitch / 2 + trimWest;
        const xEnd = wx + tilePitch / 2 - trimEast;
        const segW = xEnd - xStart;
        const segX = (xStart + xEnd) / 2;
        const segZ = wz + dr * (tilePitch / 2 + BORDER_W / 2);
        addBorderSegment(root, city, segW, BORDER_W, segX, segZ, false);
      }
      // Vertical West / East edges (always full tilePitch length)
      for (const dc of [-1, 1]) {
        if (playableSet.has(`${r},${c + dc}`)) continue;
        const segX = wx + dc * (tilePitch / 2 + BORDER_W / 2);
        addBorderSegment(root, city, BORDER_W, tilePitch, segX, wz, true);
      }
      // Convex outer corner caps + subtle corner accent posts ONLY on true outer map corners
      for (const sr of [-1, 1]) {
        for (const sc of [-1, 1]) {
          if (playableSet.has(`${r + sr},${c}`) || playableSet.has(`${r},${c + sc}`)) continue;
          const cx = wx + sc * (tilePitch / 2 + BORDER_W / 2);
          const cz = wz + sr * (tilePitch / 2 + BORDER_W / 2);
          addBorderSegment(root, city, BORDER_W, BORDER_W, cx, cz, false);

          const isOuterCorner =
            (r + sr < 0 || r + sr >= layout.rows) && (c + sc < 0 || c + sc >= layout.cols);
          if (isOuterCorner) {
            if (city.id === 'tokyo') {
              const postCol = sr * sc > 0 ? 0x38bdf8 : 0xf43f5e;
              addBox(root, 0.2, 0.72, 0.2, cx, 0.36, cz, 0x1e293b);
              addBox(root, 0.26, 0.28, 0.26, cx, 0.78, cz, postCol, {
                emissive: postCol,
                emissiveIntensity: 1.2
              });
            } else if (city.id === 'kyoto') {
              addStoneLantern(root, cx + sc * 0.08, cz + sr * 0.08, 0.85);
            } else if (city.id === 'hongkong') {
              addBox(root, 0.2, 0.46, 0.2, cx, 0.24, cz, 0xdc2626);
              addBox(root, 0.28, 0.12, 0.28, cx, 0.5, cz, 0xfacc15);
            } else if (sr === -1 && sc === -1) {
              addBox(root, 0.13, 0.9, 0.13, cx, 0.42, cz, 0x1e293b);
              addBox(root, 0.24, 0.24, 0.24, cx, 0.94, cz, 0xfef08a, {
                emissive: 0xfbbf24,
                emissiveIntensity: 0.78
              });
            } else if (sr === 1 && sc === 1) {
              addBox(root, 0.18, 0.34, 0.18, cx, 0.18, cz, 0xdc2626);
            }
          }
        }
      }
    }
  }

  // 3. Render contiguous feature obstacles nestled cleanly inside the carved-out C / L / O borders
  const featureGroups = groupContiguousFeatures(layout.features);
  for (const fg of featureGroups) {
    buildFeatureGroup(root, fg, layout, playableSet, tilePitch);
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
