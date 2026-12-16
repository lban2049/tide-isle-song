<div align="center">

# Tide Isle Song · 汐屿鱼歌

**A Hand-Drawn 2.5D Island Water-Ecosystem & Cozy Fishing Atlas**

[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=111)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?style=flat-square&logo=typescript&logoColor=fff)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=fff)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=fff)](https://tailwindcss.com/)
[![Canvas 2D](https://img.shields.io/badge/Canvas-60fps_2D-1f6f78?style=flat-square)](#architecture)
[![License](https://img.shields.io/badge/License-MIT-d68c3a?style=flat-square)](#license)

[简体中文](./README.md) · **English**

<br />

<img src="./src/assets/images/island_diorama_main_1796975039861.jpg" alt="Tide Isle Song — Hand-Drawn Island Diorama" width="880" />

</div>

---

## Overview

**Tide Isle Song (《汐屿鱼歌》)** is an interactive hand-drawn 2.5D island exploration and cozy fishing web app built with React, TypeScript, and HTML5 Canvas.

Step into the straw hat of an island angler and freely roam a sculpted coastal island spanning mountain lakes, rushing pebble streams, brackish tidal estuaries, vibrant coral coves, and deep blue ocean waters. Observe 10 aquatic species in their natural habitats, befriend 6 shoreland animal companions, fish for legendary Fish Kings in rhythmic tension duels, collect drift-bottle quests, and stroll under warm lantern light at dusk.

---

## Key Features

- **5 Interconnected Water Habitats & 16-Entry Field Guide**
  - Explore **Jade Mountain Lake** (calm freshwater), **Clear Pebble Stream** (high-oxygen rapids), **Tidal Estuary** (brackish reed flats), **Coral Cove** (tropical reef), and **Deep Blue Ocean** (open pelagic sea).
  - Discover 10 distinct fish species, 5 legendary Fish Kings, and 6 land animals—paired with interactive ecology quizzes and illustrated species cards.
- **Free-Roaming Island Exploration**
  - Click or tap any walkable meadow, dirt path, wooden arch bridge, or coastal pier to pathfind smoothly across the island, or stroll directly with `WASD` / Arrow keys.
  - The angler walks naturally with 4-frame hand-drawn walk cycles and stands right beside animals when interacting.
- **Rhythmic Tension-Bar Fishing & Tackle Progression**
  - Cast right into the nearest water habitat using 4 strategic baits (**Herb Ball, Stream Insect, Fresh Shrimp, Lure**) tailored to each ecosystem.
  - Watch hooked fish splash dynamically at the bobber and balance line tension (`Hold to Reel` / `Release on Sprint`) to land trophy sizes, earn Shell Coins, and upgrade rods across 3 tiers.
- **Animal Companion Bonds & Drift-Bottle Quests**
  - Feed the Orange Cat, Sika Deer, Red Fox, White Egret, Lotus Frog, and Fiddler Crab to deepen bonds and unlock real fishing buffs (guaranteed Fish King markings, calmer line tension, faster bites, and more).
  - Scoop floating glass drift bottles from the sea to complete island letters and earn rewards, automatically persisted to `localStorage`.
- **Day & Dusk Dynamic Lantern Lighting**
  - Toggle seamlessly between **Sunny Day** and **Dusk Lantern** mode: at twilight, the angler switches to carrying a hand-drawn glowing paper lantern that casts real-time warm radial light over nearby terrain and water while fireflies drift across the island.
- **Mobile-First Layout & Native-Feel Multi-Touch**
  - Purpose-built for both phones and desktops: midpoint-anchored two-finger pinch-to-zoom, single-finger drag panning, expanded touch hitboxes, notch safe-area insets, thumb-zone controls, and bottom-sheet modals.
- **Zero-Asset Procedural Web Audio Engine**
  - Lightweight Web Audio synthesizer generating crisp water ripples, cast swooshes, bite bells, animal calls, and catch fanfares with zero external audio files.

---

## Controls

| Action | Desktop (Mouse & Keyboard) | Mobile (Touch) |
| :--- | :--- | :--- |
| **Explore Island** | Click walkable land, or use `W` `A` `S` `D` / Arrow keys | Tap any land, path, or wooden bridge to walk there |
| **Pan & Zoom Camera** | Drag with left mouse button, scroll wheel to zoom, reset button | Single-finger drag to pan, two-finger pinch to zoom, right zoom rail |
| **Interact with Wildlife** | Click fish, animals, angler, drift bottles, or habitat pins | Tap creatures, bottles, or the scrollable bottom habitat dock |
| **Cast & Tension Reel** | Click bobber on bite, hold mouse button or `Space` to reel | Tap bottom-left quick Cast button; hold canvas or Reel button during fight |
| **Quick Shortcuts** | `P` / `Esc` to pause or close, `M` to toggle mute | One-tap top bar for Bottles, Field Guide, Dusk mode, Audio & Pause |

---

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) `>= 18.0.0`
- npm, pnpm, or bun

### Installation & Local Dev

```bash
# 1. Clone the repository
git clone https://github.com/lban2049/tide-isle-song.git
cd tide-isle-song

# 2. Install dependencies
npm install

# 3. Start the dev server (http://localhost:3000)
npm run dev
```

### Scripts & Testing

```bash
# TypeScript type-check
npm run lint

# Run all pure-logic unit tests (24 test cases)
npx tsx --test src/game/*.test.ts

# Build production bundle
npm run build

# Preview production build locally
npm run preview
```

> Tip: Append `?autostart=1` to the URL to skip the title screen and launch straight into gameplay.

---

## Architecture

The codebase strictly decouples the **60fps HTML5 Canvas simulation** from **React HUD components**. Pathfinding, fishing tension math, habitat ecology, lantern illumination, and multi-touch pinch geometry live in pure TypeScript modules covered by `node:test` unit suites, keeping frame pacing smooth without React re-render churn.

```text
tide-isle-song/
├── index.html                  # Mobile viewport-fit=cover & metadata setup
├── src/
│   ├── App.tsx                 # Main stage, responsive HUD, multi-touch & lifecycle
│   ├── index.css               # Tailwind v4 & warm parchment/timber surface tokens
│   ├── assets/images/          # Hand-drawn island diorama & transparent PNG sprites
│   ├── components/             # Responsive HUD cards & mobile bottom-sheet modals
│   │   ├── TitleOverlay.tsx
│   │   ├── HabitatCard.tsx
│   │   ├── SpeciesDetailCard.tsx
│   │   ├── FishingDuelPanel.tsx
│   │   ├── FieldGuideModal.tsx
│   │   ├── BottleQuestModal.tsx
│   │   ├── PauseModal.tsx
│   │   └── CreatureBadgeSvg.tsx
│   └── game/                   # Framework-agnostic simulation core & unit tests
│       ├── worldData.ts        # 5 habitat polygons, 10 fish species & 6 animals
│       ├── simulation.ts       # Main tick loop, camera projection, hit-testing & fishing
│       ├── canvasRenderer.ts   # 60fps 2.5D renderer, ripples, fishing line & dusk mask
│       ├── gameplay.ts         # Bait matching, Fish King rolls, tension duel & quests
│       ├── navigation.ts       # Walkable land geometry, bridge pathing & nearest shore
│       ├── lanternLighting.ts  # Dusk lantern anchor & warm radial illumination math
│       ├── touchGestures.ts    # Pinch-to-zoom solver, touch slop & portrait framing
│       ├── spriteStore.ts      # Sprite preloader & asset registry
│       ├── soundEngine.ts      # Procedural Web Audio synthesizer
│       └── *.test.ts           # Deterministic node:test unit suites
└── package.json
```

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Framework** | React 19 + TypeScript + Vite 8 |
| **Rendering** | Native HTML5 Canvas 2D (offscreen lighting mask + DPR scaling) |
| **Styling** | Tailwind CSS v4 + Lucide React Icons |
| **Audio** | Procedural Web Audio API (zero external audio dependencies) |
| **Testing** | Built-in Node.js `node:test` + `tsx` |
| **Persistence** | Automatic `localStorage` saves with backward-compatible migration |

---

## Contributing

Contributions, issues, and feature ideas are warmly welcomed—whether new fish species, seasonal weather effects, animal interactions, or accessibility enhancements:

1. Fork the repository and create a branch: `git checkout -b feat/your-feature`
2. Implement your changes and add unit tests in `src/game/*.test.ts` for new logic
3. Verify everything passes: `npm run lint && npx tsx --test src/game/*.test.ts && npm run build`
4. Open a Pull Request describing your changes clearly

---

## License

This project is open-sourced under the [MIT License](./LICENSE).
