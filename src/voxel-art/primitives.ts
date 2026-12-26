import * as THREE from 'three';

// Shared unit box geometry + soft circular ground contact shadow
const unitBox = new THREE.BoxGeometry(1, 1, 1);
const shadowDiscGeo = new THREE.CircleGeometry(0.58, 20);
shadowDiscGeo.rotateX(-Math.PI / 2);
const shadowDiscMat = new THREE.MeshBasicMaterial({
  color: 0x0f172a,
  transparent: true,
  opacity: 0.28,
  depthWrite: false
});

const materialCache = new Map<string, THREE.MeshLambertMaterial>();

export function getVoxelMat(
  color: number,
  emissive = 0x000000,
  emissiveIntensity = 0
): THREE.MeshLambertMaterial {
  const key = `${color}_${emissive}_${emissiveIntensity}`;
  let mat = materialCache.get(key);
  if (!mat) {
    mat = new THREE.MeshLambertMaterial({
      color,
      emissive,
      emissiveIntensity
    });
    materialCache.set(key, mat);
  }
  return mat;
}

export function addBox(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  color: number,
  opts?: { castShadow?: boolean; receiveShadow?: boolean; emissive?: number; emissiveIntensity?: number }
): THREE.Mesh {
  const mat = getVoxelMat(color, opts?.emissive ?? 0x000000, opts?.emissiveIntensity ?? 0);
  const mesh = new THREE.Mesh(unitBox, mat);
  mesh.scale.set(w, h, d);
  mesh.position.set(x, y, z);
  mesh.castShadow = opts?.castShadow ?? true;
  mesh.receiveShadow = opts?.receiveShadow ?? true;
  parent.add(mesh);
  return mesh;
}

export function addContactShadow(parent: THREE.Object3D, scale = 1.0): void {
  const disc = new THREE.Mesh(shadowDiscGeo, shadowDiscMat);
  disc.position.y = 0.015;
  disc.scale.setScalar(scale);
  parent.add(disc);
}

/**
 * Distinct glowing ground ring so enemies immediately stand out against buildings.
 */
export function addHazardRing(parent: THREE.Object3D, color: number, isJumper = false): void {
  const outerR = isJumper ? 0.64 : 0.62;
  const innerR = isJumper ? 0.48 : 0.46;
  const geo = new THREE.RingGeometry(innerR, outerR, 24);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: isJumper ? 0.88 : 0.82,
    depthWrite: false
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.04;
  parent.add(mesh);
  parent.userData.hazardRing = mesh;

  // Inner subtle tinted disc for extra top-down contrast
  const discGeo = new THREE.CircleGeometry(innerR, 20);
  discGeo.rotateX(-Math.PI / 2);
  const discMat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.2,
    depthWrite: false
  });
  const disc = new THREE.Mesh(discGeo, discMat);
  disc.position.y = 0.032;
  parent.add(disc);
}

/**
 * Subtle golden/cyan base aura showing that Landmarks boost adjacent merge points.
 */
export function addLandmarkAura(parent: THREE.Object3D, color: number, isGrand = false): void {
  const outer = isGrand ? 0.72 : 0.66;
  const inner = isGrand ? 0.59 : 0.55;
  const geo = new THREE.RingGeometry(inner, outer, 24);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: isGrand ? 0.78 : 0.55,
    depthWrite: false
  });
  const ring = new THREE.Mesh(geo, mat);
  ring.position.y = 0.035;
  parent.add(ring);
}

export function addSuperCrown(parent: THREE.Object3D, heightHint: number): void {
  const gold = 0xfbbf24;
  const trimY = 0.065;
  const edge = 0.66;
  addBox(parent, 1.4, 0.08, 0.09, 0, trimY, edge, gold, {
    emissive: 0xf59e0b,
    emissiveIntensity: 0.65,
    castShadow: false
  });
  addBox(parent, 1.4, 0.08, 0.09, 0, trimY, -edge, gold, {
    emissive: 0xf59e0b,
    emissiveIntensity: 0.65,
    castShadow: false
  });
  addBox(parent, 0.09, 0.08, 1.24, edge, trimY, 0, gold, {
    emissive: 0xf59e0b,
    emissiveIntensity: 0.65,
    castShadow: false
  });
  addBox(parent, 0.09, 0.08, 1.24, -edge, trimY, 0, gold, {
    emissive: 0xf59e0b,
    emissiveIntensity: 0.65,
    castShadow: false
  });

  const halo = new THREE.Group();
  halo.position.y = Math.max(1.05, heightHint + 0.28);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    addBox(halo, 0.14, 0.14, 0.14, Math.cos(a) * 0.56, 0, Math.sin(a) * 0.56, 0xfef08a, {
      emissive: 0xfbbf24,
      emissiveIntensity: 1.05,
      castShadow: false
    });
  }
  parent.add(halo);
  parent.userData.superHalo = halo;
}

/**
 * Stepped pitched gable roof with contrasting ridge beam (reads clearly from 58 deg top-down!).
 */
export function addSteppedGableRoof(
  parent: THREE.Object3D,
  w: number,
  d: number,
  baseY: number,
  roofCol: number,
  ridgeCol: number,
  steps = 3,
  stepH = 0.11
): number {
  let y = baseY;
  for (let i = 0; i < steps; i++) {
    const frac = 1 - i * 0.22;
    addBox(parent, w + (i === 0 ? 0.14 : 0.02), stepH, d * frac, 0, y + stepH / 2, 0, i === steps - 1 ? ridgeCol : roofCol);
    y += stepH;
  }
  // Crisp ridge cap running along X
  addBox(parent, w + 0.1, 0.08, 0.14, 0, y + 0.03, 0, ridgeCol);
  return y + 0.07;
}

/**
 * Recessed voxel window grid with dark frame back, inner glass, lintel & sill.
 */
export function addRecessedWindows(
  parent: THREE.Object3D,
  w: number,
  d: number,
  floors: number,
  cols: number,
  startY: number,
  stepY: number,
  winColor: number,
  frameColor: number,
  sillColor: number,
  emissive = 0x000000,
  emissiveIntensity = 0
): void {
  const winW = Math.min(0.24, (w * 0.72) / cols);
  const winH = Math.min(0.24, stepY * 0.54);
  for (let f = 0; f < floors; f++) {
    const wy = startY + f * stepY;
    for (let i = 0; i < cols; i++) {
      const ox = cols === 1 ? 0 : -w * 0.31 + (i / (cols - 1)) * w * 0.62;
      for (const s of [-1, 1]) {
        const fz = s * (d / 2);
        // Dark recess frame
        addBox(parent, winW + 0.04, winH + 0.04, 0.05, ox, wy, fz + s * 0.025, frameColor, {
          castShadow: false
        });
        // Inner glass
        addBox(parent, winW - 0.02, winH - 0.02, 0.05, ox, wy, fz + s * 0.045, winColor, {
          castShadow: false,
          emissive,
          emissiveIntensity
        });
        // Sill
        addBox(parent, winW + 0.08, 0.045, 0.08, ox, wy - winH / 2 - 0.02, fz + s * 0.05, sillColor, {
          castShadow: false
        });
      }
      // Side walls
      if (d >= 0.7) {
        const oz = cols === 1 ? 0 : -d * 0.28 + (i / (cols - 1)) * d * 0.56;
        for (const s of [-1, 1]) {
          const fx = s * (w / 2);
          addBox(parent, 0.05, winH + 0.02, winW, fx + s * 0.025, wy, oz, frameColor, {
            castShadow: false
          });
          addBox(parent, 0.05, winH - 0.02, winW - 0.03, fx + s * 0.042, wy, oz, winColor, {
            castShadow: false,
            emissive,
            emissiveIntensity
          });
        }
      }
    }
  }
}

/**
 * Striped fabric awning projecting boldly past front facade.
 */
export function addStripedAwning(
  parent: THREE.Object3D,
  w: number,
  y: number,
  frontZ: number,
  depth: number,
  stripes: number,
  colA: number,
  colB: number
): void {
  const sw = w / stripes;
  for (let i = 0; i < stripes; i++) {
    const sx = -w / 2 + sw * (i + 0.5);
    const col = i % 2 === 0 ? colA : colB;
    addBox(parent, sw, 0.1, depth, sx, y, frontZ + depth / 2, col);
    addBox(parent, sw, 0.08, 0.06, sx, y - 0.06, frontZ + depth, col, { castShadow: false });
  }
}

export function addVoxelTree(
  parent: THREE.Object3D,
  x: number,
  z: number,
  trunkH: number,
  canopyColors: number[],
  trunkColor: number,
  scale = 1.0
): void {
  // Base root flare + trunk
  addBox(parent, 0.24 * scale, 0.1 * scale, 0.24 * scale, x, 0.05 * scale, z, trunkColor);
  addBox(parent, 0.16 * scale, trunkH, 0.16 * scale, x, trunkH / 2, z, trunkColor);
  // Rich asymmetric 3-tier voxel foliage cloud
  addBox(parent, 0.9 * scale, 0.28 * scale, 0.84 * scale, x, trunkH + 0.08 * scale, z, canopyColors[0]);
  addBox(parent, 0.56 * scale, 0.24 * scale, 0.56 * scale, x - 0.18 * scale, trunkH + 0.26 * scale, z + 0.12 * scale, canopyColors[1 % canopyColors.length]);
  addBox(parent, 0.52 * scale, 0.24 * scale, 0.52 * scale, x + 0.2 * scale, trunkH + 0.28 * scale, z - 0.1 * scale, canopyColors[2 % canopyColors.length]);
  addBox(parent, 0.42 * scale, 0.18 * scale, 0.42 * scale, x, trunkH + 0.46 * scale, z, canopyColors[0]);
}

export function addStoneLantern(parent: THREE.Object3D, x: number, z: number, scale = 1): void {
  addBox(parent, 0.3 * scale, 0.08 * scale, 0.3 * scale, x, 0.04 * scale, z, 0x9ca3af);
  addBox(parent, 0.15 * scale, 0.34 * scale, 0.15 * scale, x, 0.25 * scale, z, 0xb8b2a6);
  addBox(parent, 0.26 * scale, 0.18 * scale, 0.26 * scale, x, 0.5 * scale, z, 0xfef3c7, {
    emissive: 0xffb703,
    emissiveIntensity: 0.75
  });
  addBox(parent, 0.38 * scale, 0.08 * scale, 0.38 * scale, x, 0.63 * scale, z, 0x78716c);
  addBox(parent, 0.2 * scale, 0.08 * scale, 0.2 * scale, x, 0.71 * scale, z, 0x57534e);
  addBox(parent, 0.08 * scale, 0.08 * scale, 0.08 * scale, x, 0.79 * scale, z, 0x9ca3af);
}

export function addBoxAC(parent: THREE.Object3D, x: number, y: number, z: number): void {
  addBox(parent, 0.24, 0.15, 0.16, x, y, z, 0xe5e0d5);
  addBox(parent, 0.12, 0.1, 0.04, x - 0.03, y, z + 0.09, 0x475569, { castShadow: false });
  addBox(parent, 0.04, 0.1, 0.04, x + 0.06, y, z + 0.09, 0x94a3b8, { castShadow: false });
}

export function addOverhangSign(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  bgCol: number,
  textCol: number,
  frameCol = 0x1c1917,
  glowText = false,
  strutDir: 'x-' | 'x+' | 'z-' = 'x-'
): void {
  // Mounting struts back to wall
  if (strutDir === 'x-') {
    addBox(parent, 0.28, 0.04, 0.04, x - w / 2 - 0.1, y + h * 0.28, z, 0x334155, { castShadow: false });
    addBox(parent, 0.28, 0.04, 0.04, x - w / 2 - 0.1, y - h * 0.28, z, 0x334155, { castShadow: false });
  } else if (strutDir === 'x+') {
    addBox(parent, 0.28, 0.04, 0.04, x + w / 2 + 0.1, y + h * 0.28, z, 0x334155, { castShadow: false });
    addBox(parent, 0.28, 0.04, 0.04, x + w / 2 + 0.1, y - h * 0.28, z, 0x334155, { castShadow: false });
  } else {
    addBox(parent, 0.04, 0.04, 0.24, x - w * 0.28, y + h * 0.28, z - d / 2 - 0.08, 0x334155, { castShadow: false });
    addBox(parent, 0.04, 0.04, 0.24, x + w * 0.28, y + h * 0.28, z - d / 2 - 0.08, 0x334155, { castShadow: false });
  }
  addBox(parent, w + 0.06, h + 0.06, d + 0.04, x, y, z, frameCol);
  addBox(parent, w, h, d, x, y, z, bgCol, {
    emissive: glowText ? bgCol : 0x000000,
    emissiveIntensity: glowText ? 0.25 : 0
  });
  // Bold graphic bars visible on front & top!
  addBox(parent, w * 0.68, h * 0.34, 0.04, x, y + h * 0.1, z + d / 2 + 0.03, textCol, {
    emissive: glowText ? textCol : 0x000000,
    emissiveIntensity: glowText ? 0.85 : 0,
    castShadow: false
  });
  addBox(parent, w * 0.48, h * 0.18, 0.04, x, y - h * 0.2, z + d / 2 + 0.03, textCol, {
    emissive: glowText ? textCol : 0x000000,
    emissiveIntensity: glowText ? 0.75 : 0,
    castShadow: false
  });
}
