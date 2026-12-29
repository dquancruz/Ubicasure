# CLAUDE.md — Ubicasure

## What This Project Is

Ubicasure is a full-stack monorepo — a Next.js 16 + React 19 app (`front/`, static export) backed by an Express + MongoDB REST API (`back/`). It lets users find and manage emergency service stations (police and fire) in Guatemala on an interactive Google Map.

## Running Locally

```bash
pnpm install
pnpm run dev   # Backend: http://localhost:3200, frontend: http://localhost:4200
```

Read `front/AGENTS.md` before writing frontend code.

## Architecture

```
back/
  index.js              — entry point: init Mongo, start server, seed admin
  configs/app.js        — Express setup (CORS, helmet, rate limit, routes)
  configs/mongoConfigs.js — Mongoose connection
  src/controllers/      — business logic (user, station)
  src/models/           — Mongoose schemas (user, station)
  src/routes/           — route definitions
  src/services/jwt.js   — token creation (jsonwebtoken)
  src/services/authenticated.js — ensureAuth middleware
  src/utils/validate.js — input validation helpers

front/
  app/                  — App Router pages: (auth) login/register, (dashboard) map/police/fire
  app/(dashboard)/layout.tsx — redirects to /login when not authenticated
  components/           — layout, map, stations, ui (shadcn)
  context/auth-context.tsx — token and user, in memory
  lib/api.ts            — backend API calls (fetch)
  lib/constants.ts      — station types, marker icons, map bounds
  lib/types.ts          — shared types
```

## Important Constraints

- **Geographic fence**: Stations are limited to Guatemala City, Guatemala (lat 14.53–14.68, lng -90.64 to -90.47). The backend enforces this in the station controller.
- **Roles**: `ADMIN` can create/update/delete stations; `CLIENT` can only view. Role is stored in the JWT payload.
- **Token handling**: The JWT and user are held in React context (memory only), so a page reload logs the user out.
- **Station immutability**: Once created, `user`, `address`, `lat`, `lng` cannot be updated — the controller explicitly blocks this in `updateStation`.

## Configuration

- Backend (`back/.env`): `MONGO_URI`, `JWT_SECRET`, `ADMIN_PASSWORD`, `PORT`.
- Frontend (`front/.env.local`): `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_MAPS_API_KEY`.

Never commit real secrets. Use `.env` files (gitignored).

## Deployment Status

Merging a PR into `master` releases and deploys (`.github/workflows/on-merge.yml`), except PRs that only change Markdown files:

- **Backend**: Render, via deploy hook (`https://ubicasure.onrender.com`).
- **Frontend**: Firebase Hosting (project: `ubicasure-43ef4`).

## Testing

The backend uses `node --test` (`pnpm test`). `back/test/auth-password.test.js` checks that neither the login token nor the login response includes the password; it needs no database. The frontend has no tests.

## Common Tasks

**Add a new station type**
1. Add it to `StationType` in `front/lib/types.ts`, and to `STATION_TYPES` and `MARKER_ICONS` in `front/lib/constants.ts`
2. Add a marker icon to `front/public/img/`
3. Add a route in `back/src/routes/station.routes.js` and a handler in the controller
4. Add a fetcher in `front/lib/api.ts` and a view in `front/components/map/map-page.tsx`
5. Add a page under `front/app/(dashboard)/` and a link in `front/components/layout/app-sidebar.tsx`

**Change geographic bounds**
Edit the lat/lng check in `createStation` (`back/src/controllers/station.controller.js`) and `GUATEMALA_CITY_BOUNDS` in `front/lib/constants.ts`. Both are hardcoded.

**Check the default admin credentials**
Set in `back/src/controllers/user.controller.js` inside `createAdmin()`. Username: `SuperAdmin`, password from `ADMIN_PASSWORD` (required; the user is updated on every start).
