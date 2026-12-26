# Mobile Release Brief — Triopolis (Last Tile Games)

> Commercial mobile release brief for **Triopolis: Voxel City Puzzle** by **Last Tile Games**, a 3D voxel puzzle city builder built with Vite + Three.js.

## Locked Commercial Brand & Mobile Identity
- **Game Name:** `Triopolis`
- **Studio / Developer:** `Last Tile Games`
- **App Store / Play Title:** `Triopolis: Voxel City Puzzle`
- **Capacitor `appId` / Bundle ID:** `com.lasttilegames.triopolis`

## Why We're Focusing on This Game for Mobile Revenue
- **Stronger mobile play habit:** Turn-based, one-handed, sound-optional, pause-anytime play gets far better Day-7 / Day-30 retention on phones than reflex-heavy endless runners.
- **Retention foundations already in place:** Daily Challenge, Auto-Save resume, Codex, Undo/Mulligans, and 4 distinct 3D voxel cities (Kyoto, Hong Kong, Tokyo, New York).
- **Underserved market angle:** Positioned as a **modern 3D voxel city puzzle — Pure Skill, No Energy Timers, No Pay-to-Win Shop**, addressing players' biggest complaints with older match-3 city builders.

## Key Commercial Requirements & Status
1. **Step 1 — Friendly, Store-Safe Rebrand (Completed):**
   - Locked in **`Triopolis`** by **`Last Tile Games`** (`Triopolis: Voxel City Puzzle`, bundle ID `com.lasttilegames.triopolis`).
   - User-facing UI, metadata, package identifiers, share text, and code class names updated; one-time `localStorage` migration preserves legacy playtest scores and in-progress runs.
2. **Step 2 — Differentiation Beyond Visual Skins (Completed):**
   - 4 variable-grid shaped cities (`6×6` Kyoto backwards-C Zen Pond, `6×7` Hong Kong Harbor L, `6×7` Tokyo Shinjuku Station U, `7×7` New York Central Park O) with unique city scoring twists, original Blueprint/Crane/Landmark aura mechanics, and the 3B Floating Evolution Pod + T1B Title Selector UI.
3. **Step 3 — Target Platforms & Tech Path (Next):**
   - **Native Mobile (iOS first, then Android)** via **Capacitor** (`appId: com.lasttilegames.triopolis`) wrapping the existing Vite + Three.js codebase (no Unity rewrite needed), adding native Haptics, safe areas, audio interrupts, Game Center / Play Games leaderboards, AdMob, and RevenueCat IAP.
   - Optional parallel **Web Portal (Poki / CrazyGames)** build for free discovery & ad rev-share.
4. **Step 4 — Recommended Revenue Model (Respectful Free-to-Play Hybrid):**
   - Free to play with Kyoto + Daily Challenge.
   - **Rewarded Video Ads (opt-in):** e.g., watch an ad for `+1 Undo` or Daily Challenge retry.
   - **One clean IAP ($2.99–$4.99):** **"Unlock All Cities + Remove Ads"** forever (no pay-to-win shop or energy timers).
5. **Step 5 — Store Readiness & Launch Checklist:**
   - Apple Developer ($99/yr) & Google Play ($25 one-time + 14-day closed test with 12+ testers).
   - App icon, screenshots, 15s preview clip, privacy policy, audio/interrupt polish, and organic launch clips.
