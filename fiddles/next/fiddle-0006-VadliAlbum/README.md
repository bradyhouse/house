fiddle-0006-VadliAlbum
======

### Title

Vadli in Next.js


### Creation Date

12/16/2026


### Description

The Vadli photo-album control (a drifting, clickable, shareable cloud of photos with picks, a contact sheet and share links) in a Next.js App Router page, through `@hetalhouse/vadli-react`. A Server Component fetches the photos at build time with `fetchFeed` (the same `photo-album.json` the ImageCloud fiddle draws, 203 pictures) and hands them, as plain JSON props, to a `'use client'` component that owns the control. The server's HTML is only an empty box plus the number of photos it fetched: the control starts in the browser after hydration, and a test proves it by fetching the raw HTML.


### Tags

next, nextjs, app-router, server-components, client-components, use-client, hydration, static-export, ssr, wrapper, photo-album, json-feed, vadli


### Forked From

n/a


### Published Version Link

n/a

## What it shows

Vadli is framework-free and builds its whole UI in the DOM, animating every frame, so in Next.js it can only live in a **Client Component**. The App Router makes the split explicit:

- **`src/app/page.tsx` is a Server Component.** It runs on the server (here at build time, because the fiddle is a static export) and fetches the photos with `fetchFeed()` from `@hetalhouse/vadli`, a plain function that works on the server: it reads the JSON feed and returns ready-made items. It passes plain JSON to the client component: no functions can cross the boundary.
- **`src/app/album.tsx` is `'use client'`.** It renders `<Vadli>` with its callbacks, and the panel that changes its props and drives it through a `ref`.
- **`src/app/layout.tsx` imports the stylesheet once**: `import '@hetalhouse/vadli/style'`.
- **The server renders an empty box.** `@hetalhouse/vadli-react` renders only a `<div>` on the server and creates the control in an effect, so there is no hydration mismatch. `tests/smoke.spec.ts` fetches the raw HTML and checks there is no `vadli-tile` in it, then checks the tiles after hydration.

One Next-specific trap the fiddle avoids: `@hetalhouse/vadli-react` is a client module, so **everything it exports is client-only**, including plain helpers. That is why `fetchFeed` is imported from `@hetalhouse/vadli` (not marked `'use client'`), where a Server Component can call it.

```sh
npm install
npx playwright install   # once
npm run dev -- --port 5173
npm test                 # 4 checks (they fetch the feed and its pictures from bradyhouse.github.io, so they need a network)
```

## Where to read the code

| File | What's in it |
|---|---|
| `src/app/page.tsx` | The Server Component: fetches the JSON feed |
| `src/app/album.tsx` | The Client Component: `<Vadli>`, its callbacks and the panel |
| `src/app/layout.tsx` | The Vadli stylesheet import |
| `tests/smoke.spec.ts` | The server fetches the feed and sends an empty box; hydration starts the control; live option; a structural option; events and the ref |

## About the `vendor/` folder

`@hetalhouse/vadli` and `@hetalhouse/vadli-react` are not on npm yet, so `package.json` points at the two packed tarballs in `vendor/` (built from [hetalhouse/vadli](https://github.com/hetalhouse/vadli), `npm pack`). Once they are published, replace those two lines with `"@hetalhouse/vadli": "^0.1.0"` and `"@hetalhouse/vadli-react": "^0.1.0"` and delete `vendor/`. `fabric` is an optional peer of Vadli: it powers the picks editor (View picks); without it the picks view is a plain grid.
