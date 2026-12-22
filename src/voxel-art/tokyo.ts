import * as THREE from 'three';
import type { TileKind } from '../types';
import {
  addBox,
  addHazardRing,
  addOverhangSign,
  addRecessedWindows,
  addStripedAwning
} from './primitives';
import { buildSharedTile } from './shared';

export function buildTokyoTile(g: THREE.Group, kind: TileKind | 'crystal' | 'bot'): number {
  switch (kind) {
    case 'b1': {
      // Glowing Shinjuku Neon Bollard + traffic cone & crosswalk plate
      addBox(g, 0.96, 0.08, 0.96, 0, 0.04, 0, 0x1e293b);
      addBox(g, 0.72, 0.04, 0.2, 0, 0.1, 0.22, 0xe2e8f0, { castShadow: false });
      addBox(g, 0.24, 0.48, 0.24, -0.14, 0.32, -0.04, 0x334155);
      addBox(g, 0.3, 0.12, 0.3, -0.14, 0.48, -0.04, 0x38bdf8, {
        emissive: 0x38bdf8,
        emissiveIntensity: 1.25
      });
      addBox(g, 0.18, 0.08, 0.18, -0.14, 0.6, -0.04, 0xf8fafc);
      // Iconic tiny glowing orange traffic cone beside it
      addBox(g, 0.24, 0.06, 0.24, 0.26, 0.11, 0.08, 0x0f172a);
      addBox(g, 0.18, 0.18, 0.18, 0.26, 0.23, 0.08, 0xf97316);
      addBox(g, 0.12, 0.12, 0.12, 0.26, 0.38, 0.08, 0xf8fafc);
      addBox(g, 0.08, 0.1, 0.08, 0.26, 0.49, 0.08, 0xf97316);
      return 0.66;
    }
    case 'b2': {
      // Twin Glowing Japanese Vending Machines + blue bottle recycle bin!
      addBox(g, 1.12, 0.09, 0.86, 0, 0.045, 0, 0x1e293b);
      for (const [vx, col, accent] of [
        [-0.24, 0xf8fafc, 0xe11d48],
        [0.24, 0xe0f2fe, 0x2563eb]
      ] as Array<[number, number, number]>) {
        addBox(g, 0.42, 0.88, 0.44, vx, 0.52, -0.04, col);
        addBox(g, 0.34, 0.4, 0.06, vx, 0.66, 0.2, 0x38bdf8, {
          emissive: 0x38bdf8,
          emissiveIntensity: 1.0,
          castShadow: false
        });
        // Tiny colorful drink rows
        addBox(g, 0.08, 0.09, 0.04, vx - 0.08, 0.72, 0.24, 0xf43f5e, { emissive: 0xf43f5e, emissiveIntensity: 0.7, castShadow: false });
        addBox(g, 0.08, 0.09, 0.04, vx + 0.06, 0.72, 0.24, 0xfacc15, { emissive: 0xfacc15, emissiveIntensity: 0.7, castShadow: false });
        addBox(g, 0.34, 0.18, 0.06, vx, 0.28, 0.2, accent, { castShadow: false });
      }
      addBox(g, 0.22, 0.44, 0.26, 0.52, 0.3, -0.04, 0x0284c7);
      addBox(g, 0.14, 0.06, 0.12, 0.52, 0.54, -0.04, 0xe0f2fe, { castShadow: false });
      return 1.0;
    }
    case 'b3': {
      // Ramen Yatai food cart with spoked wheels, pitched crimson tarp, noren & steaming counter!
      addBox(g, 1.18, 0.08, 0.96, 0, 0.04, 0, 0x16213e);
      // Cart wheels
      addBox(g, 0.1, 0.26, 0.26, -0.52, 0.19, 0.2, 0x0f172a);
      addBox(g, 0.1, 0.26, 0.26, 0.52, 0.19, 0.2, 0x0f172a);
      addBox(g, 0.96, 0.44, 0.62, 0, 0.32, -0.04, 0x5c3d2e);
      // Bright yellow-white glowing counter interior + ramen bowls!
      addBox(g, 0.76, 0.26, 0.12, 0, 0.66, 0.1, 0xfef08a, {
        emissive: 0xfacc15,
        emissiveIntensity: 0.85,
        castShadow: false
      });
      addBox(g, 0.16, 0.1, 0.16, -0.18, 0.56, 0.24, 0xf8fafc);
      addBox(g, 0.16, 0.1, 0.16, 0.18, 0.56, 0.24, 0xdc2626);
      // Corner poles + bold crimson sloped canopy visible from 58°!
      for (const px of [-0.44, 0.44]) {
        addBox(g, 0.07, 0.48, 0.07, px, 0.72, 0.24, 0x94a3b8);
        addBox(g, 0.07, 0.48, 0.07, px, 0.72, -0.32, 0x94a3b8);
      }
      addBox(g, 1.14, 0.12, 0.88, 0, 0.98, -0.02, 0xe11d48, {
        emissive: 0xe11d48,
        emissiveIntensity: 0.7
      });
      addBox(g, 0.92, 0.1, 0.62, 0, 1.08, -0.02, 0xf43f5e, {
        emissive: 0xf43f5e,
        emissiveIntensity: 0.65
      });
      // Red stools
      addBox(g, 0.18, 0.2, 0.18, -0.26, 0.18, 0.36, 0xdc2626);
      addBox(g, 0.18, 0.2, 0.18, 0.26, 0.18, 0.36, 0xdc2626);
      return 1.18;
    }
    case 'b4': {
      // 24h Konbini Store (unmistakable emerald/white/orange glowing wrap-band + rooftop AC!)
      addBox(g, 1.28, 0.1, 1.16, 0, 0.05, 0, 0x16213e);
      addBox(g, 1.14, 0.82, 0.94, 0, 0.5, -0.02, 0x1e293b);
      // Bright glass retail front + sliding door
      addBox(g, 1.0, 0.46, 0.06, 0, 0.32, 0.48, 0xe0f2fe, {
        emissive: 0x7dd3fc,
        emissiveIntensity: 0.85,
        castShadow: false
      });
      addBox(g, 0.28, 0.36, 0.06, 0, 0.27, 0.51, 0x38bdf8, { castShadow: false });
      // Signature tri-stripe Konbini fascia running all around!
      addBox(g, 1.22, 0.1, 1.02, 0, 0.62, -0.02, 0x10b981, { emissive: 0x10b981, emissiveIntensity: 0.95 });
      addBox(g, 1.22, 0.09, 1.02, 0, 0.72, -0.02, 0xf8fafc, { emissive: 0xffffff, emissiveIntensity: 0.65 });
      addBox(g, 1.22, 0.09, 1.02, 0, 0.82, -0.02, 0xf97316, { emissive: 0xf97316, emissiveIntensity: 0.9 });
      // Crisp pale roof slab + rooftop cooling units
      addBox(g, 1.16, 0.08, 0.96, 0, 0.94, -0.02, 0x64748b);
      addBox(g, 0.3, 0.16, 0.26, -0.26, 1.06, -0.1, 0xcbd5e1);
      addBox(g, 0.24, 0.14, 0.24, 0.24, 1.05, 0.08, 0x94a3b8);
      return 1.16;
    }
    case 'b5': {
      // Shinjuku Izakaya with glowing crimson vertical blade sign, warm lanterns & striped awning!
      addBox(g, 1.28, 0.1, 1.2, 0, 0.05, 0, 0x0f172a);
      addBox(g, 1.06, 1.28, 0.94, -0.08, 0.72, 0, 0x162447);
      addRecessedWindows(g, 1.06, 0.94, 2, 2, 0.62, 0.42, 0xfda4af, 0x0f172a, 0x334155, 0xf43f5e, 0.75);
      addStripedAwning(g, 0.96, 0.46, 0.47, 0.22, 5, 0xe11d48, 0xfef3c7);
      // Giant glowing vertical crimson neon blade sign sticking cleanly out right!
      addOverhangSign(g, 0.6, 0.94, 0.14, 0.24, 0.96, 0.34, 0xe11d48, 0xfef08a, 0x0f172a, true, 'x-');
      // Dark rooftop parapet + exhaust duct + glowing neon edge trim
      addBox(g, 1.1, 0.12, 0.98, -0.08, 1.42, 0, 0x0f172a);
      addBox(g, 0.98, 0.06, 0.86, -0.08, 1.5, 0, 0xf43f5e, {
        emissive: 0xf43f5e,
        emissiveIntensity: 0.95,
        castShadow: false
      });
      addBox(g, 0.32, 0.2, 0.28, -0.24, 1.6, -0.1, 0x64748b);
      return 1.72;
    }
    case 'b6': {
      // Taito Arcade Cube (magenta facade + giant red rooftop cube with Space Invader on BOTH front & top!)
      addBox(g, 1.32, 0.12, 1.28, 0, 0.06, 0, 0x0f172a);
      addBox(g, 1.08, 1.46, 0.98, 0, 0.84, 0, 0x242c4c);
      // Glowing arcade storefront & mid window
      addBox(g, 0.86, 0.52, 0.08, 0, 0.42, 0.52, 0xec4899, {
        emissive: 0xec4899,
        emissiveIntensity: 0.95,
        castShadow: false
      });
      addBox(g, 0.72, 0.42, 0.08, 0, 1.1, 0.52, 0x38bdf8, {
        emissive: 0x38bdf8,
        emissiveIntensity: 0.9,
        castShadow: false
      });
      // Iconic giant crimson Taito rooftop cube
      addBox(g, 0.98, 0.56, 0.88, 0, 1.85, 0, 0xe11d48, {
        emissive: 0xe11d48,
        emissiveIntensity: 0.95
      });
      // White pixel Space Invader on FRONT face!
      addBox(g, 0.46, 0.16, 0.06, 0, 1.85, 0.47, 0xffffff, { emissive: 0xffffff, emissiveIntensity: 1.0, castShadow: false });
      addBox(g, 0.12, 0.12, 0.06, -0.14, 1.98, 0.47, 0xffffff, { emissive: 0xffffff, emissiveIntensity: 1.0, castShadow: false });
      addBox(g, 0.12, 0.12, 0.06, 0.14, 1.98, 0.47, 0xffffff, { emissive: 0xffffff, emissiveIntensity: 1.0, castShadow: false });
      // White pixel Space Invader on TOP face so it reads clearly from 58°!
      addBox(g, 0.52, 0.05, 0.2, 0, 2.16, 0, 0xffffff, { emissive: 0xffffff, emissiveIntensity: 1.0, castShadow: false });
      addBox(g, 0.14, 0.05, 0.14, -0.16, 2.16, -0.16, 0xffffff, { emissive: 0xffffff, emissiveIntensity: 1.0, castShadow: false });
      addBox(g, 0.14, 0.05, 0.14, 0.16, 2.16, -0.16, 0xffffff, { emissive: 0xffffff, emissiveIntensity: 1.0, castShadow: false });
      addBox(g, 0.12, 0.05, 0.12, -0.22, 2.16, 0.16, 0xffffff, { emissive: 0xffffff, emissiveIntensity: 1.0, castShadow: false });
      addBox(g, 0.12, 0.05, 0.12, 0.22, 2.16, 0.16, 0xffffff, { emissive: 0xffffff, emissiveIntensity: 1.0, castShadow: false });
      return 2.24;
    }
    case 'b7': {
      // Shibuya LED Tower (emerald wrap-band + dual video screens + rooftop helipad & beacons!)
      addBox(g, 1.34, 0.14, 1.32, 0, 0.07, 0, 0x0f172a);
      addBox(g, 1.14, 2.28, 1.06, 0, 1.28, 0, 0x13203d);
      addRecessedWindows(g, 1.14, 1.06, 3, 2, 0.52, 0.4, 0x38bdf8, 0x0b152b, 0x1e3a5f, 0x38bdf8, 0.72);
      // Iconic emerald neon mid-band
      addBox(g, 1.24, 0.24, 1.16, 0, 1.54, 0, 0x10b981, {
        emissive: 0x10b981,
        emissiveIntensity: 1.05
      });
      // Split portrait LED billboard screens
      addBox(g, 0.46, 0.58, 0.08, -0.25, 2.02, 0.58, 0x93c5fd, {
        emissive: 0x60a5fa,
        emissiveIntensity: 1.0,
        castShadow: false
      });
      addBox(g, 0.46, 0.58, 0.08, 0.25, 2.02, 0.58, 0xfda4af, {
        emissive: 0xf43f5e,
        emissiveIntensity: 1.0,
        castShadow: false
      });
      // Helipad top (reads unmistakably from 58°!) + twin red aviation beacons
      addBox(g, 1.18, 0.12, 1.1, 0, 2.48, 0, 0x334155);
      addBox(g, 0.7, 0.04, 0.7, 0, 2.56, 0, 0x0f172a, { castShadow: false });
      addBox(g, 0.12, 0.05, 0.44, -0.14, 2.59, 0, 0xfacc15, { emissive: 0xfacc15, emissiveIntensity: 0.9, castShadow: false });
      addBox(g, 0.12, 0.05, 0.44, 0.14, 2.59, 0, 0xfacc15, { emissive: 0xfacc15, emissiveIntensity: 0.9, castShadow: false });
      addBox(g, 0.36, 0.05, 0.1, 0, 2.59, 0, 0xfacc15, { emissive: 0xfacc15, emissiveIntensity: 0.9, castShadow: false });
      addBox(g, 0.16, 0.16, 0.16, -0.44, 2.66, -0.38, 0xf43f5e, { emissive: 0xf43f5e, emissiveIntensity: 1.35 });
      addBox(g, 0.16, 0.16, 0.16, 0.44, 2.66, -0.38, 0xf43f5e, { emissive: 0xf43f5e, emissiveIntensity: 1.35 });
      return 2.75;
    }
    case 'b8': {
      // Floating Mode Gakuen Cocoon Sky-Tower with glowing cyan lattice rings!
      const fp = new THREE.Group();
      fp.position.y = 0.34;
      addBox(fp, 0.98, 0.62, 0.98, 0, 0.31, 0, 0x13264a);
      addBox(fp, 1.16, 0.82, 1.16, 0, 1.02, 0, 0x183059);
      addBox(fp, 0.92, 0.64, 0.92, 0, 1.74, 0, 0x1d3866);
      addBox(fp, 0.58, 0.5, 0.58, 0, 2.3, 0, 0x224175);
      addBox(fp, 0.32, 0.24, 0.32, 0, 2.64, 0, 0xe0f2fe, {
        emissive: 0x38bdf8,
        emissiveIntensity: 1.05
      });
      [0.64, 1.08, 1.54, 2.02].forEach((ly, i) => {
        const bw = i < 2 ? 1.22 : i === 2 ? 0.98 : 0.66;
        addBox(fp, bw, 0.08, bw, 0, ly, 0, 0xe0f2fe, {
          emissive: 0x38bdf8,
          emissiveIntensity: 1.05,
          castShadow: false
        });
      });
      g.add(fp);
      g.userData.floatPivot = fp;
      return 2.95;
    }
    case 'b9': {
      // Neo-Tokyo Citadel (crimson-white Tokyo Tower lattice + twin orbiting neon halo rings!)
      const fp = new THREE.Group();
      fp.position.y = 0.44;
      addBox(fp, 1.34, 0.16, 1.34, 0, 0.08, 0, 0x38bdf8, { emissive: 0x38bdf8, emissiveIntensity: 1.0 });
      addBox(fp, 0.96, 0.62, 0.96, 0, 0.47, 0, 0x0f1b38);
      // Iconic red-white-red Tokyo Tower spire crown
      addBox(fp, 0.78, 0.52, 0.78, 0, 1.04, 0, 0xe11d48, { emissive: 0xe11d48, emissiveIntensity: 0.7 });
      addBox(fp, 0.62, 0.4, 0.62, 0, 1.5, 0, 0xf8fafc, { emissive: 0xe0f2fe, emissiveIntensity: 0.55 });
      addBox(fp, 0.44, 0.54, 0.44, 0, 1.98, 0, 0xe11d48, { emissive: 0xe11d48, emissiveIntensity: 0.85 });
      addBox(fp, 0.22, 0.36, 0.22, 0, 2.42, 0, 0xf8fafc, { emissive: 0xe0f2fe, emissiveIntensity: 0.7 });
      addBox(fp, 0.12, 0.58, 0.12, 0, 2.9, 0, 0xfacc15, { emissive: 0xfacc15, emissiveIntensity: 1.25 });
      g.add(fp);
      g.userData.floatPivot = fp;

      const orbit = new THREE.Group();
      orbit.position.y = 1.65;
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        addBox(orbit, 0.22, 0.12, 0.22, Math.cos(a) * 0.78, 0, Math.sin(a) * 0.78, i % 2 === 0 ? 0xf43f5e : 0x38bdf8, {
          emissive: i % 2 === 0 ? 0xf43f5e : 0x38bdf8,
          emissiveIntensity: 1.2,
          castShadow: false
        });
      }
      g.add(orbit);
      g.userData.orbitProp = orbit;
      return 3.55;
    }
    case 'bear': {
      // Mecha Kaiju — 5 oversized glowing cyan dorsal spikes down spine + tilted-up jaw + spiked tail!
      addHazardRing(g, 0x14b8a6, false);
      const body = new THREE.Group();
      addBox(body, 0.26, 0.2, 0.3, -0.2, 0.1, 0.04, 0x0f766e);
      addBox(body, 0.26, 0.2, 0.3, 0.2, 0.1, 0.04, 0x0f766e);
      addBox(body, 0.66, 0.56, 0.56, 0, 0.46, 0, 0x14b8a6);
      addBox(body, 0.44, 0.36, 0.1, 0, 0.44, 0.29, 0x99f6e4);
      // Armored claws
      addBox(body, 0.16, 0.18, 0.28, -0.38, 0.52, 0.2, 0x0d9488);
      addBox(body, 0.16, 0.18, 0.28, 0.38, 0.52, 0.2, 0x0d9488);
      // Tilted-up roaring kaiju head
      const head = new THREE.Group();
      head.position.set(0, 0.92, 0.12);
      head.rotation.x = -0.3;
      addBox(head, 0.58, 0.42, 0.58, 0, 0, 0, 0x14b8a6);
      addBox(head, 0.44, 0.12, 0.34, 0, -0.14, 0.2, 0xf43f5e); // glowing open mouth hint
      addBox(head, 0.12, 0.1, 0.06, -0.17, 0.08, 0.3, 0xfacc15, { emissive: 0xfacc15, emissiveIntensity: 1.3 });
      addBox(head, 0.12, 0.1, 0.06, 0.17, 0.08, 0.3, 0xfacc15, { emissive: 0xfacc15, emissiveIntensity: 1.3 });
      // Head dorsal spike
      addBox(head, 0.18, 0.26, 0.2, 0, 0.32, -0.12, 0x38bdf8, { emissive: 0x38bdf8, emissiveIntensity: 1.3 });
      body.add(head);
      // Back spines clearly visible from 58°!
      addBox(body, 0.18, 0.26, 0.18, 0, 0.8, -0.22, 0x38bdf8, { emissive: 0x38bdf8, emissiveIntensity: 1.25 });
      addBox(body, 0.16, 0.24, 0.16, 0, 0.58, -0.34, 0x22d3ee, { emissive: 0x22d3ee, emissiveIntensity: 1.2 });
      // Wagging spiked tail
      const tail = new THREE.Group();
      tail.position.set(0, 0.28, -0.28);
      addBox(tail, 0.28, 0.22, 0.26, 0, 0, -0.14, 0x0f766e);
      addBox(tail, 0.18, 0.18, 0.22, 0, 0.02, -0.36, 0x14b8a6);
      addBox(tail, 0.12, 0.2, 0.14, 0, 0.18, -0.3, 0x38bdf8, { emissive: 0x38bdf8, emissiveIntensity: 1.2 });
      body.add(tail);
      g.add(body);
      g.userData.animPivot = body;
      g.userData.tailPivot = tail;
      return 1.44;
    }
    case 'ninja': {
      // Cyber Shinobi — wide neon-pink-trimmed conical hat + glowing cyan visor + crossed katanas!
      addHazardRing(g, 0xf43f5e, true);
      const body = new THREE.Group();
      addBox(body, 0.16, 0.22, 0.18, -0.16, 0.11, 0, 0x0f172a);
      addBox(body, 0.16, 0.22, 0.18, 0.16, 0.11, 0, 0x0f172a);
      addBox(body, 0.5, 0.46, 0.38, 0, 0.44, 0, 0x1e293b);
      addBox(body, 0.14, 0.36, 0.08, 0, 0.46, 0.22, 0xf43f5e, { emissive: 0xf43f5e, emissiveIntensity: 1.15 });
      // Crossed glowing magenta katanas behind shoulders (readable from above!)
      const k1 = addBox(body, 0.09, 0.88, 0.08, -0.04, 0.72, -0.24, 0xf472b6, {
        emissive: 0xf43f5e,
        emissiveIntensity: 1.2
      });
      k1.rotation.z = 0.65;
      const k2 = addBox(body, 0.09, 0.88, 0.08, 0.04, 0.72, -0.26, 0x38bdf8, {
        emissive: 0x38bdf8,
        emissiveIntensity: 1.15
      });
      k2.rotation.z = -0.65;
      // Head with wide neon-rimmed conical cyber hat!
      const head = new THREE.Group();
      head.position.set(0, 0.9, 0.05);
      head.rotation.x = -0.25;
      addBox(head, 0.48, 0.38, 0.44, 0, 0, 0, 0x0f172a);
      addBox(head, 0.4, 0.12, 0.08, 0, 0.02, 0.24, 0x00f5d4, { emissive: 0x00f5d4, emissiveIntensity: 1.35 });
      addBox(head, 0.94, 0.09, 0.94, 0, 0.22, 0, 0x1e293b);
      addBox(head, 0.98, 0.04, 0.98, 0, 0.19, 0, 0xf43f5e, {
        emissive: 0xf43f5e,
        emissiveIntensity: 1.1,
        castShadow: false
      });
      addBox(head, 0.6, 0.1, 0.6, 0, 0.31, 0, 0x334155);
      addBox(head, 0.28, 0.09, 0.28, 0, 0.4, 0, 0xf43f5e, { emissive: 0xf43f5e, emissiveIntensity: 1.0 });
      body.add(head);
      // Fluttering scarf tail
      const tail = new THREE.Group();
      tail.position.set(0.16, 0.68, -0.18);
      addBox(tail, 0.14, 0.1, 0.48, 0, 0, -0.24, 0xf43f5e, { emissive: 0xf43f5e, emissiveIntensity: 0.9 });
      body.add(tail);
      g.add(body);
      g.userData.animPivot = body;
      g.userData.tailPivot = tail;
      return 1.38;
    }
    case 'tombstone': {
      // Glowing Gacha Capsule in dispenser base
      addBox(g, 0.68, 0.1, 0.68, 0, 0.05, 0, 0x1e293b);
      addBox(g, 0.58, 0.26, 0.58, 0, 0.24, 0, 0xe2e8f0);
      addBox(g, 0.64, 0.07, 0.64, 0, 0.38, 0, 0x0f172a);
      addBox(g, 0.58, 0.26, 0.58, 0, 0.52, 0, 0xf43f5e, { emissive: 0xf43f5e, emissiveIntensity: 0.55 });
      addBox(g, 0.34, 0.08, 0.34, 0, 0.68, 0, 0xfda4af, { castShadow: false });
      return 0.74;
    }
    case 'shrine1': {
      // Glowing Holo-Kiosk terminal
      addBox(g, 0.92, 0.14, 0.88, 0, 0.07, 0, 0x1e293b);
      addBox(g, 0.62, 0.88, 0.48, 0, 0.58, 0, 0x334155);
      addBox(g, 0.5, 0.54, 0.08, 0, 0.64, 0.27, 0x38bdf8, { emissive: 0x38bdf8, emissiveIntensity: 1.15 });
      addBox(g, 0.74, 0.12, 0.6, 0, 1.08, 0, 0x10b981, { emissive: 0x10b981, emissiveIntensity: 0.95 });
      addBox(g, 0.1, 0.32, 0.1, 0.2, 1.3, 0, 0x38bdf8, { emissive: 0x38bdf8, emissiveIntensity: 1.1 });
      return 1.48;
    }
    case 'shrine2': {
      // Akiba Mega-Relay Dish Tower
      addBox(g, 1.18, 0.16, 1.18, 0, 0.08, 0, 0x1e293b);
      addBox(g, 0.84, 0.92, 0.84, 0, 0.62, 0, 0x312e81);
      addBox(g, 1.02, 0.18, 1.02, 0, 1.16, 0, 0xa855f7, { emissive: 0xa855f7, emissiveIntensity: 1.05 });
      addBox(g, 0.62, 0.22, 0.62, 0, 1.36, 0, 0x4c1d95);
      addBox(g, 0.14, 0.62, 0.14, 0, 1.76, 0, 0x38bdf8, { emissive: 0x38bdf8, emissiveIntensity: 1.25 });
      addBox(g, 0.32, 0.08, 0.32, 0, 1.94, 0, 0xf43f5e, { emissive: 0xf43f5e, emissiveIntensity: 1.1, castShadow: false });
      return 2.1;
    }
    default:
      return buildSharedTile(g, kind, 'tokyo');
  }
}
