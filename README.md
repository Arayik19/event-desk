# Event Desk

A booking desk for an invented hotel, where an AI agent will turn messy event requests into quotes that a person approves.

**Status:** step 1 of 6. You can read the six sample requests and send your own. The agent comes next. See [the design](docs/design.md).

## Run it

You need Node 22+, pnpm (`corepack enable`) and Docker.

```bash
pnpm install
cp apps/api/.env.example apps/api/.env
docker compose up -d --wait   # PostgreSQL on port 5432
pnpm db:setup                 # creates the tables and the invented hotel
pnpm dev                      # site on localhost:3000, API on localhost:4000
```

The API tests use a second database. Create it once, then run the tests:

```bash
docker compose exec db createdb -U event_desk event_desk_test
pnpm test
```

## Layout

| Folder                   | What is in it                                  |
| ------------------------ | ---------------------------------------------- |
| `apps/web`               | Next.js site                                   |
| `apps/api`               | NestJS API, database schema and hotel data     |
| `packages/shared`        | Zod schemas shared by the site and the API     |
| `packages/eslint-plugin` | Lint rules for the conventions in `docs/rules` |
