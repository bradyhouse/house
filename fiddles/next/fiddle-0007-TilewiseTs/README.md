# Tilewise · Drop — Next.js 16 (App Router, static export)

A Scrabble × Wordle word game on [cathode](https://www.npmjs.com/package/@hetalhouse/cathode)'s 3D stage: a phone-shaped panel floating over a synthwave grid. One secret 5-letter word hides in a rack of Scrabble tiles; build real words, get Wordle colours, and score Scrabble points on the premium squares (DL / TL / DW) of the row your word is in when you press PLAY. The row **falls** down a 9-row well, so a rich row is a prize you can wait for or miss, and each play joins a stack that leaves less room for the next. Every round opens on a **news story**: the sentence the word came from, with the word blanked.

The same game is in four frameworks (React, Next.js, Vue 3, Angular 19). The game, the 3D stage and the clock are one framework-free scene (`src/app/scene/`, entry `mount.ts`) that each framework simply **hosts**.

**Hosting here:** `page.tsx` is a server component that renders `Game.tsx`, a `'use client'` component. The scene module is imported **inside the effect**, so three.js and WebGL are never touched during the static prerender; one `useState` (`maxed`) hides the hint line while the panel is maximized.

## Play
START → read the story → PLAY. Tap tiles or type; Enter plays, Backspace undoes, ◀ ▶ change page, Esc restores the view, double-click the title bar (or the ▢ button) to maximize.
`?tick=0` practice (the row never falls) · `?tick=1200` fastest · `?news=0` no news · `?news=1&seed=x` fixed puzzle with news · `?skip=1` straight to the well.

## Run / test
```bash
npm install && npm run dev -- --port 5173
npx playwright test     # 6 tests drive the real 3D stage through its test hook (window.__tilewise)
```
Needs `@hetalhouse/cathode` ^0.27 (its Vue-free `/stage` entry, so no Vue is installed) and `three`. News comes from Wikipedia's "In the news" and "Current events" (no key); if it can't be reached the game falls back to its built-in word list.
