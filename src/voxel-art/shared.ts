import * as THREE from 'three';
import type { CityId, TileKind } from '../types';
import { addBox } from './primitives';

export function buildSharedTile(
  g: THREE.Group,
  kind: TileKind | 'blueprint' | 'crane',
  cityId: CityId
): number {
  switch (kind) {
    case 'blueprint': {
      // Floating holographic blueprint sheet + drafting compass prism + orbiting sparkles!
      const col =
        cityId === 'tokyo' ? 0x22d3ee : cityId === 'nyc' ? 0x38bdf8 : cityId === 'hongkong' ? 0x34d399 : 0x2dd4bf;
      const fp = new THREE.Group();
      fp.position.y = 0.38;

      // Tilted glowing drafting blueprint roll/sheet
      const sheet = new THREE.Group();
      sheet.rotation.set(0.38, -0.25, 0.12);
      addBox(sheet, 0.88, 0.08, 0.68, 0, 0.32, 0, 0x0284c7, {
        emissive: col,
        emissiveIntensity: 0.55
      });
      // Crisp white blueprint border & grid lines
      addBox(sheet, 0.76, 0.09, 0.06, 0, 0.325, -0.26, 0xe0f2fe, { emissive: 0xe0f2fe, emissiveIntensity: 0.4, castShadow: false });
      addBox(sheet, 0.76, 0.09, 0.06, 0, 0.325, 0.26, 0xe0f2fe, { emissive: 0xe0f2fe, emissiveIntensity: 0.4, castShadow: false });
      addBox(sheet, 0.06, 0.09, 0.58, -0.35, 0.325, 0, 0xe0f2fe, { emissive: 0xe0f2fe, emissiveIntensity: 0.4, castShadow: false });
      addBox(sheet, 0.06, 0.09, 0.58, 0.35, 0.325, 0, 0xe0f2fe, { emissive: 0xe0f2fe, emissiveIntensity: 0.4, castShadow: false });
      // Tiny rolled scroll edges + gold upgrade arrow emblem in center
      addBox(sheet, 0.16, 0.16, 0.72, -0.44, 0.34, 0, 0xe0f2fe);
      addBox(sheet, 0.16, 0.16, 0.72, 0.44, 0.34, 0, 0xe0f2fe);
      addBox(sheet, 0.14, 0.12, 0.28, 0, 0.36, 0.04, 0xfacc15, { emissive: 0xfbbf24, emissiveIntensity: 1.0, castShadow: false });
      addBox(sheet, 0.32, 0.12, 0.12, 0, 0.36, -0.1, 0xfacc15, { emissive: 0xfbbf24, emissiveIntensity: 1.0, castShadow: false });
      fp.add(sheet);

      g.add(fp);
      g.userData.floatPivot = fp;

      const orbit = new THREE.Group();
      orbit.position.y = 0.86;
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        addBox(orbit, 0.12, 0.12, 0.12, Math.cos(a) * 0.54, 0, Math.sin(a) * 0.54, 0xfef08a, {
          emissive: 0xfbbf24,
          emissiveIntensity: 1.1,
          castShadow: false
        });
      }
      g.add(orbit);
      g.userData.orbitProp = orbit;
      return 1.48;
    }
    case 'crane': {
      // Unique city-themed Crane / Relocator with unmistakable yellow construction boom & hook!
      const body = new THREE.Group();
      if (cityId === 'kyoto') {
        addBox(body, 0.78, 0.14, 0.78, 0, 0.07, 0, 0x334155);
        addBox(body, 0.68, 0.62, 0.64, 0, 0.45, 0, 0xdc2626);
        const face = new THREE.Group();
        face.position.set(0, 0.5, 0.3);
        face.rotation.x = -0.22;
        addBox(face, 0.48, 0.32, 0.1, 0, 0, 0, 0xfef3c7);
        addBox(face, 0.11, 0.11, 0.06, -0.13, 0.03, 0.06, 0x111827);
        addBox(face, 0.11, 0.11, 0.06, 0.13, 0.03, 0.06, 0x111827);
        body.add(face);
      } else if (cityId === 'nyc' || cityId === 'hongkong') {
        const isNyc = cityId === 'nyc';
        const cabCol = isNyc ? 0xfacc15 : 0xdc2626;
        for (const [wx, wz] of [
          [-0.36, -0.26],
          [0.36, -0.26],
          [-0.36, 0.26],
          [0.36, 0.26]
        ]) {
          addBox(body, 0.22, 0.24, 0.2, wx, 0.12, wz, 0x18181b);
        }
        addBox(body, 0.74, 0.34, 0.88, 0, 0.34, 0, cabCol);
        addBox(body, 0.6, 0.28, 0.48, 0, 0.62, -0.1, isNyc ? 0xfacc15 : 0xe2e8f0);
        addBox(body, 0.52, 0.18, 0.5, 0, 0.6, -0.1, 0x1e293b, { castShadow: false });
      } else {
        addBox(body, 0.24, 0.22, 0.26, -0.2, 0.11, 0, 0x334155);
        addBox(body, 0.24, 0.22, 0.26, 0.2, 0.11, 0, 0x334155);
        addBox(body, 0.66, 0.54, 0.56, 0, 0.48, 0, 0x38bdf8);
        addBox(body, 0.46, 0.14, 0.08, 0, 0.56, 0.31, 0xfef08a, { emissive: 0xfacc15, emissiveIntensity: 1.1 });
      }

      // Signature yellow crane mast, boom & dangling lifting hook!
      addBox(body, 0.16, 0.78, 0.16, -0.16, 1.06, -0.14, 0xfacc15);
      addBox(body, 0.86, 0.14, 0.16, 0.2, 1.4, -0.14, 0xfacc15);
      addBox(body, 0.2, 0.16, 0.2, -0.24, 1.4, -0.14, 0x334155); // counterweight
      addBox(body, 0.06, 0.32, 0.06, 0.54, 1.2, -0.14, 0x475569, { castShadow: false }); // cable
      addBox(body, 0.16, 0.12, 0.16, 0.54, 1.0, -0.14, 0xf97316, { emissive: 0xf97316, emissiveIntensity: 0.7 }); // hook
      addBox(body, 0.14, 0.12, 0.14, -0.16, 1.54, -0.14, 0xfef08a, { emissive: 0xfbbf24, emissiveIntensity: 1.1 }); // beacon

      g.add(body);
      g.userData.animPivot = body;
      return 1.62;
    }
    default:
      return 0.6;
  }
}
