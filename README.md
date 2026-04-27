# Comics Timeline

A small AdonisJS 6 + Inertia + React application that lets you search for a
comic or manga by title and visualise the chronology of its volumes, sequels,
prequels and side stories.

The chronology is built on top of the public [Jikan API](https://docs.api.jikan.moe)
(MyAnimeList mirror) — no API key required.

## Features

- **Search by title** — fuzzy search across MyAnimeList's manga catalogue.
- **Chronology view** — every related work (prequel, sequel, side story, spin-off,
  alternative version, …) is fetched and sorted by first publication date.
- **Per-entry metadata** — number of volumes/chapters, publishing status,
  synopsis, cover art, and a link to the original MyAnimeList page.
- **Inertia.js + React UI** — single-page feel without giving up server-side
  routing/controllers.
- **Tailwind-powered design** with a dark, comics-inspired palette.

## Tech stack

| Layer        | Technology                    |
| ------------ | ----------------------------- |
| HTTP server  | AdonisJS 6                    |
| View bridge  | `@adonisjs/inertia`           |
| Frontend     | React 18 + Inertia.js         |
| Bundler      | Vite 5                        |
| Styling      | Tailwind CSS 3                |
| Data source  | Jikan API v4 (public)         |
| Tests        | Japa 3 + `@japa/assert`       |

## Project layout

```
app/
  controllers/comics_controller.ts   # Search / show / suggest endpoints
  services/jikan_service.ts          # Public Jikan API client + timeline builder
  middleware/                        # HTTP middleware
  exceptions/                        # Global exception handler
config/                              # AdonisJS configuration files (http, vite, inertia, …)
inertia/
  app/app.tsx                        # Inertia + React entrypoint
  app/ssr.tsx                        # Optional server-side render entry
  components/layout.tsx              # Shared layout
  pages/home.tsx                     # Landing page with search bar
  pages/search.tsx                   # Search results
  pages/timeline.tsx                 # Chronology view
  pages/errors/                      # 404 / 500 pages
  css/app.css                        # Tailwind entrypoint
resources/views/inertia_layout.edge  # Root Edge template used by Inertia
start/
  routes.ts                          # HTTP routes
  kernel.ts                          # Server / router middleware stack
  env.ts                             # Validated environment variables
tests/
  unit/jikan_service.spec.ts         # Service unit tests with mocked fetch
```

## Getting started

```bash
# 1. Install dependencies
npm install

# 2. Copy the environment template and generate an APP_KEY
cp .env.example .env
node ace generate:key   # writes APP_KEY into .env

# 3. Run the dev server (Vite + AdonisJS HMR)
npm run dev
```

The app is now available on http://localhost:3333.

### Useful scripts

| Script              | Description                                      |
| ------------------- | ------------------------------------------------ |
| `npm run dev`       | Start AdonisJS in HMR mode (server + Vite).      |
| `npm run build`     | Build the production bundle into `build/`.       |
| `npm start`         | Run the production build (after `npm run build`).|
| `npm test`          | Run the Japa test suite.                         |
| `npm run lint`      | Run ESLint.                                      |
| `npm run typecheck` | Run TypeScript in `--noEmit` mode.               |

## How the chronology is built

When you open a work, the backend calls `JikanService.getTimeline(id)` which:

1. Fetches the full record of the requested work (`/manga/:id/full`).
2. Walks the MyAnimeList relations graph, keeping only manga relations of the
   following types: `Prequel`, `Sequel`, `Side Story`, `Parent Story`,
   `Spin-Off`, `Alternative Version`, `Alternative Setting`, `Other`.
3. Fetches each related work's details so we have publication dates, volume
   counts and synopses.
4. Sorts the resulting entries by first publication date ascending (works
   without a date are pushed to the bottom).

Errors on a single related entry are swallowed so a partial timeline still
renders.

## Endpoints

| Method | Path                  | Description                                |
| ------ | --------------------- | ------------------------------------------ |
| GET    | `/`                   | Inertia home page with the search form.    |
| GET    | `/search?q=<title>`   | Inertia search results page.               |
| GET    | `/works/:id`          | Inertia chronology page for a given work.  |
| GET    | `/api/works/suggest`  | JSON autocomplete endpoint (top 6 hits).   |

## Tests

`tests/unit/jikan_service.spec.ts` mocks `global.fetch` and verifies that
`search()` normalises entries and that `getTimeline()` orders related works by
publication date.

```bash
npm test
```

## License

MIT
