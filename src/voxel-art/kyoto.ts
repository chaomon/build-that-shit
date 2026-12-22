import * as THREE from 'three';
import type { TileKind } from '../types';
import {
  addBox,
  addHazardRing,
  addRecessedWindows,
  addSteppedGableRoof,
  addStoneLantern,
  addStripedAwning,
  addVoxelTree
} from './primitives';
import { buildSharedTile } from './shared';

export function buildKyotoTile(g: THREE.Group, kind: TileKind | 'crystal' | 'bot'): number {
  switch (kind) {
    case 'b1': {
      // Zen Moss Garden Mound with stepping stones, tiny stream edge & sakura petals
      addBox(g, 1.08, 0.1, 1.08, 0, 0.05, 0, 0x6f8d5b);
      addBox(g, 0.84, 0.12, 0.72, -0.06, 0.14, 0.04, 0x52b788);
      addBox(g, 0.5, 0.1, 0.44, -0.14, 0.23, 0.08, 0x40916c);
      // Stepping stones & zen rock
      addBox(g, 0.28, 0.18, 0.24, 0.26, 0.18, -0.2, 0x78716c);
      addBox(g, 0.18, 0.12, 0.16, 0.34, 0.14, 0.02, 0x9ca3af);
      addBox(g, 0.16, 0.06, 0.14, -0.2, 0.3, 0.1, 0xf472b6, { castShadow: false });
      addBox(g, 0.12, 0.05, 0.12, 0.12, 0.22, 0.24, 0xfbcfe8, { castShadow: false });
      addBox(g, 0.12, 0.05, 0.12, -0.34, 0.12, -0.28, 0xfce7f3, { castShadow: false });
      return 0.36;
    }
    case 'b2': {
      // Lush Bamboo Grove (5 jointed stalks + layered emerald leaves + mossy base)
      addBox(g, 1.04, 0.1, 1.04, 0, 0.05, 0, 0x52b788);
      addBox(g, 0.74, 0.08, 0.72, 0, 0.12, 0, 0x40916c);
      const stalks: Array<[number, number, number, number]> = [
        [-0.26, -0.16, 0.94, 0x4caf50],
        [0.24, -0.14, 0.82, 0x66bb6a],
        [0.02, -0.26, 1.06, 0x388e3c],
        [-0.14, 0.2, 0.68, 0x66bb6a],
        [0.22, 0.2, 0.74, 0x4caf50]
      ];
      for (const [bx, bz, bh, col] of stalks) {
        addBox(g, 0.12, bh, 0.12, bx, 0.12 + bh / 2, bz, col);
        addBox(g, 0.16, 0.045, 0.16, bx, 0.12 + bh * 0.36, bz, 0xa5d6a7, { castShadow: false });
        addBox(g, 0.16, 0.045, 0.16, bx, 0.12 + bh * 0.7, bz, 0xa5d6a7, { castShadow: false });
        addBox(g, 0.36, 0.12, 0.32, bx, 0.12 + bh + 0.04, bz, 0x2d6a4f);
        addBox(g, 0.24, 0.09, 0.22, bx + 0.08, 0.12 + bh + 0.13, bz - 0.04, 0x40916c);
      }
      return 1.32;
    }
    case 'b3': {
      // Sculpted Blooming Sakura Tree + tiny stone lantern & petal carpet
      addBox(g, 1.08, 0.1, 1.08, 0, 0.05, 0, 0x6f8d5b);
      addBox(g, 0.62, 0.06, 0.56, 0, 0.12, 0.04, 0x52b788, { castShadow: false });
      addVoxelTree(g, -0.06, -0.04, 0.66, [0xf472b6, 0xf9a8d4, 0xfce7f3], 0x5c3d2e, 1.12);
      addStoneLantern(g, 0.38, 0.34, 0.56);
      // Fallen blossom drifts
      for (const [px, pz] of [
        [-0.36, 0.32],
        [0.14, 0.4],
        [-0.34, -0.34],
        [0.36, -0.28]
      ]) {
        addBox(g, 0.16, 0.04, 0.16, px, 0.12, pz, 0xfbcfe8, { castShadow: false });
      }
      return 1.48;
    }
    case 'b4': {
      // Traditional Matcha Tea Stall with tiled pitched roof, indigo noren, red bench & giant parasol!
      addBox(g, 1.2, 0.1, 1.16, 0, 0.05, 0, 0xb8ad9a);
      addBox(g, 0.94, 0.58, 0.66, 0, 0.39, -0.14, 0x8d5b4c);
      addBox(g, 0.84, 0.44, 0.06, 0, 0.34, 0.21, 0xfff3c4, {
        emissive: 0xffd166,
        emissiveIntensity: 0.48,
        castShadow: false
      });
      // Wood counter & matcha tea cups
      addBox(g, 0.96, 0.09, 0.22, 0, 0.38, 0.26, 0x5c3d2e);
      addBox(g, 0.1, 0.08, 0.1, -0.18, 0.46, 0.26, 0x4caf50);
      addBox(g, 0.1, 0.08, 0.1, 0.06, 0.46, 0.26, 0xf8fafc);
      // Indigo noren curtains
      [-0.26, 0, 0.26].forEach((nx) => {
        addBox(g, 0.2, 0.24, 0.06, nx, 0.54, 0.25, 0x1e3a5f, { castShadow: false });
      });
      // Pitched kawara roof
      const top = addSteppedGableRoof(g, 1.04, 0.88, 0.68, 0x333842, 0x525b6e, 3, 0.11);
      // Iconic red Kyoto umbrella bench out front (visible from above!)
      addBox(g, 0.46, 0.14, 0.2, -0.22, 0.17, 0.4, 0xb91c1c);
      addBox(g, 0.06, 0.56, 0.06, -0.22, 0.48, 0.38, 0x5c3d2e);
      addBox(g, 0.52, 0.09, 0.52, -0.22, 0.78, 0.38, 0xdc2626);
      addBox(g, 0.28, 0.07, 0.28, -0.22, 0.86, 0.38, 0xef4444);
      // Glowing red chochin lantern
      addBox(g, 0.16, 0.24, 0.16, 0.4, 0.5, 0.3, 0xd62828, {
        emissive: 0xff9f1c,
        emissiveIntensity: 0.8
      });
      return Math.max(top, 0.96);
    }
    case 'b5': {
      // Kyoto Machiya Townhouse (distinct slate-blue kawara roof + cedar lattice + inner courtyard glow!)
      addBox(g, 1.28, 0.1, 1.24, 0, 0.05, 0, 0x9c907f);
      addBox(g, 1.1, 0.92, 0.96, 0, 0.56, -0.02, 0xd8c3a5);
      // Dark cedar wood vertical slat lattice on ground floor
      addBox(g, 1.0, 0.44, 0.06, 0, 0.36, 0.49, 0x5c3d2e, { castShadow: false });
      for (const sx of [-0.28, 0, 0.28]) {
        addBox(g, 0.2, 0.34, 0.06, sx, 0.36, 0.53, 0xfff3c4, {
          emissive: 0xffd166,
          emissiveIntensity: 0.55,
          castShadow: false
        });
      }
      addRecessedWindows(g, 1.1, 0.96, 1, 2, 0.82, 0.38, 0xfff3c4, 0x4a2f26, 0x6b4c3b, 0xffd166, 0.45);
      // Mid overhang awning & contrasting blue-slate stepped gable roof!
      addStripedAwning(g, 1.04, 0.62, 0.46, 0.22, 5, 0x2a5c6a, 0xf8fafc);
      const top = addSteppedGableRoof(g, 1.2, 1.12, 1.04, 0x334155, 0x64748b, 3, 0.13);
      // White end gable trims
      addBox(g, 0.08, 0.14, 0.14, -0.62, top, 0, 0xe2e8f0, { castShadow: false });
      addBox(g, 0.08, 0.14, 0.14, 0.62, top, 0, 0xe2e8f0, { castShadow: false });
      addBox(g, 0.16, 0.22, 0.16, 0.42, 0.68, 0.56, 0xd62828, {
        emissive: 0xff9f1c,
        emissiveIntensity: 0.78
      });
      return top + 0.12;
    }
    case 'b6': {
      // Ryokan Hot-Spring Inn (steaming turquoise onsen bath + crimson maple + 2-story cedar eaves!)
      addBox(g, 1.38, 0.12, 1.34, 0, 0.06, 0, 0x8f8577);
      // Steaming outdoor onsen rock tub on front-left corner (unmistakable from 58 deg!)
      addBox(g, 0.54, 0.22, 0.44, -0.36, 0.2, 0.42, 0x57534e);
      addBox(g, 0.4, 0.08, 0.3, -0.36, 0.32, 0.42, 0x38bdf8, {
        emissive: 0x38bdf8,
        emissiveIntensity: 0.45,
        castShadow: false
      });
      // Main 2-story inn shifted slightly back so bath reads clearly
      addBox(g, 1.18, 0.74, 0.92, 0, 0.49, -0.14, 0xc7b198);
      addBox(g, 1.3, 0.12, 1.08, 0, 0.9, -0.14, 0x7c2d12);
      addBox(g, 0.96, 0.64, 0.78, 0, 1.28, -0.14, 0xd8c3a5);
      addRecessedWindows(g, 0.96, 0.78, 1, 2, 1.28, 0.38, 0xfff3c4, 0x5c3d2e, 0x78350f, 0xffd166, 0.6);
      const top = addSteppedGableRoof(g, 1.16, 0.98, 1.62, 0x7c2d12, 0xf59e0b, 3, 0.12);
      // Vibrant autumn red maple tree on front-right
      addVoxelTree(g, 0.44, 0.42, 0.38, [0xd62828, 0xe76f51, 0xf77f00], 0x4e342e, 0.48);
      // Twin lanterns
      addBox(g, 0.16, 0.24, 0.16, 0.48, 0.64, 0.36, 0xd62828, {
        emissive: 0xff9f1c,
        emissiveIntensity: 0.8
      });
      return top + 0.08;
    }
    case 'b7': {
      // Iconic 5-Story Vermilion Pagoda with upturned corner finials & tall golden sorin spire!
      addBox(g, 1.38, 0.14, 1.38, 0, 0.07, 0, 0x78716c);
      addBox(g, 1.18, 0.08, 1.18, 0, 0.18, 0, 0xa8a29e);
      const tiers = [
        [0.92, 0.36, 1.26],
        [0.78, 0.32, 1.1],
        [0.64, 0.29, 0.92],
        [0.5, 0.26, 0.76],
        [0.36, 0.24, 0.6]
      ];
      let y = 0.22;
      for (const [bodyW, bodyH, roofW] of tiers) {
        addBox(g, bodyW, bodyH, bodyW, 0, y + bodyH / 2, 0, 0xc93b2b);
        addBox(g, bodyW * 0.6, bodyH * 0.46, bodyW + 0.07, 0, y + bodyH / 2, 0, 0xfef3c7, {
          castShadow: false,
          emissive: 0xffd166,
          emissiveIntensity: 0.38
        });
        addBox(g, bodyW + 0.07, bodyH * 0.46, bodyW * 0.6, 0, y + bodyH / 2, 0, 0xfef3c7, {
          castShadow: false,
          emissive: 0xffd166,
          emissiveIntensity: 0.38
        });
        y += bodyH;
        addBox(g, roofW, 0.09, roofW, 0, y + 0.045, 0, 0x2f333d);
        // Tiny upturned roof corner tips!
        const cOff = roofW / 2 - 0.04;
        for (const sx of [-1, 1]) {
          for (const sz of [-1, 1]) {
            addBox(g, 0.12, 0.09, 0.12, sx * cOff, y + 0.11, sz * cOff, 0x475569, { castShadow: false });
          }
        }
        y += 0.09;
      }
      addBox(g, 0.09, 0.56, 0.09, 0, y + 0.28, 0, 0xfacc15, {
        emissive: 0xf59e0b,
        emissiveIntensity: 0.85
      });
      addBox(g, 0.22, 0.06, 0.22, 0, y + 0.2, 0, 0xfef08a, { emissive: 0xfbbf24, emissiveIntensity: 0.9 });
      addBox(g, 0.18, 0.06, 0.18, 0, y + 0.36, 0, 0xfef08a, { emissive: 0xfbbf24, emissiveIntensity: 0.9 });
      return y + 0.6;
    }
    case 'b8': {
      // Floating Golden Pavilion (Kinkaku-ji shimmering over mirror koi pond!)
      addBox(g, 1.38, 0.12, 1.38, 0, 0.06, 0, 0x38a3a5, { castShadow: false });
      addBox(g, 0.2, 0.04, 0.1, -0.34, 0.14, 0.32, 0xf97316, { castShadow: false }); // koi!
      addBox(g, 0.18, 0.04, 0.09, 0.36, 0.14, -0.26, 0xfef08a, { castShadow: false });
      const fp = new THREE.Group();
      fp.position.y = 0.32;
      addBox(fp, 1.18, 0.18, 1.18, 0, 0.09, 0, 0x52b788);
      addBox(fp, 0.94, 0.46, 0.84, 0, 0.41, 0, 0xfef3c7);
      addBox(fp, 1.16, 0.11, 1.06, 0, 0.7, 0, 0x333842);
      addBox(fp, 0.8, 0.5, 0.72, 0, 1.0, 0, 0xfacc15, {
        emissive: 0xd97706,
        emissiveIntensity: 0.42
      });
      addBox(fp, 1.06, 0.11, 0.96, 0, 1.32, 0, 0x2a2e38);
      addBox(fp, 0.6, 0.42, 0.54, 0, 1.58, 0, 0xfbbf24, {
        emissive: 0xf59e0b,
        emissiveIntensity: 0.55
      });
      addBox(fp, 0.84, 0.13, 0.78, 0, 1.85, 0, 0x2f333d);
      addBox(fp, 0.48, 0.12, 0.42, 0, 1.98, 0, 0x3b404d);
      // Golden rooftop phoenix finial
      addBox(fp, 0.14, 0.36, 0.14, 0, 2.22, 0, 0xfef08a, { emissive: 0xfbbf24, emissiveIntensity: 1.05 });
      addBox(fp, 0.34, 0.09, 0.1, 0, 2.34, 0, 0xfef08a, { emissive: 0xfbbf24, emissiveIntensity: 1.05 });
      g.add(fp);
      g.userData.floatPivot = fp;
      return 2.75;
    }
    case 'b9': {
      // Imperial Sky Palace (Triple Golden Floating Fortress on Pink Sakura Cloud!)
      const fp = new THREE.Group();
      fp.position.y = 0.46;
      addBox(fp, 1.44, 0.18, 1.44, 0, 0.09, 0, 0xfce7f3, {
        emissive: 0xf9a8d4,
        emissiveIntensity: 0.3
      });
      addBox(fp, 1.18, 0.14, 1.18, 0, 0.24, 0, 0xf9a8d4, {
        emissive: 0xf472b6,
        emissiveIntensity: 0.25
      });
      addBox(fp, 0.8, 0.9, 0.8, 0, 0.76, 0, 0xfef3c7);
      addBox(fp, 1.04, 0.13, 1.04, 0, 1.28, 0, 0xb91c1c);
      addBox(fp, 0.64, 0.62, 0.64, 0, 1.66, 0, 0xfacc15, {
        emissive: 0xf59e0b,
        emissiveIntensity: 0.48
      });
      addBox(fp, 0.88, 0.13, 0.88, 0, 2.04, 0, 0x2a2e38);
      addBox(fp, 0.42, 0.36, 0.42, 0, 2.28, 0, 0xfbbf24, {
        emissive: 0xf59e0b,
        emissiveIntensity: 0.65
      });
      addBox(fp, 0.12, 0.56, 0.12, 0, 2.74, 0, 0xfef08a, {
        emissive: 0xfbbf24,
        emissiveIntensity: 1.1
      });
      for (const sx of [-0.48, 0.48]) {
        addBox(fp, 0.34, 0.68, 0.34, sx, 0.64, 0.3, 0xfef3c7);
        addBox(fp, 0.48, 0.12, 0.48, sx, 1.04, 0.3, 0x2f333d);
        addBox(fp, 0.22, 0.28, 0.22, sx, 1.24, 0.3, 0xfacc15, {
          emissive: 0xf59e0b,
          emissiveIntensity: 0.55
        });
      }
      g.add(fp);
      g.userData.floatPivot = fp;
      return 3.45;
    }
    case 'bear': {
      // Wandering Tanuki — oversized woven straw hat (kasa) + leaf + tilted-up eye-mask face + sake gourd + wagging tail!
      addHazardRing(g, 0xe76f51, false);
      const body = new THREE.Group();
      addBox(body, 0.2, 0.18, 0.22, -0.18, 0.09, 0.02, 0x4a2f26);
      addBox(body, 0.2, 0.18, 0.22, 0.18, 0.09, 0.02, 0x4a2f26);
      // Plump tanuki torso & cream belly
      addBox(body, 0.68, 0.5, 0.56, 0, 0.42, 0, 0x8d5524);
      addBox(body, 0.46, 0.34, 0.12, 0, 0.4, 0.28, 0xf6e6b4);
      // Red sake gourd tucked at right hip
      addBox(body, 0.18, 0.24, 0.18, 0.4, 0.42, 0.14, 0xdc2626);
      addBox(body, 0.1, 0.1, 0.1, 0.4, 0.58, 0.14, 0xfacc15);
      // Tilted-up expressive head (reads clearly from 58°!)
      const head = new THREE.Group();
      head.position.set(0, 0.84, 0.08);
      head.rotation.x = -0.32;
      addBox(head, 0.58, 0.42, 0.48, 0, 0, 0, 0x9c6644);
      addBox(head, 0.52, 0.18, 0.08, 0, 0.02, 0.25, 0x3e2723); // iconic raccoon mask
      addBox(head, 0.1, 0.1, 0.06, -0.14, 0.03, 0.3, 0xffffff);
      addBox(head, 0.1, 0.1, 0.06, 0.14, 0.03, 0.3, 0xffffff);
      addBox(head, 0.05, 0.05, 0.06, -0.14, 0.03, 0.33, 0x111827);
      addBox(head, 0.05, 0.05, 0.06, 0.14, 0.03, 0.33, 0x111827);
      addBox(head, 0.14, 0.08, 0.12, 0, -0.09, 0.28, 0x1e293b);
      // Iconic wide woven straw hat (kasa) + bright green transformation leaf!
      addBox(head, 0.92, 0.1, 0.92, 0, 0.22, -0.04, 0xe9c46a);
      addBox(head, 0.64, 0.1, 0.64, 0, 0.32, -0.04, 0xd4a373);
      addBox(head, 0.3, 0.08, 0.24, 0.02, 0.4, 0.04, 0x40916c);
      addBox(head, 0.14, 0.07, 0.14, 0.14, 0.43, 0.08, 0x52b788);
      body.add(head);
      // Striped fluffy wagging tail
      const tail = new THREE.Group();
      tail.position.set(0, 0.34, -0.28);
      addBox(tail, 0.28, 0.26, 0.24, 0, 0.04, -0.14, 0x8d5524);
      addBox(tail, 0.28, 0.26, 0.14, 0, 0.04, -0.32, 0x3e2723);
      addBox(tail, 0.22, 0.2, 0.14, 0, 0.06, -0.44, 0x9c6644);
      body.add(tail);
      g.add(body);
      g.userData.animPivot = body;
      g.userData.tailPivot = tail;
      return 1.38;
    }
    case 'ninja': {
      // Kitsune Trickster — wide fanned 3 tails + tilted-up white/crimson mask + orbiting blue fox-fire!
      addHazardRing(g, 0x38bdf8, true);
      const body = new THREE.Group();
      addBox(body, 0.16, 0.22, 0.18, -0.16, 0.11, 0, 0x1e293b);
      addBox(body, 0.16, 0.22, 0.18, 0.16, 0.11, 0, 0x1e293b);
      addBox(body, 0.5, 0.46, 0.42, 0, 0.42, 0, 0xf8fafc);
      addBox(body, 0.58, 0.14, 0.5, 0, 0.68, 0, 0xdc2626); // bold crimson scarf
      addBox(body, 0.16, 0.1, 0.36, 0.2, 0.64, -0.32, 0xdc2626);
      const head = new THREE.Group();
      head.position.set(0, 0.92, 0.08);
      head.rotation.x = -0.32;
      addBox(head, 0.52, 0.4, 0.44, 0, 0, 0, 0xf8fafc);
      addBox(head, 0.18, 0.14, 0.18, 0, -0.06, 0.26, 0xf8fafc); // sharp fox snout
      addBox(head, 0.08, 0.08, 0.06, 0, -0.04, 0.36, 0x1e293b);
      // Tall pointed white/crimson ears
      for (const sx of [-0.19, 0.19]) {
        addBox(head, 0.14, 0.28, 0.12, sx, 0.3, 0, 0xf8fafc);
        addBox(head, 0.08, 0.18, 0.06, sx, 0.3, 0.07, 0xdc2626);
      }
      addBox(head, 0.12, 0.07, 0.06, -0.14, 0.06, 0.24, 0xf97316, { emissive: 0xf97316, emissiveIntensity: 1.0 });
      addBox(head, 0.12, 0.07, 0.06, 0.14, 0.06, 0.24, 0xf97316, { emissive: 0xf97316, emissiveIntensity: 1.0 });
      body.add(head);
      // 3 wide fanned white-and-crimson tails (super readable from above!)
      const tail = new THREE.Group();
      tail.position.set(0, 0.44, -0.24);
      for (const [tx, rotZ] of [
        [-0.26, 0.4],
        [0, 0],
        [0.26, -0.4]
      ] as Array<[number, number]>) {
        const t = new THREE.Group();
        t.position.set(tx, 0, -0.12);
        t.rotation.set(-0.35, 0, rotZ);
        addBox(t, 0.18, 0.5, 0.18, 0, 0.22, 0, 0xf8fafc);
        addBox(t, 0.2, 0.18, 0.2, 0, 0.5, 0, 0xdc2626);
        tail.add(t);
      }
      body.add(tail);
      g.add(body);
      g.userData.animPivot = body;
      g.userData.tailPivot = tail;

      // Orbiting glowing cyan fox-fire spirit orb!
      const orbit = new THREE.Group();
      orbit.position.y = 0.92;
      addBox(orbit, 0.2, 0.2, 0.2, 0.56, 0, 0, 0x38bdf8, {
        emissive: 0x38bdf8,
        emissiveIntensity: 1.3,
        castShadow: false
      });
      g.add(orbit);
      g.userData.orbitProp = orbit;
      return 1.45;
    }
    case 'tombstone': {
      // Detailed Mossy Jizo Statue with stone halo & red bib
      addBox(g, 0.72, 0.16, 0.68, 0, 0.08, 0, 0x57534e);
      addBox(g, 0.58, 0.08, 0.54, 0, 0.2, 0, 0x78716c);
      addBox(g, 0.44, 0.46, 0.36, 0, 0.46, 0, 0x9ca3af);
      addBox(g, 0.34, 0.22, 0.08, 0, 0.54, 0.21, 0xdc2626);
      addBox(g, 0.38, 0.34, 0.34, 0, 0.84, 0, 0xa8a29e);
      addBox(g, 0.52, 0.52, 0.08, 0, 0.78, -0.18, 0x6b7280); // stone halo backing
      addBox(g, 0.24, 0.08, 0.2, -0.22, 0.26, 0.16, 0x52b788, { castShadow: false });
      return 1.1;
    }
    case 'shrine1': {
      // Iconic Vermilion Torii Gate + paired mini stone lanterns
      addBox(g, 1.18, 0.1, 0.96, 0, 0.05, 0, 0x9ca3af);
      addBox(g, 0.16, 1.04, 0.16, -0.36, 0.6, 0, 0xdc2626);
      addBox(g, 0.16, 1.04, 0.16, 0.36, 0.6, 0, 0xdc2626);
      addBox(g, 0.22, 0.18, 0.22, -0.36, 0.18, 0, 0x1e293b);
      addBox(g, 0.22, 0.18, 0.22, 0.36, 0.18, 0, 0x1e293b);
      addBox(g, 1.0, 0.11, 0.16, 0, 0.9, 0, 0xdc2626);
      addBox(g, 1.16, 0.09, 0.2, 0, 1.12, 0, 0xdc2626);
      addBox(g, 1.32, 0.12, 0.28, 0, 1.22, 0, 0x1e293b);
      addBox(g, 0.2, 0.22, 0.08, 0, 1.01, 0.14, 0xfacc15);
      addStoneLantern(g, -0.44, 0.34, 0.48);
      addStoneLantern(g, 0.44, 0.34, 0.48);
      return 1.35;
    }
    case 'shrine2': {
      // Grand Inari Temple with twin white fox guardians & stepped vermilion-gold roof!
      addBox(g, 1.3, 0.14, 1.28, 0, 0.07, 0, 0x78716c);
      addBox(g, 1.02, 0.82, 0.84, 0, 0.54, -0.06, 0xdc2626);
      addBox(g, 0.46, 0.52, 0.08, 0, 0.42, 0.39, 0xfff3c4, {
        emissive: 0xffd166,
        emissiveIntensity: 0.6
      });
      const top = addSteppedGableRoof(g, 1.18, 1.04, 0.96, 0x2f333d, 0xfacc15, 3, 0.14);
      // Tiny guardian fox statues flanking entrance
      for (const sx of [-0.42, 0.42]) {
        addBox(g, 0.18, 0.26, 0.18, sx, 0.26, 0.48, 0xf8fafc);
        addBox(g, 0.12, 0.08, 0.14, sx, 0.42, 0.48, 0xdc2626);
      }
      return top + 0.1;
    }
    default:
      return buildSharedTile(g, kind, 'kyoto');
  }
}
