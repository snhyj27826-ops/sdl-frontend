# sdl-frontend

The SDL website, https://sdl.org.mk. Angular 22 with Angular Material,
rendered on the server (Angular SSR). The content and forms come from
`sdl-backend` (`/api`). Staff edit the content in `sdl-admin`.

## Languages and addresses

Every page has an address per language: Macedonian (default) at
`/news`, Serbian at `/sr/news`, English at `/en/news`. The texts are in
`src/assets/i18n/mk.json`, `sr.json` and `en.json`. How the language
addresses, server rendering and search-engine tags work is described in
`docs/ssr.md`.

## What is where

| Folder | |
| --- | --- |
| `src/app/website/` | The pages: home, news, videos, documents, programs, about and officials, history, local branches, contact, volunteer, the membership application, privacy and terms. |
| `src/app/website/application/` | The membership application form. Typed Latin text gets a Cyrillic version for the PDF, which the applicant can correct. The municipality is chosen from the list of 80 municipalities. |
| `src/app/shared/utils/transliteration/` | Latin to Cyrillic conversion. Kept identical to the copy in `sdl-backend/src/common/transliteration/`; `diff -r` the two folders to check. |
| `src/app/dashboard/` | The older sign-in area for website accounts. Not rendered on the server. |
| `src/server.ts` | The Express server that renders pages and redirects to the visitor's language. |
| `src/environment.ts` | The API address: `http://localhost:3000` in development, the same site in production. |

## Development

```bash
npm install
npm start          # http://localhost:4200, using the API at http://localhost:3000/api
```

Run `sdl-backend` locally next to it. The dev server also renders on the
server, so code that touches `window`, `localStorage` and the like must run
in the browser only (see `docs/ssr.md`).

## Tests

```bash
npm test           # Karma, in Chrome
npm run test:ci    # a single headless run with coverage, as the deploy does
```

The deploy stops when a test fails or coverage drops below the thresholds
in `karma.conf.js`.

## Build and deploy

`npm run build` writes two folders:

- `dist/frontend/browser/`: the files for the browser.
- `dist/frontend/server/`: the page renderer.

On the server the renderer runs as the systemd unit `sdl-website` behind
nginx.

To deploy, load the commands from `sdl-backend/deploy-sdl.sh`, then run:

```bash
sdl-deploy-frontend   # tests, build, back up, upload, restart the renderer
sdl-deploy-dev        # the same build to https://internal-dev.sdl.org.mk
```

## More

- `docs/ssr.md`: server rendering and language addresses.
- `docs/member-biography-markdown.md`: turning officials' Word biographies into Markdown.
