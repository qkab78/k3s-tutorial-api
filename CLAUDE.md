# CLAUDE.md

Guidance for Claude Code (claude.ai/code) when working in this repository.

## Project overview

`comics-timeline` is an **AdonisJS 6 + Inertia + React** application that
lets a user enter the title of a comic or manga and receive a chronological
timeline of all related works (prequels, sequels, side stories, spin-offs,
alternative versions, …). The data is sourced from the public
[Jikan API](https://docs.api.jikan.moe) (MyAnimeList mirror) — no API key is
required.

The repository is organised around the standard AdonisJS 6 conventions:

- Backend (TypeScript) lives in `app/`, `start/`, `config/`, `bin/`.
- Frontend (React 18 with Inertia) lives in `inertia/`.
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
2. The route either renders an Inertia page directly (`router.on('/').renderInertia('home')`)
   or delegates to `app/controllers/comics_controller.ts`.
3. The controller calls `JikanService` (`app/services/jikan_service.ts`),
   which talks to the public Jikan API via `fetch`.
4. The controller returns an Inertia response → the Edge layout
   (`resources/views/inertia_layout.edge`) injects the bundle produced by
   Vite (`inertia/app/app.tsx`), which mounts the React page from
   `inertia/pages/<component>.tsx`.

### Key files

- `app/services/jikan_service.ts` — search + timeline builder. The timeline
  follows MyAnimeList relations breadth-first, then sorts entries by their
  first publication date (entries without a date sink to the bottom).
- `app/controllers/comics_controller.ts` — three actions: `search`, `show`
  (timeline), and `suggest` (JSON autocomplete).
- `inertia/pages/home.tsx` — landing page with the search input.
- `inertia/pages/search.tsx` — search results grid.
- `inertia/pages/timeline.tsx` — chronology display with a vertical timeline.
- `inertia/components/layout.tsx` — shared header/footer.
- `inertia/css/app.css` — Tailwind entrypoint with a few reusable utility
  classes (`.btn-primary`, `.card`, `.timeline-line`).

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

## What this app deliberately does NOT do

- No persistent database. The Jikan API is queried on every request — caching
  is a future improvement.
- No authentication. Every visitor can search.
- No write operations on the catalogue. The app is read-only.

## Where to extend

- **Caching** — wrap `JikanService` calls with `@adonisjs/cache` or a simple
  in-memory map keyed by manga id. The service is the single integration
  point.
- **Comics support beyond manga** — the Jikan API only covers manga/anime.
  Plug an additional client (e.g. ComicVine) into `JikanService` (or a new
  service) and expose it from the controller.
- **SSR** — enable in `config/inertia.ts` and adjust `vite.config.ts`.
