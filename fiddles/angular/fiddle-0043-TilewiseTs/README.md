# Tilewise — Angular 19

A Scrabble × Wordle word game with a falling row ("Drop"), built from today's news. One secret 5-letter word hides in a rack of Scrabble tiles; build real words from the rack, get Wordle colours, and score Scrabble points on the premium squares (DL / TL / DW) of the row your word is in when you press PLAY. The row falls down the well, so a rich row is a prize you can wait for or miss. Each round opens on a news story: the sentence the word came from, with the word blanked.

The same game exists in four frameworks (React, Next.js, Vue 3, Angular 19). All four share one framework-free engine (`src/app/tilewise/`) and one stylesheet (`src/styles.css`), so the only thing that differs is how each framework **binds** to it.

**Binding here:** one `signal` is set from `engine.subscribe`; `computed()` signals read it first. Standalone component, `@for` / `@if` control flow, and a `@HostListener` for the keyboard.

## Play
Click the tiles (or type), press PLAY / Enter. Backspace undoes. HINT costs points.
`?tick=0` practice (the row never falls) · `?tick=1200` fastest · `?news=0` no news · `?news=1&seed=x` fixed puzzle with news.

## Run / test
```bash
npm install && npm start
npx playwright test     # 4 tests: play a word, keyboard, the row falls, news (mocked)
```
News comes from Wikipedia's "In the news" and "Current events" (no key). If it can't be reached the game falls back to its built-in word list.
