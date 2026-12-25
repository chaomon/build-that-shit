# Mobile Release Brief — Build That Shit (`T That Town`)

> Handoff brief from the **T That Shit** thread so we can craft a solid commercial mobile release plan for this 3D voxel puzzle city builder.

## Why We're Focusing on This Game for Mobile Revenue
- **Stronger mobile play habit:** Turn-based, one-handed, sound-optional, pause-anytime play gets far better Day-7 / Day-30 retention on phones than reflex-heavy endless runners.
- **Retention foundations already in place:** Daily Challenge, Auto-Save resume, Codex, Undo/Mulligans, and 4 distinct 3D voxel cities (Kyoto, Tokyo, Hong Kong, New York).
- **Underserved market angle:** Positioned as a **modern 3D voxel Triple Town successor — Pure Skill, No Energy Timers, No Pay-to-Win Shop**, addressing players' biggest complaints with older match-3 city builders.

## Key Commercial Requirements to Plan Around
1. **Step 1 (Start Here!) — Friendly, Store-Safe Rebrand:**
   - Apple App Store, Google Play, and web portals (Poki/CrazyGames) reject profanity in titles/metadata or enforce a `17+` rating that kills discoverability and ad revenue.
   - **First step:** Brainstorm and lock in a catchy, store-friendly new name that still captures the charming 3D voxel world-city-builder vibe.
2. **Differentiation Beyond Visual Skins:**
   - Give each of the 4 cities **1 unique gameplay twist** (e.g., Kyoto river/sakura adjacency bonus, Tokyo neon chain multiplier, Hong Kong cramped/vertical twist, NYC grid/subway combo) so it stands clearly on its own beyond Triple Town.
3. **Target Platforms & Tech Path:**
   - **Native Mobile (iOS first, then Android)** via **Capacitor** wrapping the existing Vite + Three.js codebase (no Unity rewrite needed), adding native Haptics, Game Center / Play Games leaderboards, AdMob, and RevenueCat IAP.
   - Optional parallel **Web Portal (Poki / CrazyGames)** build for free discovery & ad rev-share.
4. **Recommended Revenue Model (Respectful Free-to-Play Hybrid):**
   - Free to play with Kyoto + Daily Challenge.
   - **Rewarded Video Ads (opt-in):** e.g., watch an ad for `+1 Undo` or Daily Challenge retry.
   - **One clean IAP ($2.99–$4.99):** **"Unlock All Cities + Remove Ads"** forever (no pay-to-win shop or energy timers).
5. **Store Readiness & Launch Checklist:**
   - Apple Developer ($99/yr) & Google Play ($25 one-time + 14-day closed test with 12+ testers).
   - App icon, screenshots, 15s preview clip, privacy policy, audio/interrupt polish, and organic launch clips.

## Requested Workflow
1. Start with **Step 1**: propose strong, store-friendly new name candidates and help the user pick one.
2. Once the name is chosen, lay out a phased, concrete mobile release plan (differentiation mechanics → Capacitor setup → monetization/haptics → store submission).
