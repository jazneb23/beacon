# Setting up beacon on a new machine

This repo is fully pushed to GitHub (`jazneb23/beacon`, clean working tree), so
the code itself just needs a clone. What it does **not** carry are the three
`.env` files each app reads — those are gitignored and machine-local, and are
staged in `beacon-transfer/` on the Desktop for you to drop back in.

## What travels in git

Everything: the pnpm workspace (`apps/web`, `apps/api`, `apps/ai`, plus an
ingest worker and shared packages), the Docker Compose file for Postgres, and
`.env.example` templates for each app.

## What does NOT travel, and must be copied

| File | What it holds |
|---|---|
| `apps/web/.env.local` | `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_AI_URL` |
| `apps/ai/.env` | `ANTHROPIC_API_KEY`, `API_URL`, `PORT` |
| `apps/api/.env` | `DATABASE_URL` |

(Double-check the exact variable names against each app's `.env.example` —
they're the source of truth if this list drifts.)

The Postgres database itself does not need copying. `docker compose up`
creates a fresh one, and `migrate`/`seed` populate it.

## Steps

### 1. Prerequisites

- **Node** — the repo's Cursor container image uses `node:22-bookworm`; Node 22
  is the safe target
- **Docker Desktop** — for Postgres 16
- **corepack**, to get the exact pinned pnpm version

### 2. Clone and install

```bash
cd ~
git clone https://github.com/jazneb23/beacon.git
cd beacon
corepack enable
corepack prepare pnpm@10.12.4 --activate
pnpm install
```

### 3. Bring the env files across

Copy the three files from `beacon-transfer/` on the Desktop into place,
preserving the paths:

```bash
cp beacon-transfer/apps/web/.env.local  apps/web/.env.local
cp beacon-transfer/apps/ai/.env         apps/ai/.env
cp beacon-transfer/apps/api/.env        apps/api/.env
```

If that folder didn't make it across, copy each `.env.example` to its real
name instead and fill in the values — `apps/ai/.env` needs a working
`ANTHROPIC_API_KEY` at minimum for anything AI-related to function.

### 4. Start Postgres and set up the schema

```bash
docker compose up -d
```

This starts Postgres 16 with `beacon` / `beacon` / `beacon` as user, password,
and database name (matches what's in `docker-compose.yml` — no secret to
carry there).

```bash
pnpm --filter @beacon/api migrate
pnpm --filter @beacon/api seed
```

### 5. Run it

```bash
pnpm dev
```

This runs `turbo dev` across the workspace: web on `:3000`, api on `:3001`,
ai on `:3002`.

### 6. (Optional) End-to-end tests

```bash
pnpm test:e2e
```

Needs Postgres up and seeded (step 4) first — Playwright drives the real
stack, not mocks.

## Verify the move worked

- `http://localhost:3000` loads the dashboard
- The dashboard can reach the API (no CORS/connection errors in the browser
  console) — confirms `NEXT_PUBLIC_API_URL` is correct
- Anything that calls the AI service returns a real response rather than an
  auth error — confirms `ANTHROPIC_API_KEY` made it across intact

## Things worth knowing

- `.pnpm-store/` and `test-results/` are local caches/artifacts — don't copy
  them, they rebuild on their own.
- The repo has no `.nvmrc`; Node 22 is inferred from the Cursor Dockerfile,
  not pinned in-repo. If something behaves oddly on a different Node major,
  that's the first thing to check.
