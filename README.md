# Ubicasure

A location-based emergency service station finder for Guatemala. Users can view police and fire stations on an interactive Google Map, see station details (address, phone, hours, rating), and administrators can manage station data.

## Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 16 (App Router, static export), React 19, TypeScript, Tailwind CSS 4, shadcn/ui, `@vis.gl/react-google-maps` |
| Backend | Node.js 22+, Express 4, MongoDB (Mongoose 6) |
| Auth | JWT (jsonwebtoken) + bcryptjs |
| Database | MongoDB (Atlas or local via Docker) |
| Hosting | Firebase Hosting (frontend), Render (backend) |
| Package manager | pnpm (workspace monorepo) |

## Project Structure

```
ubicasure/
├── back/                  # Express REST API (port 3200)
│   ├── configs/           # App setup (CORS, helmet, rate-limit, routes) and MongoDB connection
│   ├── src/
│   │   ├── controllers/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/      # JWT auth + ensureAuth middleware
│   │   └── utils/
│   ├── .env.example       # Template for back/.env (gitignored)
│   ├── Dockerfile
│   └── index.js
├── front/                 # Next.js app (static export to front/out)
│   ├── app/               # Routes: (auth) and (dashboard) groups
│   ├── components/        # layout, map, stations, ui
│   ├── context/           # Auth context
│   ├── hooks/
│   ├── lib/               # API client, constants, types
│   ├── public/img/        # Map marker icons and photos
│   ├── firebase.json
│   └── next.config.ts
├── scripts/               # Dev tooling (auto-commit, auto-pr, auto-jira, dashboard)
├── .github/workflows/     # GitHub Actions CI/CD
├── .husky/                # Git hooks
├── docker-compose.yml     # Local dev (backend + MongoDB)
├── pnpm-workspace.yaml    # pnpm monorepo config
└── package.json           # Root scripts
```

## Prerequisites

- Node.js 22+
- pnpm 9 (`npm install -g pnpm@9`)
- MongoDB (Atlas, or local via Docker)
- Google Maps API key with Maps JavaScript API and Places API enabled

## Setup

**1. Clone and install dependencies**

```bash
git clone https://github.com/dquancruz/Ubicasure.git
cd Ubicasure
pnpm install
```

**2. Configure the backend**

```bash
cp back/.env.example back/.env
```

Fill in `back/.env`:

```
MONGO_URI=mongodb://localhost:27017/ubicasure
JWT_SECRET=your-secret-here
ADMIN_PASSWORD=your-admin-password
PORT=3200
```

On every start the backend creates or updates the `SuperAdmin` user with `ADMIN_PASSWORD`. Use at least 8 characters, or the login form will reject it.

**3. Configure the frontend**

Create `front/.env.local`:

```
NEXT_PUBLIC_API_URL=http://localhost:3200
NEXT_PUBLIC_MAPS_API_KEY=your-google-maps-api-key
```

`NEXT_PUBLIC_API_URL` defaults to `http://localhost:3200`. Both values are embedded in the build.

**4. Run in development**

From the repo root:

```bash
pnpm run dev          # Backend (3200) and frontend (4200) concurrently
pnpm run dev:back     # Backend only
pnpm run dev:front    # Frontend only
```

The frontend must run on port 4200: it is the only local origin allowed by the backend CORS settings.

## Docker (alternative local setup)

Starts the backend and a MongoDB instance together, so no local MongoDB installation is needed.

```bash
cp back/.env.example back/.env
# Set MONGO_URI=mongodb://mongodb:27017/ubicasure in back/.env
# and replace JWT_SECRET and ADMIN_PASSWORD
docker compose up
```

The frontend still runs separately (see step 4).

## API Endpoints

All station endpoints require an `Authorization: <token>` header (the raw token, without `Bearer`). Tokens expire after 24 hours.

### Auth (`/user`)

| Method | Path | Access | Description |
|---|---|---|---|
| POST | `/user/register` | Public | Register a new user |
| POST | `/user/login` | Public | Login, returns JWT (rate-limited) |

### Stations (`/station`)

| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/station/getStations` | Auth | All stations |
| GET | `/station/getPoliceStations` | Auth | Police stations |
| GET | `/station/getNationalStationsP` | Auth | National police |
| GET | `/station/getMunicipalStationsP` | Auth | Municipal police |
| GET | `/station/getFireStations` | Auth | Fire stations |
| GET | `/station/getMunicipalStationsF` | Auth | Municipal fire dept |
| GET | `/station/getVolunteerStationsF` | Auth | Volunteer fire dept |
| POST | `/station/createStation` | Admin | Create station |
| PUT | `/station/updateStation/:idS` | Admin | Update station |
| DELETE | `/station/deleteStation/:idS` | Admin | Delete station |

## Frontend Routes

| Path | Access | Description |
|---|---|---|
| `/` | Public | Home |
| `/login` | Public | Login |
| `/register` | Public | Registration |
| `/map` | Auth | Map with all stations |
| `/police/national` | Auth | National police |
| `/police/municipal` | Auth | Municipal police |
| `/police/all` | Auth | All police stations |
| `/fire/municipal` | Auth | Municipal fire dept |
| `/fire/volunteer` | Auth | Volunteer fire dept |
| `/fire/all` | Auth | All fire stations |

The session is kept in memory, so reloading the page logs you out.

## Roles

| Role | Capabilities |
|---|---|
| `CLIENT` | View stations and map |
| `ADMIN` | View + create, update, delete stations |

## Scripts

Run from the repo root:

| Command | Description |
|---|---|
| `pnpm run dev` | Start backend and frontend in development |
| `pnpm run dev:back` | Start the backend with nodemon |
| `pnpm run dev:front` | Start the Next.js dev server on port 4200 |
| `pnpm start` | Start the backend (production) |
| `pnpm run build` | Build the frontend into `front/out` |
| `pnpm run start:front` | Build the frontend and serve `front/out` on port 4200 |
| `pnpm run lint` | Run ESLint on the frontend (currently reports errors) |
| `pnpm run type-check` | TypeScript check on the frontend |
| `pnpm test` | Backend tests with `node --test` (no database needed) |

`build:all` builds the frontend, but the backend does not serve `front/out`. The `auto-commit`, `auto-pr`, `auto-jira` and `dashboard` scripts require `minimist`, which is not listed as a dependency.

## Deployment

Merging a pull request into `master` runs `.github/workflows/on-merge.yml`, which bumps the version, creates a GitHub release, and then deploys both apps. PRs that only change Markdown files are skipped.

### Backend (Render)

The workflow calls a Render deploy hook (secret `RENDER_DEPLOY_HOOK_URL`). The production frontend is built against `https://ubicasure.onrender.com`.

Set `MONGO_URI`, `JWT_SECRET` and `ADMIN_PASSWORD` in the Render dashboard.

### Frontend (Firebase Hosting)

Firebase project: `ubicasure-43ef4` (https://ubicasure-43ef4.web.app)

The workflow builds the static export and deploys `front/out`. It needs the `FIREBASE_TOKEN` and `NEXT_PUBLIC_MAPS_API_KEY` secrets.

To deploy manually:

```bash
NEXT_PUBLIC_API_URL=https://ubicasure.onrender.com pnpm --filter map run build  # also needs NEXT_PUBLIC_MAPS_API_KEY
cd front
firebase deploy --only hosting
```

## Geographic Constraint

New stations are restricted to the Guatemala City area (lat 14.53 to 14.68, lng -90.64 to -90.47). The station controller enforces this on creation, and coordinates cannot be edited afterwards.
