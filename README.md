# Comics Timeline

An AdonisJS 7 + Inertia v2 + React 19 application that lets you search for a
manga or a Western comic by title and visualise the chronology of its related
series (prequels, sequels, side stories, spin-offs, alternative versions, …).

Two data sources are supported out of the box:

- **Manga** — powered by the public [Jikan API](https://docs.api.jikan.moe)
  (MyAnimeList mirror). No API key required.
- **Comics** — powered by the [Metron API](https://metron.cloud/) for Western
  comics (Marvel, DC, Image, …). Requires a free Metron account.

## Features

- **Dual source toggle** — switch between Manga and Comics on the home page.
- **Search by title** — fuzzy search across MyAnimeList's manga catalogue or
  Metron's comic database.
- **Chronology view** — every related series (prequel, sequel, side story,
  spin-off, alternative version, …) is fetched and sorted by publication date.
- **Per-entry metadata** — number of volumes/chapters, publishing status,
  synopsis, cover art, and a link to the original source page.
- **Prefetch on hover** — Inertia v2 `<Link prefetch>` pre-fetches timeline
  data when hovering a search result for near-instant navigation.
- **Server-side caching** — all API responses are cached for 30 minutes via
  `@adonisjs/cache` (bentocache memory driver).
- **Metron best practices** — rate limit tracking, `If-Modified-Since` /
  304 conditional requests, exponential backoff on 5xx, no retry on 4xx.
- **Tailwind-powered design** with a dark, comics-inspired palette.

## Tech stack

| Layer        | Technology                              |
| ------------ | --------------------------------------- |
| HTTP server  | AdonisJS 7                              |
| View bridge  | `@adonisjs/inertia` 4                  |
| Frontend     | React 19 + Inertia.js 2                |
| Bundler      | Vite 7                                  |
| Styling      | Tailwind CSS 3                          |
| Caching      | `@adonisjs/cache` (bentocache, memory)  |
| Data sources | Jikan API v4, Metron API                |
| Tests        | Japa 3 + `@japa/assert`                 |

## Project layout

```
app/
  controllers/comics_controller.ts   # Search / show / suggest endpoints
  services/jikan_service.ts          # Jikan API client (manga) + timeline builder
  services/metron_service.ts         # Metron API client (comics) + timeline builder
  middleware/inertia_middleware.ts    # Inertia middleware (extends BaseInertiaMiddleware)
  middleware/container_bindings_middleware.ts
  exceptions/handler.ts              # Global exception handler
config/                              # AdonisJS configuration (cache, inertia, encryption, …)
inertia/
  app/app.tsx                        # Inertia + React entrypoint
  app/ssr.tsx                        # Optional server-side render entry
  components/layout.tsx              # Shared layout (header/footer)
  pages/home.tsx                     # Landing page with manga/comics toggle
  pages/search.tsx                   # Search results grid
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

# 3. (Optional) Add Metron credentials for Western comics support
#    Create a free account at https://metron.cloud/ then add to .env:
#    METRON_USERNAME=your_username
#    METRON_PASSWORD=your_password

# 4. Run the dev server (Vite + AdonisJS HMR)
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

### Manga (Jikan)

When you open a series, the backend calls `JikanService.getTimeline(id)` which:

1. Fetches the full record of the requested series (`/manga/:id/full`).
2. Walks the MyAnimeList relations graph breadth-first (batches of 3 via
   `Promise.allSettled`), keeping only manga relations: `Prequel`, `Sequel`,
   `Side Story`, `Parent Story`, `Spin-Off`, `Alternative Version`,
   `Alternative Setting`, `Other`.
3. Fetches each related series' details for publication dates, volume counts
   and synopses.
4. Sorts entries by first publication date ascending (entries without a date
   are pushed to the bottom).

### Comics (Metron)

`MetronService.getTimeline(id)` follows a similar approach:

1. Fetches the series detail from `/series/:id/`.
2. Walks the `associated` series graph breadth-first (batches of 2).
3. Fetches cover images from the first issue of each series
   (`/issue/?series_id=X&ordering=cover_date`).
4. Sorts by `year_began` ascending.

All API responses (search, timeline, suggest) are cached for 30 minutes via
`@adonisjs/cache`. Errors on individual related entries are swallowed so a
partial timeline still renders.

## Endpoints

| Method | Path                    | Description                                   |
| ------ | ----------------------- | --------------------------------------------- |
| GET    | `/`                     | Inertia home page with manga/comics toggle.   |
| GET    | `/search?q=&source=`    | Inertia search results page.                  |
| GET    | `/series/:id?source=`   | Inertia chronology page for a given series.   |
| GET    | `/api/series/suggest`   | JSON autocomplete endpoint (top 6 hits).      |

The `source` parameter is either `manga` (default, Jikan) or `comics` (Metron).

## Environment variables

| Variable             | Required | Description                                          |
| -------------------- | -------- | ---------------------------------------------------- |
| `APP_KEY`            | Yes      | Encryption key. Generate with `node ace generate:key` |
| `PORT`               | Yes      | Server port (default: 3333)                          |
| `HOST`               | Yes      | Server host (default: localhost)                     |
| `NODE_ENV`           | Yes      | `development`, `production`, or `test`               |
| `SESSION_DRIVER`     | Yes      | `cookie`                                             |
| `JIKAN_API_BASE_URL` | No       | Defaults to `https://api.jikan.moe/v4`               |
| `METRON_USERNAME`    | No       | Required for comics source                           |
| `METRON_PASSWORD`    | No       | Required for comics source                           |

## Tests

`tests/unit/jikan_service.spec.ts` mocks `global.fetch` and verifies that
`search()` normalises entries and that `getTimeline()` orders related series by
publication date.

```bash
npm test
```

## License

MIT
