import './style.css';
import pkg from '../package.json';
import { CITIES, CITY_ORDER } from './cities';
import { getDailyChallengeConfig } from './engine';
import { BuildThatShitGame } from './game';
import type {
  BuildingKind,
  CityConfig,
  CityId,
  Coord,
  GameModeType,
  PieceKind,
  PlayerProfile,
  PreviewInfo,
  RunStats,
  SerializedEngineState,
  TileKind
} from './types';

const BUILDING_ORDER: BuildingKind[] = ['b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7', 'b8', 'b9'];
const CODEX_KEYS: TileKind[] = ['b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7', 'b8', 'b9', 'roamer', 'jumper'];
const PROFILE_KEY = 'bts_profile_v1';

const viewportEl = document.getElementById('viewport')!;
const worldOverlayEl = document.getElementById('world-overlay')!;

const hudEl = document.getElementById('hud')!;
const playDockEl = document.getElementById('play-dock')!;
const titleScreenEl = document.getElementById('title-screen')!;
const guideModalEl = document.getElementById('guide-modal')!;
const pauseScreenEl = document.getElementById('pause-screen')!;
const gameoverScreenEl = document.getElementById('gameover-screen')!;
const btnBackSummary = document.getElementById('btn-back-summary')!;

const hudCityDot = document.getElementById('hud-city-dot')!;
const hudCityName = document.getElementById('hud-city-name')!;
const hudTurn = document.getElementById('hud-turn')!;
const hudBest = document.getElementById('hud-best')!;
const hudScore = document.getElementById('hud-score')!;
const hudTopTier = document.getElementById('hud-top-tier')!;

const curSwatch = document.getElementById('cur-swatch')!;
const curIcon = document.getElementById('cur-icon')!;
const curName = document.getElementById('cur-name')!;
const curRole = document.getElementById('cur-role')!;

const heldSwatch = document.getElementById('held-swatch')!;
const heldIcon = document.getElementById('held-icon')!;
const heldName = document.getElementById('held-name')!;
const heldRole = document.getElementById('held-role')!;

const previewBar = document.getElementById('preview-bar')!;
const previewText = document.getElementById('preview-text')!;

const calloutEl = document.getElementById('callout')!;
const calloutMain = document.getElementById('callout-main')!;
const calloutSub = document.getElementById('callout-sub')!;

const citySlideEl = document.getElementById('city-slide')!;
const cityDotsEl = document.getElementById('city-dots')!;
const btnDaily = document.getElementById('btn-daily')!;
const dailyLabelEl = document.getElementById('daily-label')!;
const dailyBestEl = document.getElementById('daily-best')!;
const guideEyebrowEl = document.getElementById('guide-eyebrow')!;
const guideContentEl = document.getElementById('guide-content')!;

const pauseCityEl = document.getElementById('pause-city')!;
const pauseStatsLineEl = document.getElementById('pause-stats-line')!;
const btnPauseRotate = document.getElementById('btn-pause-rotate')!;
const btnPauseSound = document.getElementById('btn-pause-sound')!;

const goEyebrow = document.getElementById('go-eyebrow')!;
const goTitle = document.getElementById('go-title')!;
const goCityLine = document.getElementById('go-city-line')!;
const goScore = document.getElementById('go-score')!;
const goHighest = document.getElementById('go-highest')!;
const goTurns = document.getElementById('go-turns')!;
const goExtra = document.getElementById('go-extra')!;
const goBonusEl = document.getElementById('go-bonus')!;

const btnCityPrev = document.getElementById('btn-city-prev')!;
const btnCityNext = document.getElementById('btn-city-next')!;
const btnStart = document.getElementById('btn-start')!;
const btnNewRun = document.getElementById('btn-new-run')!;
const currentPieceCard = document.getElementById('current-piece-card')!;
const btnStorehouse = document.getElementById('btn-storehouse')!;
const btnUndo = document.getElementById('btn-undo') as HTMLButtonElement;
const btnRotate = document.getElementById('btn-rotate')!;
const btnGuide = document.getElementById('btn-guide')!;
const btnGuideClose = document.getElementById('btn-guide-close')!;
const btnSound = document.getElementById('btn-sound')!;
const btnPause = document.getElementById('btn-pause')!;
const btnResume = document.getElementById('btn-resume')!;
const btnPauseRestart = document.getElementById('btn-pause-restart')!;
const btnPauseCity = document.getElementById('btn-pause-city')!;
const btnRetry = document.getElementById('btn-retry')!;
const btnViewTown = document.getElementById('btn-view-town')!;
const btnShare = document.getElementById('btn-share')!;
const btnChangeCity = document.getElementById('btn-change-city')!;

let selectedCityIndex = 0;
let selectedCity: CityId = CITY_ORDER[0];
let activeRunMode: GameModeType = 'classic';
let calloutTimer: number | null = null;
let lastCompletedRun: { stats: RunStats; city: CityConfig; mode: GameModeType; dateKey: string } | null = null;

// Always read directly from package.json so dev HMR updates never show a stale version string!
const versionStr = `v${pkg.version}`;
document.querySelectorAll('.js-version').forEach((el) => {
  el.textContent = versionStr;
});

function loadProfile(): PlayerProfile {
  const base: PlayerProfile = {
    bestByCity: { kyoto: 0, tokyo: 0, hongkong: 0, nyc: 0 },
    maxBuildingByCity: { kyoto: null, tokyo: null, hongkong: null, nyc: null },
    discoveredByCity: { kyoto: [], tokyo: [], hongkong: [], nyc: [] },
    dailyBest: {}
  };
  try {
    // Seamless migration of v0.1 per-city high scores
    for (const cid of CITY_ORDER) {
      const legacy = parseInt(localStorage.getItem(`ttt_best_${cid}`) || '0', 10) || 0;
      if (legacy > base.bestByCity[cid]) base.bestByCity[cid] = legacy;
    }
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<PlayerProfile>;
    for (const cid of CITY_ORDER) {
      base.bestByCity[cid] = Math.max(base.bestByCity[cid], parsed.bestByCity?.[cid] || 0);
      base.maxBuildingByCity[cid] = parsed.maxBuildingByCity?.[cid] ?? null;
      base.discoveredByCity[cid] = Array.isArray(parsed.discoveredByCity?.[cid])
        ? [...new Set(parsed.discoveredByCity![cid])]
        : [];
    }
    if (parsed.dailyBest && typeof parsed.dailyBest === 'object') {
      base.dailyBest = { ...parsed.dailyBest };
    }
  } catch {
    // Ignore storage errors
  }
  return base;
}

const profile = loadProfile();

function saveProfile(): void {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore private browsing errors
  }
}

function saveKeyFor(mode: GameModeType, cityId: CityId): string {
  return mode === 'daily'
    ? `bts_daily_save_${getDailyChallengeConfig().dateKey}`
    : `bts_save_${cityId}`;
}

function loadSavedRun(mode: GameModeType, cityId: CityId): SerializedEngineState | null {
  try {
    const raw = localStorage.getItem(saveKeyFor(mode, cityId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SerializedEngineState;
    if (parsed && parsed.version === 2 && parsed.cityId === cityId && !parsed.gameOver && Array.isArray(parsed.board)) {
      return parsed;
    }
  } catch {
    // Ignore corrupted saves
  }
  return null;
}

function persistRun(mode: GameModeType, cityId: CityId, state: SerializedEngineState): void {
  try {
    if (state.gameOver) {
      localStorage.removeItem(saveKeyFor(mode, cityId));
    } else if (state.stats.turns > 0) {
      localStorage.setItem(saveKeyFor(mode, cityId), JSON.stringify(state));
    }
  } catch {
    // Ignore storage errors
  }
}

function clearSavedRun(mode: GameModeType, cityId: CityId): void {
  try {
    localStorage.removeItem(saveKeyFor(mode, cityId));
  } catch {
    // Ignore storage errors
  }
}

function medalForBuilding(b: BuildingKind | null): string {
  if (!b) return '';
  if (b === 'b9') return '👑';
  if (b === 'b8') return '🥇';
  if (b === 'b7') return '🥈';
  if (b === 'b6') return '🥉';
  return '';
}

function recordDiscovery(cityId: CityId, kinds: TileKind[], highest: BuildingKind): void {
  let dirty = false;
  const set = new Set(profile.discoveredByCity[cityId]);
  for (const k of kinds) {
    if (CODEX_KEYS.includes(k) && !set.has(k)) {
      set.add(k);
      dirty = true;
    }
  }
  if (!set.has(highest)) {
    set.add(highest);
    dirty = true;
  }
  const prevMax = profile.maxBuildingByCity[cityId];
  if (!prevMax || BUILDING_ORDER.indexOf(highest) > BUILDING_ORDER.indexOf(prevMax)) {
    profile.maxBuildingByCity[cityId] = highest;
    dirty = true;
  }
  if (dirty) {
    profile.discoveredByCity[cityId] = [...set];
    saveProfile();
  }
}

function showCallout(
  main: string,
  sub: string,
  variant: 'normal' | 'super' | 'trap' | 'chain'
): void {
  calloutMain.textContent = main;
  calloutSub.textContent = sub;
  calloutEl.className = `show variant-${variant}`;
  if (calloutTimer !== null) window.clearTimeout(calloutTimer);
  calloutTimer = window.setTimeout(() => {
    calloutEl.classList.remove('show');
  }, variant === 'super' || variant === 'chain' ? 1200 : 900);
}

function renderDockPieces(current: PieceKind, held: PieceKind | null, city: CityConfig): void {
  const cMeta = city.tiles[current];
  curSwatch.style.background = cMeta.swatch;
  curIcon.textContent = cMeta.icon;
  curName.textContent = cMeta.name;
  curRole.textContent = cMeta.role;

  if (held) {
    const hMeta = city.tiles[held];
    heldSwatch.classList.remove('empty');
    btnStorehouse.classList.remove('is-empty');
    heldSwatch.style.background = hMeta.swatch;
    heldIcon.textContent = hMeta.icon;
    heldName.textContent = hMeta.name;
    heldRole.textContent = 'Tap or drag to swap';
  } else {
    heldSwatch.classList.add('empty');
    btnStorehouse.classList.add('is-empty');
    heldSwatch.style.background = '';
    heldIcon.textContent = '📦';
    heldName.textContent = 'Hold Piece';
    heldRole.textContent = 'Tap or drag here';
  }
}

function renderPreview(preview: PreviewInfo | null, coord: Coord | null, city: CityConfig): void {
  previewBar.classList.remove('has-merge', 'has-trap', 'has-hold');

  if (game.isHoveringHoldTarget()) {
    const held = game.getHeldPiece();
    previewBar.classList.add('has-hold');
    previewText.textContent = held
      ? `🔄 Release to Swap with ${city.tiles[held].name}`
      : '📦 Release to Store in Hold Slot';
    return;
  }

  if (!preview || !coord) {
    previewText.textContent = game.isDraggingPiece()
      ? 'Release outside board to cancel'
      : 'Drag the faded piece · Release to place';
    return;
  }

  if (!preview.valid) {
    if (preview.inspectedFeature) {
      previewText.textContent = `✨ ${preview.label} · ${preview.sublabel ?? ''}`;
    } else if (preview.inspectedKind) {
      const m = city.tiles[preview.inspectedKind];
      const tierIdx = BUILDING_ORDER.indexOf(preview.inspectedKind as BuildingKind);
      const tierTag = tierIdx >= 0 ? ` (Tier ${tierIdx + 1})` : '';
      const superTag = preview.inspectedSuper ? '⭐ SUPER ' : '';
      previewText.textContent = `${superTag}${m.icon} ${m.name}${tierTag} · ${m.role}`;
    } else {
      previewText.textContent = preview.label || 'Blocked — release to cancel';
    }
    return;
  }

  let msg = preview.label;
  if (preview.mode === 'grant') {
    msg = `Release to claim (${preview.label.match(/\+[\d,]+/)?.[0] ?? '+20k'})`;
  } else if (preview.mode === 'crane_cancel') {
    msg = 'Release to return tile & keep Crane';
  } else if (preview.mode === 'crane_pick') {
    msg = 'Release to lift tile · Drop anywhere empty';
  } else if (preview.resultingKind) {
    const targetName = city.tiles[preview.resultingKind].name;
    if (preview.chainCount > 1) {
      msg = `Chain ×${preview.chainCount} → ${targetName}!`;
    } else if (preview.isSuper) {
      msg = `SUPER ${targetName}!`;
    } else if (preview.mode === 'blueprint') {
      msg = `Blueprint → ${targetName}!`;
    } else if (preview.resultingKind !== game.getCurrentPiece()) {
      msg = `→ ${targetName}`;
    } else {
      msg = 'Drop to place';
    }
  }
  if (preview.sublabel && preview.mode !== 'grant' && preview.mode !== 'crane_cancel' && preview.mode !== 'crane_pick') {
    msg += ` · ${preview.sublabel}`;
  }

  previewText.textContent = msg;
  if (preview.trapsHazards.length > 0) {
    previewBar.classList.add('has-trap');
  } else if (preview.mergeCoords.length >= 3 || preview.mode === 'grant' || preview.mode === 'blueprint') {
    previewBar.classList.add('has-merge');
  }
}

function renderGuideModal(city: CityConfig): void {
  const discovered = new Set(profile.discoveredByCity[city.id]);
  const discCount = CODEX_KEYS.filter((k) => discovered.has(k)).length;
  guideEyebrowEl.textContent = `${city.name.toUpperCase()} (${city.gridLabel}) · ${discCount} / ${CODEX_KEYS.length} DISCOVERED`;

  const chips = BUILDING_ORDER.map((k, i) => {
    const m = city.tiles[k];
    const isFound = discovered.has(k) || i < 4;
    const note = i === 7 ? (city.id === 'hongkong' ? ' (3★→9)' : ' (4→9)') : i === 8 ? ' (Max)' : '';
    if (!isFound) {
      return `<span class="guide-chip locked"><span class="guide-chip-dot" style="background:#475569"></span>🔒 Tier ${i + 1}${note}</span>`;
    }
    const check = discovered.has(k) ? ' <span class="codex-ok">✓</span>' : '';
    return `<span class="guide-chip"><span class="guide-chip-dot" style="background:${m.swatch}"></span>${m.icon} ${m.shortName}${note}${check}</span>`;
  }).join('');

  const mKeys = ['roamer', 'landmark', 'grand_landmark'] as const;
  const landmarkChips = mKeys
    .map((k) => {
      const m = city.tiles[k];
      return `<span class="guide-chip"><span class="guide-chip-dot" style="background:${m.swatch}"></span>${m.icon} ${m.shortName}</span>`;
    })
    .join('');

  guideContentEl.innerHTML = `
    <div class="guide-section">
      <h3>City Layout Twist: ${city.gridLabel} · ${city.twistTitle}</h3>
      <div class="guide-tip" style="margin-bottom:4px">${city.twistDesc}</div>
    </div>
    <div class="guide-section">
      <h3>Main Building Chain (3 → Next · 4+ = SUPER)</h3>
      <div class="guide-chain">${chips}</div>
    </div>
    <div class="guide-section">
      <h3>Hazard → Landmark Aura Chain</h3>
      <div class="guide-chain">${landmarkChips}</div>
    </div>
    <div class="guide-grid">
      <div class="guide-tip">
        <strong>${city.tiles.roamer.icon} ${city.tiles.roamer.name}</strong><br/>
        Wanders 1 tile/turn. Pulsing red ring = <strong>1 exit left!</strong> Box it in to seal into a <strong>${city.tiles.landmark.name}</strong> (+25% aura to neighboring merges).
      </div>
      <div class="guide-tip">
        <strong>${city.tiles.jumper.icon} ${city.tiles.jumper.name}</strong><br/>
        Teleports to any open tile each turn. Fill the board or seal with a <strong>${city.tiles.crane.shortName}</strong>.
      </div>
      <div class="guide-tip">
        <strong>${city.tiles.blueprint.icon} ${city.tiles.blueprint.name}</strong><br/>
        Drop on an empty tile to complete a wildcard match, <strong>OR</strong> drop directly on any Tier 1–7 building to upgrade it <strong>+1 tier!</strong>
      </div>
      <div class="guide-tip">
        <strong>${city.tiles.crane.icon} ${city.tiles.crane.name}</strong><br/>
        <strong>Relocate</strong> any building to an empty tile, or <strong>seal</strong> a hazard straight into a Landmark. When full, demolishes to save the run.
      </div>
    </div>
  `;
}

function renderCityCarousel(): void {
  const c = CITIES[selectedCity];
  const best = profile.bestByCity[selectedCity];
  const medal = medalForBuilding(profile.maxBuildingByCity[selectedCity]);
  const discCount = CODEX_KEYS.filter((k) => profile.discoveredByCity[selectedCity].includes(k)).length;
  const saved = loadSavedRun('classic', selectedCity);

  citySlideEl.style.animation = 'none';
  void citySlideEl.offsetWidth;
  citySlideEl.style.animation = '';
  citySlideEl.style.setProperty('--city-accent', c.accentHex);

  citySlideEl.innerHTML = `
    <div class="city-card-top">
      <span class="city-card-name">${medal ? `${medal} ` : ''}${c.name}</span>
      <span class="city-counter">${c.gridLabel} · ${discCount}/${CODEX_KEYS.length}</span>
    </div>
    <div class="city-card-sub">${c.twistTitle} — ${c.twistDesc}</div>
    <div class="city-slide-meta">
      <span class="city-card-badge">${c.badge}</span>
      ${best > 0 ? `<span class="city-card-best">BEST ${best.toLocaleString()}</span>` : '<span class="city-card-best">NEW</span>'}
    </div>
  `;

  cityDotsEl.innerHTML = CITY_ORDER.map(
    (id, i) =>
      `<button class="city-dot${i === selectedCityIndex ? ' active' : ''}" data-idx="${i}" style="--city-accent:${CITIES[id].accentHex}" aria-label="Select ${CITIES[id].name}"></button>`
  ).join('');
  cityDotsEl.querySelectorAll<HTMLButtonElement>('.city-dot').forEach((btn) => {
    btn.addEventListener('click', () => selectCityByIndex(Number(btn.dataset.idx)));
  });

  if (saved) {
    btnStart.textContent = `CONTINUE (TURN ${saved.stats.turns}) ↗`;
    btnNewRun.classList.remove('hidden');
  } else {
    btnStart.textContent = 'START BUILDING ↗';
    btnNewRun.classList.add('hidden');
  }

  // Update Daily Challenge banner
  const daily = getDailyChallengeConfig();
  const dBest = profile.dailyBest[daily.dateKey] || 0;
  const dSaved = loadSavedRun('daily', daily.cityId);
  dailyLabelEl.textContent = `📅 DAILY · ${CITIES[daily.cityId].name.toUpperCase()} · ${daily.label}`;
  dailyBestEl.textContent = dSaved
    ? `RESUME T${dSaved.stats.turns}`
    : dBest > 0
      ? `BEST ${dBest.toLocaleString()}`
      : 'PLAY';
}

function selectCityByIndex(idx: number): void {
  const len = CITY_ORDER.length;
  selectedCityIndex = ((idx % len) + len) % len;
  selectedCity = CITY_ORDER[selectedCityIndex];
  game.setCity(selectedCity);
  renderCityCarousel();
  renderGuideModal(CITIES[selectedCity]);
}

function updateAudioButtons(): void {
  const on = game.audio.enabled;
  btnSound.textContent = on ? '🔊' : '🔇';
  btnPauseSound.textContent = on ? '🔊 AUDIO ON' : '🔇 MUTED';
}

const game = new BuildThatShitGame(viewportEl, worldOverlayEl, {
  onStateChange(
    stats: RunStats,
    current: PieceKind,
    held: PieceKind | null,
    city: CityConfig,
    meta: { mode: 'attract' | 'playing' | 'paused' | 'gameover'; canUndo: boolean }
  ) {
    const modeTag = activeRunMode === 'daily' ? ' · DAILY' : '';
    hudCityDot.style.background = city.accentHex;
    hudCityDot.style.boxShadow = `0 0 10px ${city.accentHex}`;
    hudCityName.textContent = `${city.name.toUpperCase()}${modeTag}`;
    hudTurn.textContent = `TURN ${stats.turns}`;
    hudScore.textContent = stats.score.toLocaleString();

    const dailyKey = getDailyChallengeConfig().dateKey;
    const prevBest = activeRunMode === 'daily'
      ? profile.dailyBest[dailyKey] || 0
      : profile.bestByCity[city.id];
    hudBest.textContent = Math.max(stats.score, prevBest).toLocaleString();
    hudTopTier.textContent = city.tiles[stats.highestBuilding].shortName;

    btnUndo.textContent = `↩ ${stats.mulligansLeft}`;
    btnUndo.disabled = !meta.canUndo;

    if (meta.mode === 'playing') {
      if (activeRunMode === 'daily') {
        if (stats.score > (profile.dailyBest[dailyKey] || 0)) {
          profile.dailyBest[dailyKey] = stats.score;
          saveProfile();
        }
      } else if (stats.score > profile.bestByCity[city.id]) {
        profile.bestByCity[city.id] = stats.score;
        saveProfile();
      }
      recordDiscovery(city.id, game.getBoardDiscoveredKinds(), stats.highestBuilding);
      persistRun(activeRunMode, city.id, game.serializeState());
    }

    renderDockPieces(current, held, city);
  },
  onPreviewChange(preview, coord) {
    renderPreview(preview, coord, game.getCity());
  },
  onCallout: showCallout,
  onGameOver(stats, city) {
    const dailyKey = getDailyChallengeConfig().dateKey;
    lastCompletedRun = { stats: { ...stats }, city, mode: activeRunMode, dateKey: dailyKey };
    clearSavedRun(activeRunMode, city.id);

    if (activeRunMode === 'daily') {
      if (stats.score > (profile.dailyBest[dailyKey] || 0)) {
        profile.dailyBest[dailyKey] = stats.score;
      }
    } else if (stats.score > profile.bestByCity[city.id]) {
      profile.bestByCity[city.id] = stats.score;
    }
    recordDiscovery(city.id, game.getBoardDiscoveredKinds(), stats.highestBuilding);
    saveProfile();

    goEyebrow.textContent = activeRunMode === 'daily'
      ? `DAILY ${getDailyChallengeConfig().label} · PURE SKILL`
      : 'BOARD FULL · PURE SKILL RUN';
    goTitle.textContent = city.quips.gameOver;
    goCityLine.textContent = `${city.name} (${city.gridLabel}) · ${stats.supersBuilt} Super · ${stats.grantsClaimed} Grants`;
    goScore.textContent = stats.score.toLocaleString();
    goHighest.textContent = `${city.tiles[stats.highestBuilding].icon} ${city.tiles[stats.highestBuilding].name}`;
    goTurns.textContent = String(stats.turns);
    goExtra.textContent = `${stats.hazardsSealed} / ×${stats.bestChain}`;
    if (stats.endGameBonus > 0) {
      goBonusEl.textContent = `TOWN BONUS INCLUDED: +${stats.endGameBonus.toLocaleString()} PTS!`;
      goBonusEl.classList.remove('hidden');
    } else {
      goBonusEl.classList.add('hidden');
    }
    btnShare.textContent = 'SHARE SCORE 📤';
    btnShare.classList.remove('copied');
    btnBackSummary.classList.add('hidden');
    gameoverScreenEl.classList.remove('hidden');
    playDockEl.classList.add('hidden');
    renderCityCarousel();
  }
});

function launchGame(mode: GameModeType, forceNew: boolean): void {
  activeRunMode = mode;
  let cityId = selectedCity;
  let seed: number | undefined;
  let savedBest = 0;

  if (mode === 'daily') {
    const daily = getDailyChallengeConfig();
    cityId = daily.cityId;
    seed = daily.seed;
    savedBest = profile.dailyBest[daily.dateKey] || 0;
    selectedCityIndex = CITY_ORDER.indexOf(cityId);
    selectedCity = cityId;
    game.setCity(cityId);
  } else {
    savedBest = profile.bestByCity[cityId];
  }

  const saved = forceNew ? null : loadSavedRun(mode, cityId);
  if (forceNew) clearSavedRun(mode, cityId);

  titleScreenEl.classList.add('hidden');
  gameoverScreenEl.classList.add('hidden');
  pauseScreenEl.classList.add('hidden');
  guideModalEl.classList.add('hidden');
  btnBackSummary.classList.add('hidden');
  hudEl.classList.remove('hidden');
  playDockEl.classList.remove('hidden');

  game.startNewGame({
    seed: saved ? undefined : seed,
    hydrate: saved ?? undefined,
    savedBest
  });
}

function goToTitle(): void {
  pauseScreenEl.classList.add('hidden');
  gameoverScreenEl.classList.add('hidden');
  guideModalEl.classList.add('hidden');
  btnBackSummary.classList.add('hidden');
  hudEl.classList.add('hidden');
  playDockEl.classList.add('hidden');
  titleScreenEl.classList.remove('hidden');
  game.enterTitleMode();
  renderCityCarousel();
}

function togglePause(): void {
  const mode = game.getMode();
  if (mode === 'playing') {
    game.setPaused(true);
    const s = game.getStats();
    const c = game.getCity();
    pauseCityEl.textContent = c.name.toUpperCase();
    pauseStatsLineEl.textContent = `Score ${s.score.toLocaleString()} · Turn ${s.turns} · Top: ${c.tiles[s.highestBuilding].name}`;
    updateAudioButtons();
    pauseScreenEl.classList.remove('hidden');
  } else if (mode === 'paused') {
    game.setPaused(false);
    pauseScreenEl.classList.add('hidden');
  }
}

function toggleGuide(force?: boolean): void {
  const show = force !== undefined ? force : guideModalEl.classList.contains('hidden');
  if (show) {
    renderGuideModal(game.getCity());
    guideModalEl.classList.remove('hidden');
  } else {
    guideModalEl.classList.add('hidden');
  }
}

function toggleSound(): void {
  game.audio.setEnabled(!game.audio.enabled);
  updateAudioButtons();
}

function triggerHoldPulse(): void {
  for (const el of [btnStorehouse, currentPieceCard]) {
    el.classList.remove('just-swapped');
    void el.offsetWidth;
    el.classList.add('just-swapped');
  }
}

game.setHoldDropTarget(btnStorehouse, triggerHoldPulse);

// Event Listeners
btnCityPrev.addEventListener('click', () => selectCityByIndex(selectedCityIndex - 1));
btnCityNext.addEventListener('click', () => selectCityByIndex(selectedCityIndex + 1));
btnStart.addEventListener('click', () => launchGame('classic', false));
btnNewRun.addEventListener('click', () => launchGame('classic', true));
btnDaily.addEventListener('click', () => launchGame('daily', false));
btnStorehouse.addEventListener('click', () => game.useHold());
btnUndo.addEventListener('click', () => game.undo());
btnRotate.addEventListener('click', () => game.rotateCamera(1));
btnPauseRotate.addEventListener('click', () => game.rotateCamera(1));
btnGuide.addEventListener('click', () => toggleGuide(true));
btnGuideClose.addEventListener('click', () => toggleGuide(false));
btnSound.addEventListener('click', toggleSound);
btnPauseSound.addEventListener('click', toggleSound);
btnPause.addEventListener('click', togglePause);
btnResume.addEventListener('click', togglePause);
btnPauseRestart.addEventListener('click', () => launchGame(activeRunMode, true));
btnPauseCity.addEventListener('click', goToTitle);
btnRetry.addEventListener('click', () => launchGame(activeRunMode, true));
btnChangeCity.addEventListener('click', goToTitle);

btnViewTown.addEventListener('click', () => {
  gameoverScreenEl.classList.add('hidden');
  btnBackSummary.classList.remove('hidden');
  game.setViewTownMode(true);
});

btnBackSummary.addEventListener('click', () => {
  btnBackSummary.classList.add('hidden');
  gameoverScreenEl.classList.remove('hidden');
  game.setViewTownMode(false);
});

btnShare.addEventListener('click', async () => {
  if (!lastCompletedRun) return;
  const { stats, city, mode, dateKey } = lastCompletedRun;
  const top = city.tiles[stats.highestBuilding];
  const prefix = mode === 'daily' ? `📅 Daily ${dateKey} · ` : '';
  const text = `${prefix}Build That Shit (${city.name} ${city.gridLabel}) — ${stats.score.toLocaleString()} pts | Top: ${top.icon} ${top.name} | ${stats.turns} turns | Chain ×${stats.bestChain} | ${stats.hazardsSealed} sealed`;
  try {
    await navigator.clipboard.writeText(text);
    btnShare.textContent = 'COPIED! ✓';
    btnShare.classList.add('copied');
  } catch {
    btnShare.textContent = 'COPY FAILED';
  }
});

guideModalEl.addEventListener('click', (e) => {
  if (e.target === guideModalEl) toggleGuide(false);
});

window.addEventListener('keydown', (e) => {
  const key = e.key.toLowerCase();
  const mode = game.getMode();

  if (key === 'escape') {
    if (!guideModalEl.classList.contains('hidden')) {
      toggleGuide(false);
      return;
    }
    if (mode === 'playing' || mode === 'paused') togglePause();
    return;
  }

  if (key === 'g' || key === '?') {
    toggleGuide();
    return;
  }

  if (key === 'm') {
    toggleSound();
    return;
  }

  if (mode === 'attract') {
    if (key === 'arrowleft' || key === 'a') selectCityByIndex(selectedCityIndex - 1);
    else if (key === 'arrowright' || key === 'd') selectCityByIndex(selectedCityIndex + 1);
    else if (key === 'enter') launchGame('classic', false);
    return;
  }

  if (mode === 'gameover') {
    if (key === 'enter') launchGame(activeRunMode, true);
    return;
  }

  if (key === 'p') {
    togglePause();
    return;
  }

  if (mode === 'playing') {
    if (key === 'h' || key === ' ') {
      e.preventDefault();
      game.useHold();
    } else if (key === 'z' || key === 'u') {
      game.undo();
    } else if (key === 'q') {
      game.rotateCamera(-1);
    } else if (key === 'e') {
      game.rotateCamera(1);
    }
  }
});

renderCityCarousel();
renderGuideModal(CITIES[selectedCity]);
updateAudioButtons();
