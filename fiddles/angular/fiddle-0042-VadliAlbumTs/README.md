fiddle-0042-VadliAlbumTs
======

### Title

Vadli in Angular


### Creation Date

12/16/2026


### Description

The Vadli photo-album control (a drifting, clickable, shareable cloud of photos with picks, a contact sheet and share links) used from Angular through `@hetalhouse/vadli-angular`: a standalone `<vadli>` component with signal inputs and outputs. The photos come from a JSON feed (`feed`): the same `photo-album.json` the ImageCloud fiddle draws, 203 pictures, so there is no Drive key to set up. A side panel shows how inputs map to the control: live inputs (title, view, footer) update it in place, a structural input (`maxTiles`) starts it over, a counter proves which is which, and a `viewChild` drives it (pick, open, clear). The control animates every frame, so it runs outside Angular's zone and its outputs come back into it.


### Tags

angular, typescript, standalone-components, signals, computed, viewchild, input, output, ngzone, onpush, wrapper, photo-album, json-feed, vadli


### Forked From

n/a


### Published Version Link

n/a

## What it shows

[Vadli](https://github.com/hetalhouse/vadli) is framework-free: `createVadli(element, options)` builds the whole control inside an element. `@hetalhouse/vadli-angular` is a thin standalone component around that:

- **A JSON feed as the photo source.** `options` carries `feed: 'https://…/photo-album.json'`: Vadli fetches the file and resolves the relative picture addresses against it.
- **Signal inputs.** `options` takes everything `createVadli` does; `header`, `title`, `footer` and `view` are the *live* inputs: they change the running control with no restart. Any other change to `options` creates it again, so keep it stable. Here `options` is a `computed()` signal, which keeps its identity until `maxTiles` changes. The "Control created" counter shows this.
- **Outputs.** `(ready)`, `(expand)`, `(collapse)`, `(selectionChange)`, `(loadError)`. The page is `OnPush` and still re-renders when they fire, because the component brings each event back into Angular's zone.
- **Outside the zone.** The control animates with `requestAnimationFrame`; creating it outside the zone means those frames don't trigger change detection.
- **`viewChild(VadliComponent)`** gives the component, and `.vadli()` on it the running control: `select(id)`, `expand(id)`, `clearSelection()`.
- **Server-side rendering safe.** The component creates the control in `afterNextRender`, which never runs on the server.

```sh
npm install
npx playwright install   # once
npm start -- --port 5173
npm test                 # 4 checks (they fetch the feed and its pictures from bradyhouse.github.io, so they need a network)
```

## Where to read the code

| File | What's in it |
|---|---|
| `src/app/app.component.html` | The `<vadli>` element with its inputs and outputs, and the panel that changes them |
| `src/app/app.component.ts` | The signals behind it: `computed` options, the live inputs, the outputs, `viewChild` |
| `src/styles.css` | `@import '@hetalhouse/vadli/style'` (Vadli's stylesheet, once) |
| `tests/smoke.spec.ts` | Photos load from the feed, once; live inputs don't restart; a structural input does; outputs and `vadli()` |

## About `dist/`

The gallery serves committed builds, like the other Angular fiddles, so `dist/` is checked in (`angular.json` builds it flat into `dist/`, and `fiddle publish` rewrites its `<base href>` for the gallery). Rebuild it with `npm run build` after changing the app.

## About the `vendor/` folder

`@hetalhouse/vadli` and `@hetalhouse/vadli-angular` are not on npm yet, so `package.json` points at the two packed tarballs in `vendor/` (built from [hetalhouse/vadli](https://github.com/hetalhouse/vadli): `npm pack` for the core, `npm pack` inside `packages/vadli-angular/dist` for the Angular package). Once they are published, replace those two lines with `"@hetalhouse/vadli": "^0.1.0"` and `"@hetalhouse/vadli-angular": "^0.1.0"` and delete `vendor/`. `fabric` is an optional peer of Vadli: it powers the picks editor (View picks); without it the picks view is a plain grid.
