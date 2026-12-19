# Tilewise — Next.js 16 (App Router, static export)

A Scrabble × Wordle word game with a falling row ("Drop"), built from today's news. One secret 5-letter word hides in a rack of Scrabble tiles; build real words from the rack, get Wordle colours, and score Scrabble points on the premium squares (DL / TL / DW) of the row your word is in when you press PLAY. The row falls down the well, so a rich row is a prize you can wait for or miss. Each round opens on a news story: the sentence the word came from, with the word blanked.

The same game exists in four frameworks (React, Next.js, Vue 3, Angular 19). All four share one framework-free engine (`src/app/tilewise/`) and one stylesheet, so the only thing that differs is how each framework **binds** to it.

**Binding here:** `page.tsx` is a server component that renders `Game.tsx`, a `'use client'` component. The engine is built in an effect, never during the static prerender (otherwise `next build` would start the news fetch on the server); it then uses `useSyncExternalStore`.

## Play
Click the tiles (or type), press PLAY / Enter. Backspace undoes. HINT costs points.
`?tick=0` practice (the row never falls) · `?tick=1200` fastest · `?news=0` no news · `?news=1&seed=x` fixed puzzle with news.

## Run / test
```bash
npm install && npm run dev -- --port 5173
npx playwright test     # 4 tests: play a word, keyboard, the row falls, news (mocked)
```
News comes from Wikipedia's "In the news" and "Current events" (no key). If it can't be reached the game falls back to its built-in word list.
