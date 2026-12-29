# Event Desk

A booking desk for an invented hotel, where an AI agent turns messy event requests into draft quotes for a person to approve.

**Status:** step 3 of 6. The agent reads a request, checks rooms and policies, and drafts a quote or a reply. A person then approves, edits or rejects it. Testing the agent on about 30 requests comes next. See [the design](docs/design.md).

## Run it

You need Node 22+, pnpm 10 (`npm install -g pnpm@10`) and Docker. No Docker? See [below](#without-docker).

```bash
pnpm install
cp apps/api/.env.example apps/api/.env
docker compose up -d --wait   # PostgreSQL on port 5432
pnpm db:setup                 # creates the tables and the invented hotel
pnpm dev                      # site on localhost:3000, API on localhost:4000
```

To use the agent, put your Anthropic API key after `ANTHROPIC_API_KEY=` in `apps/api/.env` and restart `pnpm dev`. Git ignores that file. Everything else works without a key.

### Save runs for the samples

Visitors watch saved runs on the sample requests, so they spend no API credit. To record them:

1. Set `LIVE_SAMPLES=true` in `apps/api/.env`, restart `pnpm dev`, and run the agent on each sample.
2. Reject any draft you don't want to show, and run that sample again.
3. Run `pnpm runs:save`. It writes the newest run of each sample that you didn't reject to `apps/api/saved-runs.json`. Commit that file.

### Without Docker

Any PostgreSQL database works, such as a free one from [Neon](https://neon.com). Skip the `docker compose` step and set `DATABASE_URL` in `apps/api/.env` to that database's connection string before running `pnpm db:setup`. Use an empty database, because the setup creates its own tables.

### Tests

The API tests never call the real AI. They use a second database. Create it once, then run the tests:

```bash
docker compose exec db createdb -U event_desk event_desk_test
pnpm test
```

Without Docker, set `TEST_DATABASE_URL` to a separate empty database instead. The tests delete data in it, so never point it at the one the app uses.

## Layout

| Folder                   | What is in it                                  |
| ------------------------ | ---------------------------------------------- |
| `apps/web`               | Next.js site                                   |
| `apps/api`               | NestJS API, database schema and hotel data     |
| `packages/shared`        | Zod schemas shared by the site and the API     |
| `packages/eslint-plugin` | Lint rules for the conventions in `docs/rules` |
