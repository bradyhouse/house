fiddle-0026-CathodeGaugeTs
======

### Title

Cathode Gauge

### Creation Date

12/05/2026

### Description

Rung 2 of the React-on-Cathode ladder: wrap Cathode's framework-free `drawGauge` (from `@hetalhouse/cathode/core`) in a React component, then animate the needle with `requestAnimationFrame` and effect cleanup. **Exercise:** `src/CathodeGauge.tsx` is a stub for you to write; `npm test` defines done.

### Tags

react, hooks, useEffect, cleanup, requestAnimationFrame, canvas, cathode, cathode-ladder

### Forked From

fiddle-0025-CanvasGaugeTs

### Published Version Link

n/a

## The exercise

In 0025 you wrote the drawing yourself. Here Cathode does the drawing — you write the **React half**: the component around it. (That is exactly how the Vue `CathodeGauge.vue` is built: lifecycle around a pure `drawGauge()`.)

`App.tsx` is finished (slider + jump buttons own `value`). You write `CathodeGauge.tsx`.

```sh
npm install              # needs @hetalhouse/cathode >= 0.26.0 (the /core entry)
npx playwright install   # once
npm run dev              # :5173
npm test                 # red → green as you finish each step
```

### Steps

1. **Call `drawGauge` once.** Size the backing store for retina (`width = 360 × dpr`, as in 0025), then call
   `drawGauge(canvas, {...})` — the commented call in the stub lists every option. Read what each means in
   [`CanvasGauge.ts`](https://github.com/hetalhouse/cathode/blob/main/src/CanvasGauge.ts) (`GaugeDrawOpts`).
   `shown` is where the needle **is**; `value` is where it is **going**. For now they're equal.
2. **Follow the prop.** Make the effect re-run when `value` changes. Derive `readout` (`"+40"`) and `stance`
   (`NET LONG` / `NET SHORT` / `FLAT`) from the sign. Why is `stance` a derived value rather than `useState`?
3. **Glide.** Hold the needle's current position somewhere that **does not trigger a re-render** (`useRef`!),
   and each animation frame move it a fraction toward `value` (ease-out: `shown += (value - shown) * 0.2`),
   calling `drawGauge` each frame. Then:
   - **Stop** when it's within a hair of the target (`Math.abs(value - shown) < 0.1` → snap to `value`, redraw, stop requesting frames). `step 3b` checks you don't loop forever.
   - **Clean up.** Return a function from the effect that calls `cancelAnimationFrame`. `step 3c` interrupts a glide
     mid-flight — without cleanup two loops fight over the needle.

> Heads-up: `step 3b` and `step 3c` pass on the empty stub (nothing animates, so nothing loops). They only
> mean something once `step 3` is green — re-run all of them at the end.

### Questions to answer in your own words (add to this README when done)

- Why is the needle position a `useRef` and not `useState`? What would happen to the frame rate with `useState`?
- When exactly does React run the effect's cleanup function? Name two moments.
- Why must the effect's dependency array include `value`, and what stale-closure bug appears if it doesn't?
- `@hetalhouse/cathode/core` doesn't import Vue. Why does that matter for using it from React?

### Where this goes next

Rung 3 feeds a **stream** (simulated ticks) into `CathodeLog` / candle surfaces: external data → state → canvas, with `useSyncExternalStore` or a reducer.
