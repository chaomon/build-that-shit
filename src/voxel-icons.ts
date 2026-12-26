import type { CityBoardLayout, CityConfig, PieceKind, TileKind } from './types';

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function shadeHex(hex: string, factor: number): string {
  const clean = hex.replace('#', '');
  const full = clean.length === 3
    ? clean.split('').map((c) => c + c).join('')
    : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return hex;
  const num = parseInt(full, 16);
  const r = (num >> 16) & 0xff;
  const g = (num >> 8) & 0xff;
  const b = num & 0xff;
  const blend = (c: number): number =>
    factor >= 1
      ? clampByte(c + (255 - c) * Math.min(1, factor - 1))
      : clampByte(c * Math.max(0, factor));
  return `#${((1 << 24) | (blend(r) << 16) | (blend(g) << 8) | blend(b)).toString(16).slice(1)}`;
}

function svgWrap(size: number, body: string): string {
  return `<svg width="${size}" height="${size}" viewBox="0 0 40 40" fill="none" aria-hidden="true">${body}</svg>`;
}

export function renderPieceVoxelSvg(
  kind: PieceKind | TileKind | null,
  city: CityConfig,
  size = 40
): string {
  if (!kind) {
    return svgWrap(
      size,
      `<polygon points="20,9 33,16.5 20,24 7,16.5" stroke="currentColor" stroke-opacity="0.52" stroke-width="1.7" stroke-dasharray="3 2.5" fill="currentColor" fill-opacity="0.06"/>
       <path d="M20 13.5v6M17 16.5h6" stroke="currentColor" stroke-opacity="0.78" stroke-width="1.9" stroke-linecap="round"/>`
    );
  }

  const baseHex = city.tiles[kind]?.swatch ?? '#64748b';
  const top = shadeHex(baseHex, 1.32);
  const left = baseHex;
  const right = shadeHex(baseHex, 0.66);

  if (kind === 'b1') {
    return svgWrap(
      size,
      `<ellipse cx="20" cy="32.5" rx="11" ry="3.2" fill="rgba(0,0,0,0.18)"/>
       <polygon points="20,17 31,23 20,29 9,23" fill="${top}"/>
       <polygon points="9,23 20,29 20,34 9,28" fill="${left}"/>
       <polygon points="20,29 31,23 31,28 20,34" fill="${right}"/>
       <polygon points="20,13 25,16 20,19 15,16" fill="${shadeHex(top, 1.18)}"/>`
    );
  }

  if (kind === 'b2') {
    return svgWrap(
      size,
      `<ellipse cx="20" cy="34" rx="11" ry="3.2" fill="rgba(0,0,0,0.18)"/>
       <polygon points="20,18 32,24.5 20,31 8,24.5" fill="${shadeHex(baseHex, 1.2)}"/>
       <polygon points="8,24.5 20,31 20,35.5 8,29" fill="${shadeHex(baseHex, 0.9)}"/>
       <polygon points="20,31 32,24.5 32,29 20,35.5" fill="${right}"/>
       <polygon points="18,9 25,13 18,17 11,13" fill="${top}"/>
       <polygon points="11,13 18,17 18,28 11,24" fill="${left}"/>
       <polygon points="18,17 25,13 25,24 18,28" fill="${right}"/>
       <polygon points="25,15 30,18 25,21 20,18" fill="${shadeHex(top, 1.1)}"/>`
    );
  }

  if (kind === 'b3') {
    if (city.id === 'kyoto') {
      return svgWrap(
        size,
        `<ellipse cx="20" cy="34.5" rx="11" ry="3.2" fill="rgba(0,0,0,0.18)"/>
         <polygon points="20,23 32,29 20,35 8,29" fill="#86efac"/>
         <polygon points="8,29 20,35 20,38 8,32" fill="#4ade80"/>
         <polygon points="20,35 32,29 32,32 20,38" fill="#16a34a"/>
         <polygon points="18,19 22,19 22,30 18,30" fill="#785233"/>
         <polygon points="20,4 33,11 20,18 7,11" fill="${top}"/>
         <polygon points="7,11 20,18 20,24 7,17" fill="${left}"/>
         <polygon points="20,18 33,11 33,17 20,24" fill="${right}"/>
         <polygon points="20,2 26,5.5 20,9 14,5.5" fill="#fff1f2"/>`
      );
    }
    const signAccent = city.id === 'tokyo' ? '#38bdf8' : city.id === 'nyc' ? '#334155' : '#f59e0b';
    return svgWrap(
      size,
      `<ellipse cx="20" cy="35" rx="12" ry="3.2" fill="rgba(0,0,0,0.2)"/>
       <polygon points="7,20 20,27 20,36 7,29" fill="#e2e8f0"/>
       <polygon points="20,27 33,20 33,29 20,36" fill="#cbd5e1"/>
       <polygon points="11,25 16,28 16,33 11,30" fill="#1e293b"/>
       <polygon points="24,27 29,24 29,29 24,32" fill="#fef08a"/>
       <polygon points="20,7 35,15 20,23 5,15" fill="${top}"/>
       <polygon points="5,15 20,23 20,27 5,19" fill="${left}"/>
       <polygon points="20,23 35,15 35,19 20,27" fill="${right}"/>
       <polygon points="20,4 28,8.5 20,13 12,8.5" fill="${signAccent}"/>`
    );
  }

  if (kind === 'b4') {
    const signColor = city.id === 'nyc' ? '#f59e0b' : city.id === 'tokyo' ? '#f8fafc' : '#fde047';
    return svgWrap(
      size,
      `<ellipse cx="20" cy="35.5" rx="12" ry="3.2" fill="rgba(0,0,0,0.22)"/>
       <polygon points="7,17 20,24 20,36 7,29" fill="#f1f5f9"/>
       <polygon points="20,24 33,17 33,29 20,36" fill="#cbd5e1"/>
       <polygon points="10,24 15,27 15,32.5 10,29.5" fill="#1e293b"/>
       <polygon points="23,25.5 29.5,22 29.5,27 23,30.5" fill="#fef08a"/>
       <polygon points="20,7 35,14.5 20,22 5,14.5" fill="${top}"/>
       <polygon points="5,14.5 20,22 20,26 5,18.5" fill="${left}"/>
       <polygon points="20,22 35,14.5 35,18.5 20,26" fill="${right}"/>
       <polygon points="20,4 27.5,7.8 20,11.6 12.5,7.8" fill="${signColor}"/>`
    );
  }

  if (kind === 'b5') {
    return svgWrap(
      size,
      `<ellipse cx="20" cy="36" rx="11.5" ry="3" fill="rgba(0,0,0,0.22)"/>
       <polygon points="8,14 20,20.5 20,35.5 8,29" fill="${left}"/>
       <polygon points="20,20.5 32,14 32,29 20,35.5" fill="${right}"/>
       <polygon points="20,7.5 33,14 20,20.5 7,14" fill="${top}"/>
       <polygon points="20,3 27,6.8 20,10.5 13,6.8" fill="${shadeHex(top, 1.15)}"/>
       <polygon points="11,19 16,21.8 16,25 11,22.2" fill="#fef08a"/>
       <polygon points="11,25 16,27.8 16,31 11,28.2" fill="#fef08a" fill-opacity="0.82"/>
       <polygon points="24,21.8 29,19 29,22.2 24,25" fill="#bae6fd"/>
       <polygon points="24,27.8 29,25 29,28.2 24,31" fill="#fef08a" fill-opacity="0.85"/>`
    );
  }

  if (kind === 'b6' || kind === 'b7' || kind === 'b8' || kind === 'b9') {
    const isHigh = kind === 'b8' || kind === 'b9';
    const spire = kind === 'b9'
      ? `<polygon points="20,1 22.5,5.5 17.5,5.5" fill="#fde047"/>`
      : kind === 'b8'
        ? `<rect x="19" y="1" width="2" height="5" rx="0.8" fill="#fef08a"/>`
        : '';
    const extraWin = kind === 'b6' ? '' :
      `<polygon points="12,13 17,15.8 17,18.2 12,15.4" fill="#fef08a"/>
       <polygon points="23,15.8 28,13 28,15.4 23,18.2" fill="#bae6fd"/>`;
    return svgWrap(
      size,
      `<ellipse cx="20" cy="36.5" rx="11" ry="2.8" fill="rgba(0,0,0,0.24)"/>
       <polygon points="20,4.5 31,10.5 20,16.5 9,10.5" fill="${top}"/>
       <polygon points="9,10.5 20,16.5 20,36.5 9,30.5" fill="${left}"/>
       <polygon points="20,16.5 31,10.5 31,30.5 20,36.5" fill="${right}"/>
       ${extraWin}
       <polygon points="12,19 17,21.8 17,24.4 12,21.6" fill="#fef08a"/>
       <polygon points="12,25 17,27.8 17,30.4 12,27.6" fill="#bae6fd" fill-opacity="0.9"/>
       <polygon points="23,21.8 28,19 28,21.6 23,24.4" fill="#fef08a" fill-opacity="0.92"/>
       <polygon points="23,27.8 28,25 28,27.6 23,30.4" fill="#fef08a" fill-opacity="0.82"/>
       ${isHigh ? `<polygon points="20,2.5 25,5.5 20,8.5 15,5.5" fill="#fde047"/>` : ''}
       ${spire}`
    );
  }

  if (kind === 'roamer') {
    return svgWrap(
      size,
      `<ellipse cx="20" cy="35" rx="11.5" ry="3.2" fill="rgba(220,38,38,0.32)"/>
       <polygon points="20,9 32,16 20,23 8,16" fill="${top}"/>
       <polygon points="8,16 20,23 20,33 8,26" fill="${left}"/>
       <polygon points="20,23 32,16 32,26 20,33" fill="${right}"/>
       <polygon points="11,8 16,11 11,14" fill="${right}"/>
       <polygon points="29,8 24,11 29,14" fill="${right}"/>
       <polygon points="12,21 16,23.2 16,26 12,23.8" fill="#fef08a"/>
       <polygon points="24,23.2 28,21 28,23.8 24,26" fill="#fef08a"/>
       <circle cx="31" cy="9" r="5" fill="#ef4444" stroke="#ffffff" stroke-width="1.5"/>
       <path d="M31 6.7v2.7M31 11.3v.3" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round"/>`
    );
  }

  if (kind === 'jumper') {
    return svgWrap(
      size,
      `<ellipse cx="20" cy="35" rx="10" ry="2.8" fill="rgba(225,29,72,0.3)"/>
       <polygon points="5,15 13,12 12,20" fill="${right}"/>
       <polygon points="35,15 27,12 28,20" fill="${right}"/>
       <polygon points="20,6 30,15 20,24 10,15" fill="${top}"/>
       <polygon points="10,15 20,24 20,31 12,24" fill="${left}"/>
       <polygon points="20,24 30,15 28,24 20,31" fill="${right}"/>
       <polygon points="14,16 17.5,18 17.5,20.5 14,18.5" fill="#fef08a"/>
       <polygon points="22.5,18 26,16 26,18.5 22.5,20.5" fill="#fef08a"/>
       <circle cx="31" cy="8.5" r="4.8" fill="#e11d48" stroke="#ffffff" stroke-width="1.5"/>
       <path d="M31 6.4v2.5M31 10.7v.3" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round"/>`
    );
  }

  if (kind === 'landmark' || kind === 'grand_landmark') {
    const isGrand = kind === 'grand_landmark';
    const trim = isGrand ? '#fde047' : '#f59e0b';
    return svgWrap(
      size,
      `<ellipse cx="20" cy="35.5" rx="12" ry="3" fill="rgba(245,158,11,0.28)"/>
       <rect x="10" y="15" width="4.5" height="19" rx="1" fill="${left}"/>
       <rect x="25.5" y="15" width="4.5" height="19" rx="1" fill="${right}"/>
       <polygon points="6,11 34,11 31,15.5 9,15.5" fill="${top}"/>
       <rect x="8.5" y="17.5" width="23" height="3.2" rx="0.8" fill="${trim}"/>
       ${isGrand ? `<polygon points="20,3 29,10 11,10" fill="${trim}"/>` : `<polygon points="20,6.5 26,11 14,11" fill="${trim}"/>`}`
    );
  }

  if (kind === 'blueprint') {
    return svgWrap(
      size,
      `<ellipse cx="20" cy="34" rx="11" ry="3" fill="rgba(0,0,0,0.2)"/>
       <polygon points="20,7 34,15 20,23 6,15" fill="${left}" stroke="#e0f2fe" stroke-width="1.5"/>
       <path d="M13 11l14 8M13 19l14-8" stroke="#e0f2fe" stroke-width="1" stroke-opacity="0.7"/>
       <polygon points="6,15 20,23 20,29 6,21" fill="${right}"/>
       <polygon points="20,23 34,15 34,21 20,29" fill="${top}"/>
       <path d="M20 11v7M16.5 14.5h7" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/>`
    );
  }

  // crane
  return svgWrap(
    size,
    `<ellipse cx="20" cy="35" rx="10" ry="3" fill="rgba(0,0,0,0.22)"/>
     <polygon points="20,25 30,30.5 20,36 10,30.5" fill="#f59e0b"/>
     <rect x="17" y="10" width="6" height="20" rx="1" fill="${left}"/>
     <polygon points="8,11 33,5 34,9 9,15" fill="${top}"/>
     <line x1="29" y1="9" x2="29" y2="21" stroke="#f8fafc" stroke-width="1.8"/>
     <rect x="26" y="21" width="6" height="5" rx="1" fill="${right}"/>`
  );
}

export function renderCityLandmarkSvg(city: CityConfig, size = 40): string {
  if (city.id === 'kyoto') {
    return svgWrap(
      size,
      `<ellipse cx="20" cy="34.5" rx="11" ry="3" fill="rgba(0,0,0,0.18)"/>
       <polygon points="8,24 20,30 32,24 20,18" fill="#86efac"/>
       <polygon points="18,19 22,19 22,27 18,27" fill="#785233"/>
       <polygon points="20,4 33,11 20,18 7,11" fill="#fbcfe8"/>
       <polygon points="7,11 20,18 20,23 7,16" fill="#ec4899"/>
       <polygon points="20,18 33,11 33,16 20,23" fill="#be185d"/>
       <rect x="23" y="21" width="3" height="8" rx="0.5" fill="#dc2626"/>
       <rect x="29" y="18" width="3" height="8" rx="0.5" fill="#b91c1c"/>
       <polygon points="21,20 34,15 34,17.5 21,22.5" fill="#ef4444"/>`
    );
  }
  if (city.id === 'hongkong') {
    return svgWrap(
      size,
      `<ellipse cx="20" cy="36" rx="11" ry="3" fill="rgba(0,0,0,0.2)"/>
       <polygon points="20,4 31,10 20,16 9,10" fill="#5eead4"/>
       <polygon points="9,10 20,16 20,35 9,29" fill="#0d9488"/>
       <polygon points="20,16 31,10 31,29 20,35" fill="#115e59"/>
       <polygon points="12,16 17,19 17,22 12,19" fill="#fef08a"/>
       <polygon points="23,19 28,16 28,19 23,22" fill="#fef08a"/>
       <polygon points="6,23 16,28 16,33 6,28" fill="#ef4444"/>
       <polygon points="20,1 22,5 18,5" fill="#f5c542"/>`
    );
  }
  if (city.id === 'tokyo') {
    return svgWrap(
      size,
      `<ellipse cx="20" cy="36" rx="11" ry="3" fill="rgba(56,189,248,0.35)"/>
       <polygon points="20,6 30,11.5 20,17 10,11.5" fill="#7dd3fc"/>
       <polygon points="10,11.5 20,17 20,35 10,29.5" fill="#0284c7"/>
       <polygon points="20,17 30,11.5 30,29.5 20,35" fill="#1e1b4b"/>
       <polygon points="12,17 17,19.5 17,22 12,19.5" fill="#f43f5e"/>
       <polygon points="12,23 17,25.5 17,28 12,25.5" fill="#38bdf8"/>
       <polygon points="23,19.5 28,17 28,19.5 23,22" fill="#38bdf8"/>
       <polygon points="20,1 24,5 20,8 16,5" fill="#f43f5e"/>`
    );
  }
  return svgWrap(
    size,
    `<ellipse cx="20" cy="36" rx="11" ry="3" fill="rgba(0,0,0,0.2)"/>
     <polygon points="20,8 30,13.5 20,19 10,13.5" fill="#fde68a"/>
     <polygon points="10,13.5 20,19 20,35 10,29.5" fill="#d97706"/>
     <polygon points="20,19 30,13.5 30,29.5 20,35" fill="#92400e"/>
     <polygon points="14,6 26,6 20,1.5" fill="#fef08a"/>
     <polygon points="12,18 17,20.8 17,23.5 12,20.7" fill="#fef9c3"/>
     <polygon points="23,20.8 28,18 28,20.7 23,23.5" fill="#fde68a"/>
     <polygon points="25,27 34,22 34,26 25,31" fill="#facc15"/>`
  );
}

const FEATURE_MINI_COLOR: Record<CityBoardLayout['features'][number]['kind'], string> = {
  water: '#38bdf8',
  harbor: '#0d9488',
  subway: '#22d3ee',
  park: '#22c55e'
};

export function renderCityShapeMiniMapSvg(
  layout: CityBoardLayout,
  city: CityConfig,
  size = 34
): string {
  const { rows, cols } = layout;
  const pad = 2;
  const cell = Math.floor((size - pad * 2) / Math.max(rows, cols));
  const ox = Math.floor((size - cols * cell) / 2);
  const oy = Math.floor((size - rows * cell) / 2);
  const featureByCoord = new Map<string, CityBoardLayout['features'][number]['kind']>();
  for (const f of layout.features) {
    featureByCoord.set(`${f.r},${f.c}`, f.kind);
  }

  let rects = '';
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const fKind = featureByCoord.get(`${r},${c}`);
      const x = ox + c * cell + 0.5;
      const y = oy + r * cell + 0.5;
      const w = Math.max(1.5, cell - 1);
      const fill = fKind
        ? FEATURE_MINI_COLOR[fKind]
        : city.isNight
          ? '#475569'
          : '#cbd5e1';
      const opacity = fKind ? 0.98 : (r + c) % 2 === 0 ? 0.95 : 0.72;
      rects += `<rect x="${x}" y="${y}" width="${w}" height="${w}" rx="0.8" fill="${fill}" fill-opacity="${opacity}"/>`;
    }
  }
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" fill="none" aria-hidden="true">${rects}</svg>`;
}
