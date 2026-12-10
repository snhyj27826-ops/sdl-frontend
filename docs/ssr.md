# Server rendering and language addresses

## Addresses

Each page has one address per language:

| Language | Address |
| --- | --- |
| Macedonian (default) | `https://sdl.org.mk/news` |
| Serbian | `https://sdl.org.mk/sr/news` |
| English | `https://sdl.org.mk/en/news` |

The language comes from the address alone (`src/app/language.ts`). The app
runs with `APP_BASE_HREF` set to `/sr/` or `/en/`, so router links and
`router.navigate` stay unprefixed in the code and still get the prefix. The
`<base href="/">` in `index.html` is unchanged, so `assets/…` keeps working.

The flags in the header are plain links to the same page in another language
(a full page load), which search engines can follow. Clicking one also stores
the choice in the `sdl_lang` cookie. When someone with `sdl_lang=sr` or `en`
opens an unprefixed address, `server.ts` redirects them (302) to their
language. `/mk/…` redirects (301) to the unprefixed address.

Every page names its translations (`<link rel="alternate" hreflang>`, with
Macedonian as `x-default`) and its canonical address (`PageMetaService`).
The sitemap from sdl-backend lists all three versions of each page.

## Server rendering

`npm run build` builds two outputs:

- `dist/frontend/browser/`: the files for the browser. The app shell is
  `index.csr.html` (there is no `index.html` any more).
- `dist/frontend/server/server.mjs`: an Express server (`src/server.ts`) that
  renders each page with Angular. It is self-contained: it needs Node, not
  `node_modules`.

On the server it runs as the `sdl-website` systemd unit
(`sdl-backend/deploy/website/sdl-website.service`) on `127.0.0.1:4000`.
nginx (`sdl-backend/deploy/nginx/frontend`) serves the static files itself
and sends page requests to it. If the renderer is down, nginx serves
`index.csr.html` and the browser renders the page, as before.

`sdl-deploy-frontend` uploads both folders and restarts `sdl-website`.
Logs: `sdl-logs` (`journalctl -u sdl-website`).

Settings (environment):

| Variable | Default | |
| --- | --- | --- |
| `PORT` | `4000` | |
| `HOST` | `127.0.0.1` | |
| `SDL_API_ORIGIN` | `http://127.0.0.1:3000` | where the renderer calls `/api` |

### What the renderer does differently

- `/api` calls go straight to sdl-backend (`ServerApiBackend` in
  `app.config.server.ts`). Their answers travel to the browser inside the
  page (HTTP transfer cache, POST reads included), so the browser does not
  call the API again and reuses the rendered page (hydration).
- Translations are bundled into the server build (`ServerTranslateLoader`).
- A page that does not exist answers 404 (`PageMetaService.markNotFound`).
- `/dashboard/**` is not rendered on the server (`app.routes.server.ts`).

Code that touches browser-only things (`window`, `localStorage`,
`IntersectionObserver`, `<canvas>`, Swiper) must run in `afterNextRender` or
check `isPlatformBrowser` first.

## Run locally

```bash
npm run build
PORT=4100 SDL_API_ORIGIN=https://sdl.org.mk node dist/frontend/server/server.mjs
# open http://localhost:4100/sr/news
```

`npm start` (the dev server) also renders on the server.
