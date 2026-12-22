import * as THREE from 'three';
import type { TileKind } from '../types';
import {
  addBox,
  addBoxAC,
  addHazardRing,
  addOverhangSign,
  addRecessedWindows,
  addStripedAwning
} from './primitives';
import { buildSharedTile } from './shared';

export function buildHongKongTile(g: THREE.Group, kind: TileKind | 'crystal' | 'bot'): number {
  switch (kind) {
    case 'b1': {
      // Iconic Red Dai Pai Dong Stools + Blue Plastic Crate + produce!
      addBox(g, 0.96, 0.07, 0.96, 0, 0.035, 0, 0x9b9589);
      for (const [sx, sz] of [
        [-0.2, 0.12],
        [-0.08, -0.24]
      ]) {
        addBox(g, 0.32, 0.28, 0.32, sx, 0.21, sz, 0xb91c1c);
        addBox(g, 0.38, 0.07, 0.38, sx, 0.38, sz, 0xef4444);
      }
      addBox(g, 0.42, 0.28, 0.42, 0.22, 0.21, 0.06, 0x2563eb);
      addBox(g, 0.32, 0.12, 0.32, 0.22, 0.38, 0.06, 0xfacc15); // produce / lemons
      return 0.48;
    }
    case 'b2': {
      // Authentic HK Bamboo Scaffolding Rig with cross-bracing & bright emerald safety mesh!
      addBox(g, 1.06, 0.08, 0.94, 0, 0.04, 0, 0x9b9589);
      for (const sx of [-0.42, 0, 0.42]) {
        for (const sz of [-0.32, 0.32]) {
          addBox(g, 0.07, 1.06, 0.07, sx, 0.61, sz, 0xca8a04);
        }
      }
      [0.34, 0.68, 1.0].forEach((hy) => {
        addBox(g, 0.94, 0.06, 0.72, 0, hy, 0, 0xa16207);
      });
      // Green woven safety net + wooden catwalk plank
      addBox(g, 0.78, 0.66, 0.06, 0, 0.56, -0.28, 0x15803d, { castShadow: false });
      addBox(g, 0.78, 0.05, 0.26, 0, 0.71, 0.06, 0xd9b382, { castShadow: false });
      addBox(g, 0.26, 0.18, 0.22, -0.18, 1.12, 0, 0xf59e0b);
      return 1.24;
    }
    case 'b3': {
      // Dai Pai Dong Street Kitchen with pitched green-white striped tent, wok counter & stools!
      addBox(g, 1.2, 0.09, 1.14, 0, 0.045, 0, 0x9b9589);
      addBox(g, 0.96, 0.52, 0.58, 0, 0.35, -0.1, 0xd4c8b0);
      addBox(g, 0.98, 0.08, 0.22, 0, 0.38, 0.22, 0x78716c); // counter top
      addBox(g, 0.24, 0.1, 0.24, -0.2, 0.46, 0.2, 0x1f2937); // iron wok!
      addBox(g, 0.18, 0.09, 0.18, 0.22, 0.45, 0.2, 0xfef08a); // noodle pot
      // Striped green/white overhead tarp roof
      addStripedAwning(g, 1.16, 0.92, -0.48, 0.98, 5, 0x15803d, 0xf8fafc);
      addBox(g, 0.9, 0.1, 0.48, 0, 1.02, -0.02, 0x166534);
      // Iconic red & blue stools in front
      addBox(g, 0.22, 0.2, 0.22, -0.28, 0.19, 0.42, 0xdc2626);
      addBox(g, 0.22, 0.2, 0.22, 0.28, 0.19, 0.42, 0x2563eb);
      return 1.12;
    }
    case 'b4': {
      // Cha Chaan Teng Diner (yellow signboard + teal-white striped awning + warm bakery interior!)
      addBox(g, 1.24, 0.1, 1.16, 0, 0.05, 0, 0x8f897e);
      addBox(g, 1.12, 0.88, 0.92, 0, 0.54, -0.02, 0xcbc2ae);
      addBox(g, 0.96, 0.44, 0.06, 0, 0.34, 0.47, 0xfff3c4, {
        emissive: 0xffd166,
        emissiveIntensity: 0.42,
        castShadow: false
      });
      addStripedAwning(g, 1.16, 0.62, 0.46, 0.26, 6, 0x0f766e, 0xf8fafc);
      // Iconic bold yellow HK fascia sign
      addBox(g, 1.18, 0.22, 0.14, 0, 0.86, 0.5, 0xfbbf24);
      addBox(g, 0.84, 0.09, 0.05, 0, 0.86, 0.59, 0xb91c1c, { castShadow: false });
      // Roof edge & AC units
      addBox(g, 1.18, 0.12, 0.98, 0, 1.04, -0.02, 0x0f766e);
      addBoxAC(g, -0.26, 1.16, 0.08);
      addBoxAC(g, 0.26, 1.16, -0.14);
      return 1.26;
    }
    case 'b5': {
      // Weathered Tong Lau Walkup with concrete balcony slabs, box AC clusters & rooftop parapet!
      addBox(g, 1.32, 0.12, 1.28, 0, 0.06, 0, 0x8f897e);
      addBox(g, 1.14, 1.42, 0.98, 0, 0.82, 0, 0xbfb8a4);
      addRecessedWindows(g, 1.14, 0.98, 2, 2, 0.62, 0.52, 0x2b2d2f, 0x57534e, 0x7a7365);
      // Concrete slab ledges
      addBox(g, 1.22, 0.1, 1.06, 0, 0.86, 0, 0x7a7365);
      addBox(g, 1.22, 0.12, 1.06, 0, 1.58, 0, 0x5c584f);
      // Rooftop recessed inner terrace + skylight + water box
      addBox(g, 0.96, 0.06, 0.8, 0, 1.66, 0, 0x78716c, { castShadow: false });
      addBox(g, 0.36, 0.24, 0.32, -0.24, 1.78, -0.1, 0x94a3b8);
      addBoxAC(g, -0.28, 0.48, 0.56);
      addBoxAC(g, 0.3, 1.02, 0.56);
      addBoxAC(g, 0.32, 1.74, 0.12);
      return 1.92;
    }
    case 'b6': {
      // Iconic Mong Kok Signage Block — bristling with cantilevered HK signs on 3 sides!
      addBox(g, 1.34, 0.12, 1.28, 0, 0.06, 0, 0x8f897e);
      addBox(g, 0.98, 1.88, 0.92, 0, 1.04, 0, 0xd4c8b0);
      addRecessedWindows(g, 0.98, 0.92, 3, 2, 0.54, 0.48, 0x2b2d2f, 0x57534e, 0x827866);
      // Layered projecting HK signs (crimson/gold, black/amber, teal/white, sunny yellow/red!)
      addOverhangSign(g, 0.72, 1.56, 0.08, 0.62, 0.36, 0.14, 0x1c1917, 0xf59e0b, 0xd97706, true, 'x-');
      addOverhangSign(g, -0.68, 1.2, 0.14, 0.56, 0.32, 0.14, 0xb91c1c, 0xfef08a, 0x450a0a, true, 'x+');
      addOverhangSign(g, 0.12, 0.88, 0.68, 0.68, 0.3, 0.14, 0x0f766e, 0xf8fafc, 0x0d4f52, false, 'z-');
      addOverhangSign(g, -0.6, 1.66, -0.14, 0.48, 0.28, 0.14, 0xfacc15, 0xdc2626, 0x92400e, false, 'x+');
      addBox(g, 1.06, 0.12, 1.0, 0, 2.02, 0, 0x4f4d46);
      addBoxAC(g, 0.2, 2.16, -0.14);
      return 2.26;
    }
    case 'b7': {
      // Emerald Glass Bank Tower (stepped triangular-inspired Bank of China vibe + diagonal mint mullions!)
      addBox(g, 1.38, 0.14, 1.34, 0, 0.07, 0, 0x475569);
      addBox(g, 1.18, 1.32, 1.12, 0, 0.8, 0, 0x1b6e66);
      addBox(g, 0.96, 1.1, 0.92, 0, 2.0, 0, 0x0f766e);
      // Crisp horizontal & vertical mint curtain-wall grid
      for (const ly of [0.5, 0.9, 1.3, 1.72, 2.12, 2.48]) {
        const bw = ly < 1.5 ? 1.24 : 1.02;
        const bd = ly < 1.5 ? 1.18 : 0.98;
        addBox(g, bw, 0.055, bd, 0, ly, 0, 0x99f6e4, { castShadow: false });
      }
      for (const mx of [-0.36, 0.36]) {
        addBox(g, 0.07, 2.34, 0.07, mx, 1.34, 0.56, 0xccfbf1, { castShadow: false });
        addBox(g, 0.07, 2.34, 0.07, mx, 1.34, -0.56, 0xccfbf1, { castShadow: false });
      }
      // Twin needle roof spires
      addBox(g, 0.08, 0.56, 0.08, -0.22, 2.84, 0, 0xe2e8f0, { emissive: 0x99f6e4, emissiveIntensity: 0.4 });
      addBox(g, 0.08, 0.44, 0.08, 0.22, 2.78, 0, 0xe2e8f0);
      return 3.16;
    }
    case 'b8': {
      // Floating Victoria Sky-Spire over emerald harbor mirror pad!
      addBox(g, 1.36, 0.12, 1.36, 0, 0.06, 0, 0x0d9488, { castShadow: false });
      const fp = new THREE.Group();
      fp.position.y = 0.34;
      addBox(fp, 1.08, 0.72, 1.08, 0, 0.36, 0, 0x1b6e66);
      addBox(fp, 1.16, 0.09, 1.16, 0, 0.74, 0, 0x99f6e4, { castShadow: false });
      addBox(fp, 0.86, 0.88, 0.86, 0, 1.2, 0, 0x0f766e);
      addBox(fp, 0.94, 0.09, 0.94, 0, 1.66, 0, 0xfacc15, { emissive: 0xf59e0b, emissiveIntensity: 0.48 });
      addBox(fp, 0.52, 0.56, 0.52, 0, 1.98, 0, 0x99f6e4);
      addBox(fp, 0.14, 0.56, 0.14, 0, 2.54, 0, 0xfacc15, { emissive: 0xf59e0b, emissiveIntensity: 0.95 });
      g.add(fp);
      g.userData.floatPivot = fp;
      return 3.05;
    }
    case 'b9': {
      // Harbor Crown Citadel — twin emerald-gold skyline towers joined by a glowing golden skybridge!
      const fp = new THREE.Group();
      fp.position.y = 0.46;
      addBox(fp, 1.4, 0.16, 1.36, 0, 0.08, 0, 0xfacc15, { emissive: 0xd97706, emissiveIntensity: 0.45 });
      // Twin emerald towers
      for (const sx of [-0.36, 0.36]) {
        addBox(fp, 0.52, 1.65, 0.62, sx, 0.98, 0, 0x1b6e66);
        addBox(fp, 0.58, 0.08, 0.68, sx, 1.1, 0, 0x99f6e4, { castShadow: false });
        addBox(fp, 0.58, 0.08, 0.68, sx, 1.82, 0, 0xfacc15, { emissive: 0xf59e0b, emissiveIntensity: 0.55 });
        addBox(fp, 0.32, 0.44, 0.36, sx, 2.08, 0, 0x0f766e);
      }
      // Golden Skybridge!
      addBox(fp, 0.56, 0.24, 0.38, 0, 1.34, 0, 0xfacc15, { emissive: 0xf59e0b, emissiveIntensity: 0.65 });
      addBox(fp, 0.16, 0.72, 0.16, 0, 2.52, 0, 0xfef08a, { emissive: 0xfbbf24, emissiveIntensity: 1.15 });
      g.add(fp);
      g.userData.floatPivot = fp;
      return 3.45;
    }
    case 'bear': {
      // Street Lion Dancer — huge ornate red/gold/white lion head tilted up + flowing gold-scaled silk cape!
      addHazardRing(g, 0xdc2626, false);
      const body = new THREE.Group();
      addBox(body, 0.2, 0.2, 0.22, -0.18, 0.1, 0.02, 0xfacc15);
      addBox(body, 0.2, 0.2, 0.22, 0.18, 0.1, 0.02, 0xfacc15);
      // Flowing ornate silk cape body wagging behind
      const tail = new THREE.Group();
      tail.position.set(0, 0.42, -0.06);
      addBox(tail, 0.64, 0.44, 0.62, 0, 0, -0.18, 0xdc2626);
      addBox(tail, 0.54, 0.12, 0.52, 0, 0.24, -0.18, 0xfacc15);
      addBox(tail, 0.48, 0.14, 0.22, 0, 0.1, -0.5, 0xf8fafc); // white fluffy tail fringe
      body.add(tail);
      // Oversized tilted-up Cantonese Lion Mask!
      const head = new THREE.Group();
      head.position.set(0, 0.86, 0.14);
      head.rotation.x = -0.32;
      addBox(head, 0.76, 0.56, 0.54, 0, 0, 0, 0xdc2626);
      addBox(head, 0.84, 0.18, 0.22, 0, -0.22, 0.2, 0xf8fafc); // white beard trim
      addBox(head, 0.84, 0.14, 0.22, 0, 0.24, 0.14, 0xf8fafc); // white fur crown
      addBox(head, 0.18, 0.18, 0.08, -0.2, 0.04, 0.29, 0xffffff);
      addBox(head, 0.18, 0.18, 0.08, 0.2, 0.04, 0.29, 0xffffff);
      addBox(head, 0.1, 0.1, 0.06, -0.2, 0.04, 0.34, 0x0f172a);
      addBox(head, 0.1, 0.1, 0.06, 0.2, 0.04, 0.34, 0x0f172a);
      // Golden mirror forehead medallion + proud golden horn!
      addBox(head, 0.2, 0.2, 0.14, 0, 0.22, 0.28, 0xfef08a, { emissive: 0xfacc15, emissiveIntensity: 0.7 });
      addBox(head, 0.18, 0.26, 0.18, 0, 0.42, -0.02, 0xfacc15);
      // Side ears
      addBox(head, 0.16, 0.22, 0.14, -0.44, 0.14, -0.06, 0xfacc15);
      addBox(head, 0.16, 0.22, 0.14, 0.44, 0.14, -0.06, 0xfacc15);
      body.add(head);
      g.add(body);
      g.userData.animPivot = body;
      g.userData.tailPivot = tail;
      return 1.48;
    }
    case 'ninja': {
      // Kowloon Alley Cat — sleek black tuxedo cat with tilted-up emerald eyes, red collar, gold bell & upright tail!
      addHazardRing(g, 0x4ade80, true);
      const body = new THREE.Group();
      addBox(body, 0.16, 0.18, 0.2, -0.16, 0.09, 0.08, 0xf8fafc); // white socks!
      addBox(body, 0.16, 0.18, 0.2, 0.16, 0.09, 0.08, 0xf8fafc);
      addBox(body, 0.5, 0.42, 0.52, 0, 0.38, -0.04, 0x1e293b);
      addBox(body, 0.28, 0.28, 0.08, 0, 0.36, 0.23, 0xf8fafc); // white tuxedo chest
      addBox(body, 0.52, 0.09, 0.5, 0, 0.62, 0, 0xdc2626); // red collar
      addBox(body, 0.14, 0.14, 0.1, 0, 0.58, 0.28, 0xfacc15, { emissive: 0xf59e0b, emissiveIntensity: 0.5 });
      const head = new THREE.Group();
      head.position.set(0, 0.86, 0.08);
      head.rotation.x = -0.3;
      addBox(head, 0.54, 0.42, 0.44, 0, 0, 0, 0x1e293b);
      // Tall pink-lined ears!
      for (const sx of [-0.19, 0.19]) {
        addBox(head, 0.16, 0.22, 0.12, sx, 0.28, 0.02, 0x1e293b);
        addBox(head, 0.09, 0.14, 0.06, sx, 0.27, 0.08, 0xfda4af);
      }
      addBox(head, 0.12, 0.1, 0.06, -0.14, 0.04, 0.24, 0x4ade80, { emissive: 0x4ade80, emissiveIntensity: 0.9 });
      addBox(head, 0.12, 0.1, 0.06, 0.14, 0.04, 0.24, 0x4ade80, { emissive: 0x4ade80, emissiveIntensity: 0.9 });
      addBox(head, 0.1, 0.07, 0.06, 0, -0.06, 0.25, 0xfda4af);
      body.add(head);
      // Upright wagging white-tipped tail!
      const tail = new THREE.Group();
      tail.position.set(0, 0.46, -0.32);
      addBox(tail, 0.12, 0.58, 0.12, 0, 0.28, 0, 0x1e293b);
      addBox(tail, 0.14, 0.16, 0.14, 0, 0.6, 0, 0xf8fafc);
      body.add(tail);
      g.add(body);
      g.userData.animPivot = body;
      g.userData.tailPivot = tail;
      return 1.3;
    }
    case 'tombstone': {
      // Ornate Bronze Incense Censer with glowing red incense sticks
      addBox(g, 0.66, 0.14, 0.66, 0, 0.07, 0, 0x57534e);
      addBox(g, 0.48, 0.36, 0.48, 0, 0.32, 0, 0xb45309);
      addBox(g, 0.56, 0.09, 0.56, 0, 0.54, 0, 0xf59e0b);
      addBox(g, 0.1, 0.2, 0.12, -0.28, 0.4, 0, 0xd97706); // handles
      addBox(g, 0.1, 0.2, 0.12, 0.28, 0.4, 0, 0xd97706);
      addBox(g, 0.06, 0.26, 0.06, -0.08, 0.7, 0, 0xdc2626);
      addBox(g, 0.06, 0.28, 0.06, 0.08, 0.71, 0, 0xdc2626);
      addBox(g, 0.08, 0.08, 0.08, -0.08, 0.85, 0, 0xf97316, { emissive: 0xf97316, emissiveIntensity: 1.0, castShadow: false });
      return 0.94;
    }
    case 'shrine1': {
      // Iconic Red & Gold Pawn Shop Arch Sign
      addBox(g, 1.08, 0.14, 0.88, 0, 0.07, 0, 0x78716c);
      addBox(g, 0.18, 0.94, 0.18, -0.34, 0.58, 0, 0x991b1b);
      addBox(g, 0.18, 0.94, 0.18, 0.34, 0.58, 0, 0x991b1b);
      addBox(g, 0.98, 0.42, 0.28, 0, 1.08, 0, 0x991b1b);
      addBox(g, 0.68, 0.2, 0.08, 0, 1.08, 0.18, 0xfacc15, { emissive: 0xf59e0b, emissiveIntensity: 0.65 });
      addBox(g, 1.12, 0.12, 0.36, 0, 1.34, 0, 0xfacc15);
      return 1.44;
    }
    case 'shrine2': {
      // Wong Tai Sin Golden Hall with tiered gold eaves & crimson pillars
      addBox(g, 1.3, 0.16, 1.28, 0, 0.08, 0, 0x9ca3af);
      addBox(g, 1.02, 0.78, 0.9, 0, 0.54, 0, 0xb91c1c);
      addBox(g, 0.44, 0.48, 0.08, 0, 0.4, 0.48, 0xfef08a, { emissive: 0xf59e0b, emissiveIntensity: 0.55 });
      addBox(g, 1.3, 0.15, 1.18, 0, 1.0, 0, 0xf59e0b);
      addBox(g, 0.94, 0.22, 0.84, 0, 1.18, 0, 0xd97706);
      addBox(g, 0.5, 0.22, 0.48, 0, 1.4, 0, 0xfacc15, { emissive: 0xf59e0b, emissiveIntensity: 0.6 });
      return 1.56;
    }
    default:
      return buildSharedTile(g, kind, 'hongkong');
  }
}
