fiddle-0026-CathodeGaugeTs
======

### Title

Cathode Gauge

### Creation Date

12/05/2026

### Description

A live, simulated long/short book drawn with Cathode's `drawGauge` inside React: a hero gauge with a margin meter, three per-book gauges, three themes, pause, a volatility knob and shock buttons. Needles glide with `requestAnimationFrame`; the feed is an external store read with `useSyncExternalStore`.

### Tags

react, hooks, useEffect, useSyncExternalStore, cleanup, requestAnimationFrame, canvas, cathode

### Forked From

fiddle-0025-CanvasGaugeTs

### Published Version Link

n/a

## What it shows

Cathode ([`@hetalhouse/cathode`](https://www.npmjs.com/package/@hetalhouse/cathode)) is a Vue + three.js CRT library, but its drawing code is framework-free. The `/core` entry exports `drawGauge(canvas, options)` with no Vue or three.js attached, so React can use the same gauge as the Vue component. **Cathode draws; React owns the lifecycle.**

```sh
npm install
npx playwright install   # once
npm run dev              # :5173      (?seed=7 changes the simulated market)
npm test                 # 10 checks
```

## Where to read the code

| File | What to look for |
|---|---|
| `src/CathodeGauge.tsx` | The wrapper. Backing store sized `CSS × devicePixelRatio` (retina). Needle position in a **`useRef`**, not state: it changes ~60×/s and must not re-render. A `requestAnimationFrame` glide that **stops** on arrival, and an effect that **returns a cleanup** cancelling the frame. Honours `prefers-reduced-motion`. `ResizeObserver` fills the container. |
| `src/feed.ts` + `src/useFeed.ts` | The data isn't React's: a timer owns it. A tiny store (`subscribe` + `getSnapshot`, a **new immutable snapshot** per tick) read with **`useSyncExternalStore`**. First subscriber starts the clock, last one stops it. Seeded PRNG, so a given `?seed=` always tells the same story. |
| `src/useMedia.ts` | `matchMedia` as another external store; the hero canvas is taller on phones because the chips wrap. |
| `src/App.tsx` | Everything *derived* is computed during render, never stored: the stance (`NET LONG` / `NET SHORT` / `FLAT`), margin tone, caption, chips. The only `useState` is the theme. |
| `tests/smoke.spec.ts` | What "working" means: all four gauges paint, retina backing store is 2×, the feed ticks, **pause really freezes it**, themes change pixels, the glide moves and then **stops asking for frames**, and interrupting a glide leaves **one** loop (checked via `data-shown`, the ref exposed for the purpose). |

## Notes on the tests

The glide tests were mutation-checked: deleting the effect's cleanup makes *interrupting a glide* go red (the abandoned loop keeps tugging the needle back, so it never reaches the target), and removing the stop condition makes *the loop STOPS* go red. A first version of the interrupt test passed without the cleanup (two competing loops settle into a steady wobble that looks stable in pixels), which is why the needle position is asserted instead.

## History

This fiddle began as rung 2 of a guided exercise (a stub `CathodeGauge.tsx` to write, with the same steps as tests). It is now the finished reference; `fiddle-0025-CanvasGaugeTs` remains the hand-drawn, canvas-only version.
