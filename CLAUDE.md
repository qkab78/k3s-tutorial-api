# CLAUDE.md

Guidance for Claude Code (claude.ai/code) when working in this repository.

## Project overview

`comics-timeline` is an **AdonisJS 7 + Inertia 2 + React 19** application that
lets a user enter the title of a comic or manga and receive a chronological
timeline of all related series (prequels, sequels, side stories, spin-offs,
alternative versions, …).

Two data sources are supported:

- **Manga** — the public [Jikan API](https://docs.api.jikan.moe) (MyAnimeList
  mirror). No API key required.
- **Comics** — the [Metron API](https://metron.cloud/) for Western comics
  (Marvel, DC, Image, …). Requires a free account (HTTP Basic Auth).

The repository is organised around the standard AdonisJS 7 conventions:

- Backend (TypeScript) lives in `app/`, `start/`, `config/`, `bin/`.
- Frontend (React 19 with Inertia v2) lives in `inertia/`.
- The Edge layout that bootstraps Inertia is at
  `resources/views/inertia_layout.edge`.

## Useful commands

| Command             | Purpose                                                       |
| ------------------- | ------------------------------------------------------------- |
| `npm run dev`       | Start the AdonisJS dev server with Vite + HMR.                |
| `npm run build`     | Produce a production build under `build/`.                    |
| `npm start`         | Run the production build (after `npm run build`).             |
| `npm test`          | Run the Japa test suite (unit + functional).                  |
| `npm run lint`      | ESLint via the AdonisJS shared config.                        |
| `npm run typecheck` | `tsc --noEmit` for the whole project.                         |
| `node ace ...`      | AdonisJS CLI (e.g. `node ace generate:key`).                  |

`APP_KEY` is required — generate one with `node ace generate:key` after
copying `.env.example` to `.env`.

## Architecture cheatsheet

### Request flow

1. The browser hits a route registered in `start/routes.ts`.
2. The route either renders an Inertia page directly
   (`router.on('/').renderInertia('home', {})`) or delegates to
   `app/controllers/comics_controller.ts`.
3. The controller resolves the `source` parameter (`manga` or `comics`) and
   calls the appropriate service (`JikanService` or `MetronService`). Results
   are cached for 30 minutes via `@adonisjs/cache`.
4. The controller returns an Inertia response → the Edge layout
   (`resources/views/inertia_layout.edge`) injects the bundle produced by
   Vite (`inertia/app/app.tsx`), which mounts the React page from
   `inertia/pages/<component>.tsx`.

### Key files

- `app/services/jikan_service.ts` — manga search + timeline builder. The
  timeline follows MyAnimeList relations breadth-first (batch of 3), then
  sorts entries by their first publication date.
- `app/services/metron_service.ts` — comics search + timeline builder.
  Implements Metron best practices: HTTP Basic Auth, `User-Agent` header,
  rate limit tracking (`X-RateLimit-*` headers), `If-Modified-Since` / 304
  caching, exponential backoff on 5xx, no retry on 4xx. Fetches cover
  images from the first issue of each series.
- `app/controllers/comics_controller.ts` — three actions: `search`, `show`
  (timeline), and `suggest` (JSON autocomplete). Uses singleton services and
  `@adonisjs/cache` (`cache.getOrSet()`) with 30 min TTL.
- `app/middleware/inertia_middleware.ts` — concrete Inertia middleware
  (extends `BaseInertiaMiddleware` from `@adonisjs/inertia` v4).
- `config/cache.ts` — in-memory cache driver via bentocache.
- `inertia/pages/home.tsx` — landing page with manga/comics toggle and
  search input.
- `inertia/pages/search.tsx` — search results grid with Inertia v2
  `<Link prefetch cacheFor="30m">` for instant timeline navigation.
- `inertia/pages/timeline.tsx` — chronology display with a vertical timeline.
- `inertia/components/layout.tsx` — shared header/footer.
- `inertia/css/app.css` — Tailwind entrypoint with reusable utility classes
  (`.btn-primary`, `.card`, `.timeline-line`).

### TypeScript path aliases

The package's `imports` map exposes:

- `#controllers/*` → `app/controllers/*`
- `#services/*` → `app/services/*`
- `#middleware/*` → `app/middleware/*`
- `#exceptions/*` → `app/exceptions/*`
- `#start/*` → `start/*`
- `#config/*` → `config/*`

Use those instead of relative paths inside the AdonisJS code.

### Environment variables

Validated in `start/env.ts`:

- `NODE_ENV`, `PORT`, `HOST`, `LOG_LEVEL`, `APP_KEY`, `SESSION_DRIVER`
- `JIKAN_API_BASE_URL` (optional) — defaults to `https://api.jikan.moe/v4`.
- `METRON_USERNAME` (optional) — Metron account username.
- `METRON_PASSWORD` (optional) — Metron account password.

Both Metron variables are required when using the comics source.

## Conventions to follow when editing

- **No premature abstractions.** Three similar lines beat a configurable
  helper. Don't add feature flags, fallbacks, or backwards-compat shims.
- **Comments only when "why" is non-obvious.** Don't restate what the code
  does; named identifiers should already make that clear.
- **Tests should mock `global.fetch`** when exercising `JikanService` so the
  suite stays offline (see `tests/unit/jikan_service.spec.ts`).
- **Server-side rendering is disabled by default** (`config/inertia.ts`).
  Flip `ssr.enabled` to `true` and wire `inertia/app/ssr.tsx` if/when SSR
  becomes a requirement.
- **Pages live under `inertia/pages/<name>.tsx`** and are referenced by name
  from `inertia.render('<name>')`. Nested folders work
  (`inertia.render('errors/not_found')`).
- **Metron API best practices** — follow the guidelines at
  https://metron-project.github.io/blog/api-best-practices. In particular:
  use list endpoints for discovery (not detail), respect rate limit headers,
  use `If-Modified-Since` for conditional requests, retry only on 429/5xx.

## What this app deliberately does NOT do

- No persistent database. Responses are cached in memory for 30 minutes via
  `@adonisjs/cache` (bentocache memory driver).
- No authentication. Every visitor can search.
- No write operations on the catalogue. The app is read-only.

## Where to extend

- **Persistent cache** — swap the memory driver in `config/cache.ts` for
  Redis or file to survive restarts.
- **Additional comics sources** — create a new service implementing `search`
  and `getTimeline`, add it to the controller's `getService` switch.
- **SSR** — enable in `config/inertia.ts` and adjust `vite.config.ts`.
