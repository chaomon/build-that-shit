import * as THREE from 'three';
import type { TileKind } from '../types';
import {
  addBox,
  addHazardRing,
  addRecessedWindows,
  addStripedAwning
} from './primitives';
import { buildSharedTile } from './shared';

export function buildNycTile(g: THREE.Group, kind: TileKind | 'crystal' | 'bot'): number {
  switch (kind) {
    case 'b1': {
      // Sculpted Red NYC Fire Hydrant + Iron Street Grate + yellow curb strip!
      addBox(g, 1.02, 0.07, 0.98, 0, 0.035, 0, 0x6b7280);
      addBox(g, 0.84, 0.04, 0.24, 0, 0.08, 0.34, 0xeab308, { castShadow: false }); // yellow curb paint
      addBox(g, 0.52, 0.04, 0.34, -0.18, 0.08, -0.18, 0x1f2937, { castShadow: false }); // iron grate
      // Hydrant
      addBox(g, 0.32, 0.1, 0.32, 0.18, 0.12, -0.04, 0x991b1b);
      addBox(g, 0.26, 0.44, 0.26, 0.18, 0.38, -0.04, 0xdc2626);
      addBox(g, 0.42, 0.12, 0.14, 0.18, 0.42, -0.04, 0xb91c1c); // side nozzles
      addBox(g, 0.18, 0.12, 0.18, 0.18, 0.65, -0.04, 0xef4444);
      addBox(g, 0.09, 0.08, 0.09, 0.18, 0.75, -0.04, 0xf8fafc); // nut cap
      return 0.8;
    }
    case 'b2': {
      // Gleaming NYC Hot Dog Cart with oversized Royal-Blue & Sunny-Yellow Striped Umbrella!
      addBox(g, 1.12, 0.07, 0.96, 0, 0.035, 0, 0x6b7280);
      addBox(g, 0.1, 0.22, 0.22, -0.34, 0.16, 0.24, 0x18181b);
      addBox(g, 0.1, 0.22, 0.22, 0.34, 0.16, 0.24, 0x18181b);
      addBox(g, 0.96, 0.42, 0.52, 0, 0.32, 0, 0xd1d5db); // stainless steel cart
      addBox(g, 0.78, 0.14, 0.06, 0, 0.34, 0.29, 0xdc2626, { castShadow: false }); // red hot dog banner
      addBox(g, 0.08, 0.72, 0.08, 0, 0.84, 0, 0x4b5563);
      // Giant striped umbrella (unmistakable from 58°!)
      for (const [ox, col] of [
        [-0.4, 0x2563eb],
        [-0.2, 0xfacc15],
        [0, 0x2563eb],
        [0.2, 0xfacc15],
        [0.4, 0x2563eb]
      ] as Array<[number, number]>) {
        addBox(g, 0.2, 0.14, 0.98, ox, 1.22, 0, col);
      }
      addBox(g, 0.54, 0.1, 0.56, 0, 1.34, 0, 0xfacc15);
      return 1.44;
    }
    case 'b3': {
      // Iconic Green Wrought-Iron NYC Subway Entrance with dark stairwell, route dots & green globe lamps!
      addBox(g, 1.24, 0.09, 1.06, 0, 0.045, 0, 0x8f8d88);
      addBox(g, 1.1, 0.44, 0.84, 0, 0.3, -0.02, 0x14532d);
      addBox(g, 0.88, 0.1, 0.62, 0, 0.55, -0.02, 0x0f172a, { castShadow: false }); // dark stairwell opening
      // Stepped stairs descending
      addBox(g, 0.72, 0.06, 0.14, 0, 0.56, 0.18, 0x4b5563, { castShadow: false });
      addBox(g, 0.72, 0.06, 0.14, 0, 0.52, 0.02, 0x374151, { castShadow: false });
      // Twin green globe lampposts
      for (const px of [-0.42, 0.42]) {
        addBox(g, 0.09, 0.92, 0.09, px, 0.68, 0.36, 0x14532d);
        addBox(g, 0.24, 0.24, 0.24, px, 1.24, 0.36, 0x4ade80, {
          emissive: 0x22c55e,
          emissiveIntensity: 1.05
        });
      }
      // Header bar with iconic colored subway route bullets (A/C/E blue, 1/2/3 red, 4/5/6 green!)
      addBox(g, 0.94, 0.18, 0.12, 0, 0.96, 0.36, 0x111827);
      addBox(g, 0.12, 0.12, 0.06, -0.22, 0.96, 0.44, 0x2563eb, { castShadow: false });
      addBox(g, 0.12, 0.12, 0.06, 0, 0.96, 0.44, 0xdc2626, { castShadow: false });
      addBox(g, 0.12, 0.12, 0.06, 0.22, 0.96, 0.44, 0x16a34a, { castShadow: false });
      return 1.38;
    }
    case 'b4': {
      // Corner Bodega with striped green-white deli awning, skylight & warm glowing corner windows!
      addBox(g, 1.26, 0.1, 1.18, 0, 0.05, 0, 0x8f8d88);
      addBox(g, 1.1, 0.88, 0.94, 0, 0.54, -0.02, 0xb08b6a);
      addBox(g, 0.94, 0.42, 0.06, 0, 0.34, 0.48, 0xfff3d1, {
        emissive: 0xffe4a3,
        emissiveIntensity: 0.42,
        castShadow: false
      });
      addStripedAwning(g, 1.14, 0.64, 0.46, 0.28, 6, 0x1d4e89, 0xf8fafc);
      // Distinct dark gravel roof + raised glowing skylight + parapet wall
      addBox(g, 1.16, 0.12, 1.0, 0, 1.04, -0.02, 0x4a4c54);
      addBox(g, 0.46, 0.08, 0.34, 0, 1.13, -0.02, 0x93c5fd, {
        emissive: 0x60a5fa,
        emissiveIntensity: 0.35,
        castShadow: false
      });
      // Red newspaper box on sidewalk
      addBox(g, 0.2, 0.28, 0.18, 0.48, 0.24, 0.44, 0xdc2626);
      return 1.2;
    }
    case 'b5': {
      // Classic NYC Terracotta Brick Brownstone with sandstone stoop & black wrought-iron fire escape!
      addBox(g, 1.3, 0.12, 1.26, 0, 0.06, 0, 0x8f8d88);
      addBox(g, 1.12, 1.44, 0.98, 0, 0.84, -0.06, 0x9e4c3b);
      // Heavy cornice crown + roof membrane
      addBox(g, 1.24, 0.16, 1.1, 0, 1.64, -0.06, 0x592d25);
      addBox(g, 1.06, 0.06, 0.92, 0, 1.74, -0.06, 0x475569, { castShadow: false });
      addRecessedWindows(g, 1.12, 0.98, 2, 2, 0.68, 0.5, 0xfff3d1, 0x3f211b, 0xd6d3d1, 0xffe4a3, 0.32);
      // Iconic Sandstone Front Stoop
      addBox(g, 0.42, 0.16, 0.26, 0.24, 0.2, 0.54, 0xd6d3d1);
      addBox(g, 0.42, 0.08, 0.18, 0.24, 0.32, 0.48, 0xa8a29e);
      // Black Iron Fire Escape balconies & angled ladder!
      for (const fy of [0.84, 1.3]) {
        addBox(g, 0.72, 0.07, 0.22, -0.14, fy, 0.52, 0x18181b);
        addBox(g, 0.72, 0.16, 0.05, -0.14, fy + 0.1, 0.61, 0x27272a);
      }
      const ladder = addBox(g, 0.09, 0.56, 0.08, -0.18, 1.08, 0.56, 0x18181b);
      ladder.rotation.z = 0.42;
      return 1.82;
    }
    case 'b6': {
      // Water Tower Loft (tall slate-grey warehouse + wooden conical NYC water tower on braced stilts!)
      addBox(g, 1.34, 0.12, 1.3, 0, 0.06, 0, 0x78716c);
      addBox(g, 1.14, 1.54, 1.04, 0, 0.88, 0, 0x6d7580);
      addBox(g, 1.24, 0.14, 1.14, 0, 1.72, 0, 0x434852);
      addRecessedWindows(g, 1.14, 1.04, 2, 3, 0.64, 0.52, 0xfff3d1, 0x334155, 0x94a3b8, 0xffe4a3, 0.32);
      // Iconic wooden NYC rooftop water tower on steel stilts!
      for (const [sx, sz] of [
        [-0.24, -0.2],
        [0.2, -0.2],
        [-0.24, 0.2],
        [0.2, 0.2]
      ]) {
        addBox(g, 0.07, 0.38, 0.07, sx, 1.98, sz, 0x374151);
      }
      addBox(g, 0.56, 0.52, 0.56, -0.02, 2.4, 0, 0x8b6b4a);
      addBox(g, 0.6, 0.06, 0.6, -0.02, 2.3, 0, 0x374151, { castShadow: false }); // iron band
      addBox(g, 0.6, 0.06, 0.6, -0.02, 2.52, 0, 0x374151, { castShadow: false });
      addBox(g, 0.62, 0.12, 0.62, -0.02, 2.72, 0, 0x4b5563);
      addBox(g, 0.36, 0.12, 0.36, -0.02, 2.84, 0, 0x4b5563);
      addBox(g, 0.12, 0.14, 0.12, -0.02, 2.97, 0, 0x9ca3af);
      return 3.06;
    }
    case 'b7': {
      // Art Deco Skyscraper (stepped cream limestone + golden sunburst arches + needle spire!)
      addBox(g, 1.38, 0.14, 1.34, 0, 0.07, 0, 0x4b5563);
      addBox(g, 1.18, 1.3, 1.14, 0, 0.78, 0, 0xd6d3d1);
      addBox(g, 0.94, 0.88, 0.92, 0, 1.84, 0, 0xe7e5e4);
      addRecessedWindows(g, 1.18, 1.14, 2, 3, 0.56, 0.44, 0x334155, 0x78716c, 0xa8a29e);
      addRecessedWindows(g, 0.94, 0.92, 2, 2, 1.62, 0.38, 0x334155, 0x78716c, 0xa8a29e);
      // Golden Chrysler-inspired stepped sunburst crown
      addBox(g, 0.7, 0.24, 0.7, 0, 2.4, 0, 0xd97706, { emissive: 0xf59e0b, emissiveIntensity: 0.42 });
      addBox(g, 0.48, 0.22, 0.48, 0, 2.63, 0, 0xfacc15, { emissive: 0xf59e0b, emissiveIntensity: 0.55 });
      addBox(g, 0.1, 0.62, 0.1, 0, 3.05, 0, 0xfef08a, { emissive: 0xfbbf24, emissiveIntensity: 0.85 });
      return 3.4;
    }
    case 'b8': {
      // Floating Cloudline Spire (Art Deco Golden Tower!)
      const fp = new THREE.Group();
      fp.position.y = 0.34;
      addBox(fp, 1.08, 0.86, 1.08, 0, 0.43, 0, 0x7c8594);
      addBox(fp, 1.14, 0.08, 1.14, 0, 0.86, 0, 0xfacc15, { emissive: 0xf59e0b, emissiveIntensity: 0.4, castShadow: false });
      addBox(fp, 0.84, 0.78, 0.84, 0, 1.28, 0, 0xd97706, { emissive: 0xb45309, emissiveIntensity: 0.35 });
      addBox(fp, 0.58, 0.54, 0.58, 0, 1.94, 0, 0xfacc15, { emissive: 0xf59e0b, emissiveIntensity: 0.52 });
      addBox(fp, 0.12, 0.72, 0.12, 0, 2.56, 0, 0xfef08a, { emissive: 0xfbbf24, emissiveIntensity: 1.0 });
      g.add(fp);
      g.userData.floatPivot = fp;
      return 3.2;
    }
    case 'b9': {
      // Grand Metropolis Crown (monumental floating Empire/Chrysler citadel!)
      const fp = new THREE.Group();
      fp.position.y = 0.46;
      addBox(fp, 1.4, 0.16, 1.36, 0, 0.08, 0, 0xf59e0b, { emissive: 0xd97706, emissiveIntensity: 0.5 });
      addBox(fp, 0.96, 1.1, 0.94, 0, 0.71, 0, 0x6d7580);
      addBox(fp, 0.76, 0.78, 0.74, 0, 1.65, 0, 0xfacc15, { emissive: 0xf59e0b, emissiveIntensity: 0.48 });
      addBox(fp, 0.46, 0.46, 0.46, 0, 2.27, 0, 0xfef08a, { emissive: 0xfbbf24, emissiveIntensity: 0.8 });
      addBox(fp, 0.14, 0.72, 0.14, 0, 2.86, 0, 0xffffff, { emissive: 0xfef08a, emissiveIntensity: 1.1 });
      for (const sx of [-0.48, 0.48]) {
        addBox(fp, 0.34, 0.82, 0.34, sx, 0.57, 0.28, 0x9e4c3b);
        addBox(fp, 0.24, 0.3, 0.24, sx, 1.13, 0.28, 0xfacc15, { emissive: 0xf59e0b, emissiveIntensity: 0.45 });
      }
      g.add(fp);
      g.userData.floatPivot = fp;
      return 3.6;
    }
    case 'bear': {
      // Iconic NYC Pizza Rat — plump rat holding a HUGE cheesy pepperoni slice across its front (super clear from 58°!)
      addHazardRing(g, 0xeab308, false);
      const body = new THREE.Group();
      addBox(body, 0.18, 0.16, 0.24, -0.18, 0.08, 0.02, 0x57534e);
      addBox(body, 0.18, 0.16, 0.24, 0.18, 0.08, 0.02, 0x57534e);
      addBox(body, 0.6, 0.46, 0.64, 0, 0.38, -0.06, 0x78716c);
      // Tilted-up expressive rat head with big pink-lined ears & snout!
      const head = new THREE.Group();
      head.position.set(0, 0.8, 0.06);
      head.rotation.x = -0.32;
      addBox(head, 0.5, 0.38, 0.52, 0, 0, 0, 0x78716c);
      for (const sx of [-0.25, 0.25]) {
        addBox(head, 0.22, 0.22, 0.08, sx, 0.22, -0.06, 0x78716c);
        addBox(head, 0.14, 0.14, 0.06, sx, 0.22, 0.0, 0xfda4af);
      }
      addBox(head, 0.24, 0.16, 0.24, 0, -0.06, 0.3, 0xa8a29e);
      addBox(head, 0.12, 0.1, 0.08, 0, -0.02, 0.43, 0xf472b6);
      addBox(head, 0.09, 0.09, 0.06, -0.15, 0.08, 0.28, 0x0f172a);
      addBox(head, 0.09, 0.09, 0.06, 0.15, 0.08, 0.28, 0x0f172a);
      body.add(head);
      // HUGE triangular cheesy NYC pepperoni pizza slice held out front!
      addBox(body, 0.78, 0.1, 0.2, 0, 0.48, 0.38, 0xd97706); // golden crust!
      addBox(body, 0.62, 0.09, 0.24, 0, 0.48, 0.56, 0xfacc15); // gooey cheese mid
      addBox(body, 0.38, 0.09, 0.22, 0, 0.48, 0.74, 0xfacc15); // slice tip!
      addBox(body, 0.16, 0.06, 0.16, -0.14, 0.54, 0.54, 0xdc2626); // pepperoni!
      addBox(body, 0.15, 0.06, 0.15, 0.12, 0.54, 0.58, 0xdc2626);
      addBox(body, 0.13, 0.06, 0.13, 0, 0.54, 0.72, 0xdc2626);
      // Long pink wagging tail!
      const tail = new THREE.Group();
      tail.position.set(0, 0.16, -0.36);
      addBox(tail, 0.1, 0.09, 0.46, 0, 0, -0.22, 0xfda4af);
      body.add(tail);
      g.add(body);
      g.userData.animPivot = body;
      g.userData.tailPivot = tail;
      return 1.3;
    }
    case 'ninja': {
      // Midtown Pigeon — plump teardrop bird + iridescent emerald/purple neck band + fluttering wings!
      addHazardRing(g, 0x38bdf8, true);
      const body = new THREE.Group();
      addBox(body, 0.09, 0.18, 0.18, -0.14, 0.09, 0.04, 0xf97316);
      addBox(body, 0.09, 0.18, 0.18, 0.14, 0.09, 0.04, 0xf97316);
      addBox(body, 0.54, 0.44, 0.58, 0, 0.4, -0.04, 0x94a3b8);
      addBox(body, 0.42, 0.18, 0.24, 0, 0.44, -0.4, 0x475569); // dark tail fan
      // Fluttering dark-barred wings
      const wingL = new THREE.Group();
      wingL.position.set(-0.28, 0.5, -0.04);
      addBox(wingL, 0.16, 0.34, 0.48, -0.08, -0.06, 0, 0x475569);
      addBox(wingL, 0.06, 0.1, 0.38, -0.16, -0.04, 0, 0x1e293b, { castShadow: false });
      body.add(wingL);

      const wingR = new THREE.Group();
      wingR.position.set(0.28, 0.5, -0.04);
      addBox(wingR, 0.16, 0.34, 0.48, 0.08, -0.06, 0, 0x475569);
      addBox(wingR, 0.06, 0.1, 0.38, 0.16, -0.04, 0, 0x1e293b, { castShadow: false });
      body.add(wingR);

      // Iridescent emerald + violet neck collar!
      addBox(body, 0.42, 0.12, 0.4, 0, 0.66, 0.08, 0x0d9488);
      addBox(body, 0.4, 0.1, 0.38, 0, 0.76, 0.09, 0x7c3aed);
      const head = new THREE.Group();
      head.position.set(0, 0.94, 0.12);
      head.rotation.x = -0.26;
      addBox(head, 0.38, 0.32, 0.38, 0, 0, 0, 0x64748b);
      addBox(head, 0.14, 0.1, 0.24, 0, -0.04, 0.26, 0xf59e0b); // orange beak!
      addBox(head, 0.09, 0.09, 0.06, -0.15, 0.04, 0.18, 0xf97316);
      addBox(head, 0.09, 0.09, 0.06, 0.15, 0.04, 0.18, 0xf97316);
      body.add(head);
      g.add(body);
      g.userData.animPivot = body;
      g.userData.wingL = wingL;
      g.userData.wingR = wingR;
      return 1.24;
    }
    case 'tombstone': {
      // Metro Concrete Marker Bollard with yellow band
      addBox(g, 0.64, 0.16, 0.64, 0, 0.08, 0, 0x4b5563);
      addBox(g, 0.32, 0.56, 0.32, 0, 0.44, 0, 0x94a3b8);
      addBox(g, 0.38, 0.12, 0.38, 0, 0.64, 0, 0xfacc15);
      addBox(g, 0.26, 0.08, 0.26, 0, 0.76, 0, 0xf8fafc);
      return 0.88;
    }
    case 'shrine1': {
      // Central Park Stone Arch with lush green trees overhead
      addBox(g, 1.18, 0.12, 0.92, 0, 0.06, 0, 0x5c8d47);
      addBox(g, 0.26, 0.88, 0.26, -0.36, 0.54, 0, 0x78716c);
      addBox(g, 0.26, 0.88, 0.26, 0.36, 0.54, 0, 0x78716c);
      addBox(g, 1.1, 0.22, 0.34, 0, 1.04, 0, 0x57534e);
      addBox(g, 0.48, 0.26, 0.44, -0.26, 1.28, 0, 0x4e944f);
      addBox(g, 0.46, 0.24, 0.42, 0.28, 1.26, 0, 0x6ab04c);
      return 1.48;
    }
    case 'shrine2': {
      // Grand Central Beaux-Arts Terminal with iconic turquoise roof & golden clock!
      addBox(g, 1.32, 0.16, 1.24, 0, 0.08, 0, 0x9ca3af);
      addBox(g, 1.12, 0.82, 0.94, 0, 0.56, 0, 0xd6d3d1);
      addBox(g, 1.04, 0.16, 1.04, 0, 1.05, 0, 0x15803d); // signature turquoise-green roof
      addBox(g, 0.72, 0.14, 0.76, 0, 1.2, 0, 0x0f766e);
      addBox(g, 0.34, 0.34, 0.12, 0, 0.86, 0.51, 0xfacc15, { emissive: 0xf59e0b, emissiveIntensity: 0.72 });
      return 1.34;
    }
    default:
      return buildSharedTile(g, kind, 'nyc');
  }
}
