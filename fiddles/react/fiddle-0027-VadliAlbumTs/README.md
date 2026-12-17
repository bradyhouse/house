fiddle-0027-VadliAlbumTs
======

### Title

Vadli in React


### Creation Date

12/16/2026


### Description

The Vadli photo-album control (a drifting, clickable, shareable cloud of photos with picks, a contact sheet and share links) used from React through `@hetalhouse/vadli-react`: a `<Vadli>` component and a `useVadli()` hook. The photos come from a JSON feed (`feed`): the same `photo-album.json` the ImageCloud fiddle draws, 203 pictures, so there is no Drive key to set up. A side panel shows how props map to the control: live options (title, view, footer) update it in place, a structural option (`maxTiles`) starts it over, a counter proves which is which, and a `ref` drives it (pick, open, clear).


### Tags

react, typescript, hooks, useEffect, useRef, forwardRef, useImperativeHandle, strictmode, wrapper, photo-album, json-feed, vadli


### Forked From

n/a


### Published Version Link

n/a

## What it shows

[Vadli](https://github.com/hetalhouse/vadli) is framework-free: `createVadli(element, options)` builds the whole control inside an element. A framework wrapper only has to own the lifecycle, and `@hetalhouse/vadli-react` does it in about 150 lines:

- **Create after mount, destroy on unmount.** Safe under `StrictMode` (this fiddle runs in it): the throwaway first mount builds nothing, so the control is created once.
- **A JSON feed as the photo source.** `feed="https://…/photo-album.json"` is all it takes: Vadli fetches the file (Media RSS as JSON, or a plain list) and resolves the relative picture addresses against it. No Drive key, no item-building code.
- **Live options vs structural options.** `header`, `title`, `footer` and `view` change the running control. Anything else (`feed`, `maxTiles`, `items`, `folders`, `apiKey`, ...) creates it again, so `items` is compared by reference: keep it stable with `useMemo`. The "Control created" counter on the page shows this.
- **Event callbacks never restart anything.** `onExpand`, `onSelectionChange`, ... always call your latest function.
- **A `ref` gives the running control** for the things you want to *do*: `ref.current?.select(id)`, `.expand(id)`, `.clearSelection()`.

```sh
npm install
npx playwright install   # once
npm run dev              # :5173
npm test                 # 4 checks (they fetch the feed and its pictures from bradyhouse.github.io, so they need a network)
```

## Where to read the code

| File | What's in it |
|---|---|
| `src/App.tsx` | The whole page: the `<Vadli>` element with its props, and the panel that changes them |
| `src/App.css` | The two-column layout |
| `tests/smoke.spec.ts` | Photos load from the feed, once, under StrictMode; live options don't restart; a structural option does; events and the ref |

## About the `vendor/` folder

`@hetalhouse/vadli` and `@hetalhouse/vadli-react` are not on npm yet, so `package.json` points at the two packed tarballs in `vendor/` (built from [hetalhouse/vadli](https://github.com/hetalhouse/vadli), `npm pack`). Once they are published, replace those two lines with `"@hetalhouse/vadli": "^0.1.0"` and `"@hetalhouse/vadli-react": "^0.1.0"` and delete `vendor/`. `fabric` is an optional peer of Vadli: it powers the picks editor (View picks); without it the picks view is a plain grid.
