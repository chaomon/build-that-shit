import * as THREE from 'three';
import type { CityId, TileKind } from '../types';
import { addBox } from './primitives';

export function buildSharedTile(
  g: THREE.Group,
  kind: TileKind | 'crystal' | 'bot',
  cityId: CityId
): number {
  switch (kind) {
    case 'rock': {
      // Multi-faceted boulder / Tokyo server rack cluster
      if (cityId === 'tokyo') {
        addBox(g, 0.96, 0.1, 0.96, 0, 0.05, 0, 0x0f172a);
        addBox(g, 0.78, 0.56, 0.66, 0, 0.38, 0, 0x1e293b);
        addBox(g, 0.64, 0.16, 0.54, 0, 0.74, -0.02, 0x334155);
        // Blinking cyan & emerald server LED strips on front + top vent
        for (const ly of [0.24, 0.4, 0.56]) {
          addBox(g, 0.58, 0.06, 0.05, 0, ly, 0.36, 0x0f172a, { castShadow: false });
          addBox(g, 0.14, 0.04, 0.05, -0.18, ly, 0.38, 0x38bdf8, {
            emissive: 0x38bdf8,
            emissiveIntensity: 1.1,
            castShadow: false
          });
          addBox(g, 0.12, 0.04, 0.05, 0.02, ly, 0.38, 0x10b981, {
            emissive: 0x10b981,
            emissiveIntensity: 1.0,
            castShadow: false
          });
          addBox(g, 0.1, 0.04, 0.05, 0.2, ly, 0.38, 0xf43f5e, {
            emissive: 0xf43f5e,
            emissiveIntensity: 0.9,
            castShadow: false
          });
        }
        addBox(g, 0.42, 0.04, 0.28, 0, 0.84, -0.02, 0x475569, { castShadow: false });
        return 0.88;
      }
      const base = cityId === 'nyc' ? 0x4b5563 : 0x57534e;
      const mid = cityId === 'nyc' ? 0x6b7280 : 0x78716c;
      const hi = cityId === 'nyc' ? 0x9ca3af : 0xa8a29e;
      addBox(g, 0.98, 0.26, 0.9, 0, 0.13, 0, base);
      addBox(g, 0.82, 0.32, 0.72, -0.05, 0.4, -0.02, mid);
      addBox(g, 0.46, 0.22, 0.44, 0.2, 0.34, 0.2, hi);
      addBox(g, 0.56, 0.2, 0.48, -0.08, 0.64, -0.05, hi);
      // Moss/grass tuft accent for Kyoto & Hong Kong
      if (cityId === 'kyoto' || cityId === 'hongkong') {
        addBox(g, 0.34, 0.08, 0.26, -0.18, 0.76, 0.06, 0x40916c, { castShadow: false });
        addBox(g, 0.2, 0.08, 0.2, 0.26, 0.48, 0.18, 0x52b788, { castShadow: false });
      }
      return 0.82;
    }
    case 'mountain': {
      // Dramatic terraced voxel peak with city-specific cap
      const base = cityId === 'tokyo' ? 0x0f172a : 0x44403c;
      const mid = cityId === 'tokyo' ? 0x1e293b : 0x57534e;
      const rock = cityId === 'tokyo' ? 0x334155 : 0x78716c;
      const cap = cityId === 'tokyo' ? 0x38bdf8 : cityId === 'hongkong' ? 0x40916c : 0xf1f5f9;
      addBox(g, 1.32, 0.42, 1.28, 0, 0.21, 0, base);
      addBox(g, 1.12, 0.44, 1.06, -0.04, 0.62, -0.02, mid);
      addBox(g, 0.54, 0.38, 0.52, 0.34, 0.52, 0.3, rock); // side shoulder crag
      addBox(g, 0.82, 0.48, 0.78, -0.06, 1.06, -0.04, rock);
      addBox(g, 0.54, 0.42, 0.5, -0.06, 1.48, -0.04, mid);
      addBox(g, 0.36, 0.28, 0.34, -0.06, 1.82, -0.04, cap, {
        emissive: cityId === 'tokyo' ? 0x38bdf8 : 0x000000,
        emissiveIntensity: cityId === 'tokyo' ? 0.95 : 0
      });
      if (cityId === 'tokyo') {
        addBox(g, 0.88, 0.08, 0.84, -0.06, 0.9, -0.04, 0xf43f5e, {
          emissive: 0xf43f5e,
          emissiveIntensity: 0.9,
          castShadow: false
        });
      }
      if (cityId === 'kyoto') {
        // Tiny pink sakura bush clinging to peak!
        addBox(g, 0.28, 0.16, 0.26, 0.32, 0.78, 0.28, 0xf472b6);
      }
      return 2.0;
    }
    case 'chest': {
      const bodyCol = cityId === 'tokyo' ? 0x6d28d9 : cityId === 'nyc' ? 0x92400e : 0xb91c1c;
      const lidCol = cityId === 'tokyo' ? 0x7c3aed : cityId === 'nyc' ? 0xb45309 : 0xdc2626;
      addBox(g, 1.06, 0.08, 0.86, 0, 0.04, 0, 0x334155);
      addBox(g, 0.88, 0.46, 0.64, 0, 0.31, 0, bodyCol);
      addBox(g, 0.92, 0.18, 0.68, 0, 0.62, 0, lidCol);
      addBox(g, 0.72, 0.1, 0.48, 0, 0.75, 0, lidCol);
      // Heavy gold iron straps & front lock plate
      for (const sx of [-0.34, 0.34]) {
        addBox(g, 0.1, 0.68, 0.72, sx, 0.46, 0, 0xfacc15, {
          emissive: 0xd97706,
          emissiveIntensity: 0.35
        });
      }
      addBox(g, 0.92, 0.09, 0.72, 0, 0.46, 0, 0xf59e0b, {
        emissive: 0xd97706,
        emissiveIntensity: 0.35
      });
      addBox(g, 0.2, 0.22, 0.12, 0, 0.44, 0.36, 0xfef08a, {
        emissive: 0xfbbf24,
        emissiveIntensity: 0.95
      });
      const spark = new THREE.Group();
      spark.position.y = 1.0;
      addBox(spark, 0.16, 0.16, 0.16, 0, 0, 0, 0xfef08a, {
        emissive: 0xfbbf24,
        emissiveIntensity: 1.2,
        castShadow: false
      });
      g.add(spark);
      g.userData.floatPivot = spark;
      return 1.15;
    }
    case 'big_chest': {
      const fp = new THREE.Group();
      fp.position.y = 0.2;
      addBox(fp, 1.2, 0.14, 0.96, 0, 0.07, 0, 0x78350f);
      addBox(fp, 1.12, 0.66, 0.84, 0, 0.47, 0, 0xf59e0b, {
        emissive: 0xd97706,
        emissiveIntensity: 0.35
      });
      addBox(fp, 1.18, 0.22, 0.9, 0, 0.9, 0, 0xfacc15, {
        emissive: 0xf59e0b,
        emissiveIntensity: 0.55
      });
      // Royal crimson velvet inlay + crown jewels
      addBox(fp, 0.88, 0.09, 0.58, 0, 1.04, 0, 0xb91c1c);
      addBox(fp, 0.42, 0.3, 0.42, 0, 1.22, 0, 0xfef08a, {
        emissive: 0xfbbf24,
        emissiveIntensity: 0.95
      });
      addBox(fp, 0.16, 0.18, 0.16, 0, 1.44, 0, 0x38bdf8, {
        emissive: 0x38bdf8,
        emissiveIntensity: 1.1
      });
      for (const sx of [-0.42, 0.42]) {
        addBox(fp, 0.12, 0.86, 0.94, sx, 0.58, 0, 0xfef08a, {
          emissive: 0xfbbf24,
          emissiveIntensity: 0.5
        });
      }
      g.add(fp);
      g.userData.floatPivot = fp;
      return 1.65;
    }
    case 'crystal': {
      const col =
        cityId === 'tokyo' ? 0x22d3ee : cityId === 'nyc' ? 0x38bdf8 : cityId === 'hongkong' ? 0x34d399 : 0x2dd4bf;
      const fp = new THREE.Group();
      fp.position.y = 0.36;
      // Glowing faceted octa-voxel prism + orbiting mini shards!
      const core = addBox(fp, 0.48, 0.84, 0.48, 0, 0.48, 0, col, {
        emissive: col,
        emissiveIntensity: 0.78
      });
      core.rotation.set(0.2, Math.PI / 4, 0.2);
      addBox(fp, 0.32, 0.32, 0.32, 0, 0.98, 0, 0xffffff, {
        emissive: col,
        emissiveIntensity: 1.15
      });
      addBox(fp, 0.26, 0.26, 0.26, 0, 0.08, 0, col, {
        emissive: col,
        emissiveIntensity: 0.9
      });
      g.add(fp);
      g.userData.floatPivot = fp;

      const orbit = new THREE.Group();
      orbit.position.y = 0.84;
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        addBox(orbit, 0.14, 0.22, 0.14, Math.cos(a) * 0.52, 0, Math.sin(a) * 0.52, 0xffffff, {
          emissive: col,
          emissiveIntensity: 1.1,
          castShadow: false
        });
      }
      g.add(orbit);
      g.userData.orbitProp = orbit;
      return 1.5;
    }
    case 'bot': {
      // Unique city-themed Bot Clearer!
      const body = new THREE.Group();
      if (cityId === 'kyoto') {
        // Mechanical Red Daruma Sweeper!
        addBox(body, 0.76, 0.14, 0.76, 0, 0.07, 0, 0x334155);
        addBox(body, 0.72, 0.68, 0.68, 0, 0.46, 0, 0xdc2626);
        addBox(body, 0.56, 0.1, 0.52, 0, 0.84, 0, 0x991b1b);
        // Cream face mask tilted slightly upward + bold eyebrows & gold trim
        const face = new THREE.Group();
        face.position.set(0, 0.54, 0.3);
        face.rotation.x = -0.25;
        addBox(face, 0.52, 0.36, 0.1, 0, 0, 0, 0xfef3c7);
        addBox(face, 0.12, 0.12, 0.06, -0.14, 0.03, 0.06, 0x111827);
        addBox(face, 0.12, 0.12, 0.06, 0.14, 0.03, 0.06, 0x111827);
        addBox(face, 0.18, 0.06, 0.06, -0.14, 0.14, 0.06, 0x111827);
        addBox(face, 0.18, 0.06, 0.06, 0.14, 0.14, 0.06, 0x111827);
        body.add(face);
        addBox(body, 0.24, 0.12, 0.08, 0, 0.24, 0.35, 0xfacc15, {
          emissive: 0xf59e0b,
          emissiveIntensity: 0.6
        });
        addBox(body, 0.14, 0.18, 0.14, 0, 0.96, 0, 0xfacc15, {
          emissive: 0xfbbf24,
          emissiveIntensity: 0.9
        });
      } else if (cityId === 'nyc' || cityId === 'hongkong') {
        // Iconic Yellow Cab Dozer (NYC) / Red-Silver Taxi Sweeper (HK)!
        const isNyc = cityId === 'nyc';
        const cabCol = isNyc ? 0xfacc15 : 0xdc2626;
        const roofCol = isNyc ? 0xfacc15 : 0xe2e8f0;
        for (const [wx, wz] of [
          [-0.36, -0.26],
          [0.36, -0.26],
          [-0.36, 0.26],
          [0.36, 0.26]
        ]) {
          addBox(body, 0.22, 0.24, 0.2, wx, 0.12, wz, 0x18181b);
        }
        addBox(body, 0.72, 0.34, 0.88, 0, 0.34, 0, cabCol);
        addBox(body, 0.62, 0.3, 0.56, 0, 0.64, -0.06, roofCol);
        addBox(body, 0.54, 0.2, 0.58, 0, 0.62, -0.06, 0x1e293b, { castShadow: false });
        // Roof Taxi sign!
        addBox(body, 0.32, 0.14, 0.14, 0, 0.85, -0.06, 0xfef08a, {
          emissive: 0xfacc15,
          emissiveIntensity: 1.0
        });
        // Checkered side trim (NYC) & front dozer scoop blade!
        addBox(body, 0.82, 0.22, 0.14, 0, 0.22, 0.5, 0x64748b);
        addBox(body, 0.82, 0.08, 0.12, 0, 0.14, 0.58, 0xf59e0b);
        addBox(body, 0.76, 0.07, 0.7, 0, 0.34, 0, isNyc ? 0x111827 : 0xf8fafc, { castShadow: false });
      } else {
        // Tokyo Cyan/Crimson Mecha-Bot!
        addBox(body, 0.24, 0.22, 0.26, -0.2, 0.11, 0, 0x334155);
        addBox(body, 0.24, 0.22, 0.26, 0.2, 0.11, 0, 0x334155);
        addBox(body, 0.68, 0.56, 0.58, 0, 0.48, 0, 0x38bdf8);
        addBox(body, 0.54, 0.18, 0.08, 0, 0.56, 0.31, 0x0f172a);
        addBox(body, 0.44, 0.1, 0.08, 0, 0.56, 0.35, 0xfef08a, {
          emissive: 0xfacc15,
          emissiveIntensity: 1.2
        });
        addBox(body, 0.16, 0.36, 0.18, -0.42, 0.48, 0.06, 0x1e293b);
        addBox(body, 0.16, 0.36, 0.18, 0.42, 0.48, 0.06, 0x1e293b);
        addBox(body, 0.1, 0.28, 0.1, 0, 0.9, 0, 0x94a3b8);
        addBox(body, 0.22, 0.22, 0.22, 0, 1.08, 0, 0xf43f5e, {
          emissive: 0xf43f5e,
          emissiveIntensity: 1.2
        });
      }
      g.add(body);
      g.userData.animPivot = body;
      return 1.2;
    }
    default:
      return 0.6;
  }
}
