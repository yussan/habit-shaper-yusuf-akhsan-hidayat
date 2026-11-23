# Habit Shaper

A lightweight web application for building positive habits, breaking negative ones, and tracking linked goals.

## About this project

Habit Shaper supports three core flows:

- **Build habits** — create a habit, mark daily completions, and see consecutive-day streaks plus weekly completion rates (including days missed).
- **Break habits** — track clean days (`Day 1`, `Day 2`, …) and reset the streak when a relapse is recorded.
- **Goals** — add, edit, and remove goals, each linked to a build or break habit.

This repository is being developed as a coding test for Datasaur.ai. The current code is a TypeScript `@fastify/react` starter scaffold: a single Fastify server that serves SSR pages, the REST API, and Vite-built assets. The habit features are planned in the documentation below and are not implemented yet.

See the [source requirements](docs/requirements.md) and [architecture](docs/architecture.md) for the full scope and design decisions.

## Prerequisites

- **Node.js** `^20.19.0` or `>=22.12.0` (developed on Node 22.13.1)
- **pnpm** 10 or later (`corepack enable` is the easiest way to install it)
- **Docker + Docker Compose** — required for the final containerized setup (planned; `compose.yml` is not added yet)

No local MySQL instance is needed for the current scaffold.

## Tech stack

| Layer | Technology |
| --- | --- |
| Language | TypeScript (strict), `.ts` / `.tsx` |
| Server | Fastify 5, `@fastify/vite` 10, `@fastify/react` 1 |
| Frontend | React 19, React Router 7, Vite 8 SSR |
| State | Valtio 2 |
| Head management | `@unhead/react` |
| Styling | Tailwind CSS 4, PostCSS |
| Database | MySQL 8 (planned) |
| Package manager | pnpm |

## How to run

Install dependencies once:

```bash
pnpm install
```

### Development

```bash
pnpm dev
```

The dev server starts at **http://localhost:3000** with Vite middleware and hot reload. TypeScript is executed directly with `tsx`; no separate compilation step is needed.

Type-check the project at any time:

```bash
pnpm typecheck
```

### Production build

```bash
pnpm build
```

This produces the client bundle and SSR server bundle under `client/dist/`.

### Run in production

Build first, then start:

```bash
pnpm build
pnpm start
```

`pnpm start` sets `NODE_ENV=production` and serves the built assets from `client/dist/` on **http://localhost:3000**.

### Containerized run (planned)

The requirements call for a single `docker compose up` from the repository root with automatic schema bootstrap. `compose.yml` has not been added yet; once it is, the exact commands will be documented here.

## Project structure

```
.
├── docs/                  # Requirements and planning documentation
├── client/                # Vite root: React pages, layouts, styles
│   ├── pages/             # File-based routes
│   ├── layouts/           # Shared layout
│   ├── components/        # Reusable UI (planned)
│   └── index.html         # SSR shell
├── types/                 # Ambient TypeScript declarations
├── server.ts              # Fastify entry point
├── vite.config.ts
├── tsconfig.json
└── package.json
```

Planned additions: `plugins/` (Fastify API), `domain/` (pure streak logic), `migrations/`, `compose.yml`, and `.env.example`.

## Documentation

- [Requirements (PDF copy)](docs/requirements.md)
- [Architecture](docs/architecture.md)
- [Data model](docs/data-model.md)
- [Task breakdown](docs/task-breakdown.md)

## Contributors

- **Yusuf Akhsan Hidayat** — author ([@yussan](https://github.com/yussan))

### Reviewers

- Karol Danutama — karol@datasaur.ai
- Dedy — dedy@datasaur.ai
- Darwin — darwin@datasaur.ai
