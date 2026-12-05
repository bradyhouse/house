fiddle-0025-CanvasGaugeTs
======

### Title

Canvas Gauge

### Creation Date

12/05/2026

### Description

Rung 1 of the React-on-Cathode ladder: a plain Canvas 2D gauge as a React component — refs, effects and a prop-driven redraw. No Cathode yet; this is the skeleton the Cathode wrapper will reuse. **Exercise:** `src/Gauge.tsx` is a stub for you to write; `npm test` defines done.

### Tags

react, hooks, useRef, useEffect, canvas, cathode-ladder

### Forked From

n/a

### Published Version Link

n/a

## The exercise

`App.tsx` is finished: a slider owns `value` and passes it **down** as a prop. You write `Gauge.tsx`.

```sh
npm install
npx playwright install   # once
npm run dev              # :5173
npm test                 # red → green as you finish each step
```

### Steps

1. **Draw once.** In the `useEffect`, draw a dial: a dim background arc and a bright arc/needle for `value`.
   - `ctx.arc(cx, cy, r, start, end)`; a speedometer sweeps `0.75π → 2.25π`.
   - Angle for a value: `start + (value / 100) * (end - start)`.
2. **Follow the prop.** Add `value` to the effect's dependency array and **clear the canvas first** (`ctx.clearRect`), otherwise old frames smear. Why does the empty `[]` array stop redrawing?
3. **Crisp on retina.** Multiply the canvas's `width`/`height` by `window.devicePixelRatio`, keep its CSS size at `SIZE`, and `ctx.scale(dpr, dpr)`. (Careful: scaling again on every redraw compounds — reset with `ctx.setTransform` first.)

### Questions to answer in your own words (add to this README when done)

- Why is the canvas touched in `useEffect` and not during render?
- What does the effect's cleanup function do, and why does this gauge not need one yet? (Next rung does.)
- What is the difference between `useRef` and `useState` for the canvas element?

### Why this fiddle exists

The Vue `CathodeGauge` is `CathodeGauge.vue` (lifecycle + reactivity) around a framework-free `drawGauge()`. The React version is the same idea: a component around a draw function. This fiddle builds the component half by hand so the Cathode wrapper (next rung) is no surprise.
