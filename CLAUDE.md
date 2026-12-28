# Event Desk

An AI booking desk for an invented hotel. pnpm + Turborepo: `apps/web` (Next.js), `apps/api` (NestJS, Drizzle, PostgreSQL), `packages/shared` (Zod schemas used by both).

- The design and build order are in [docs/design.md](docs/design.md).
- Follow the coding rules in [docs/rules](docs/rules/README.md). ESLint checks import order, prop order and default exports. Check the rest by hand.
- Use invented data only. Nothing may come from a real hotel, customer or employer.
- After changing `apps/api/src/database/schema.ts`, run `pnpm db:generate` and commit the new migration.
