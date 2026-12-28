# Event Desk

A booking desk for an invented hotel, where an AI agent turns messy event requests into draft quotes for a person to approve.

**Status:** step 2 of 6. The agent reads a request, checks rooms and policies, and drafts a quote or a reply. Approving and editing drafts comes next. See [the design](docs/design.md).

## Run it

You need Node 22+, pnpm (`corepack enable`) and Docker.

```bash
pnpm install
cp apps/api/.env.example apps/api/.env
docker compose up -d --wait   # PostgreSQL on port 5432
pnpm db:setup                 # creates the tables and the invented hotel
pnpm dev                      # site on localhost:3000, API on localhost:4000
```

To use the agent, put your Anthropic API key after `ANTHROPIC_API_KEY=` in `apps/api/.env` and restart `pnpm dev`. Git ignores that file. Everything else works without a key.

The API tests never call the real AI. They use a second database. Create it once, then run the tests:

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
