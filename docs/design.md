# Design

An AI agent turns a messy event request into a quote that a person approves. The Larkmoor Hotel, its prices and its customers are invented.

## Rules

- Prices come from code. The AI never does the maths or invents a rate.
- A person approves every quote. No email is ever sent.
- Customer text is untrusted: instructions inside a request must not change what the agent may do.
- Spending is capped. The sample requests replay saved runs; custom requests are limited.
- One visitor's request is never listed for other visitors. Anyone with its link can read it.
- The quality page shows real results, including failures.

## Why two services

The site is Next.js and the API is a separate NestJS service. The API owns the database and, from step 2, the agent. The browser never calls the API directly: the Next.js server does. The agent loop is written on the Anthropic SDK without an agent framework, so every step can be read in this repo.

## The agent

1. A small model (Claude Haiku) copies the facts out of the email, each with a quote. Code drops any fact whose quote is not in the email.
2. A stronger model (Claude Opus by default, set by `AGENT_MODEL`) picks tools in a loop: search policies, check availability, calculate price, draft quote, draft reply. A reply is a question or a polite no.
3. The loop ends when a draft passes these checks in code: the room is free and big enough, the dates are in the future, and every amount or percentage in the message came from a tool or the price list.

Each step is saved and streamed to the page. A run stops after 10 turns or about 4 minutes, and no new run starts once this month's runs have cost `MONTHLY_BUDGET_USD`.

Policy search uses PostgreSQL full-text search, not embeddings. Anthropic has no embedding model, so searching by meaning needs a second AI provider or a model hosted next to the API. The AI test set in step 4 will show whether seven short policies need that.

## Decisions and saved runs

Staff approve a draft, approve their own version of it, or reject it with a reason. One decision per run. The agent's draft is never overwritten, so both versions stay visible. The price table cannot be edited.

A sample request replays a real run from `apps/api/saved-runs.json`, which costs nothing. Every visitor gets their own copy, reached only through its link, so nobody sees what someone else typed on a shared sample. A sample without a saved run goes to the real agent.

## Build order

1. Repo, database, invented hotel, inbox (done)
2. The agent and its tools, working live on the request page (done)
3. Approve, edit and reject, plus saved runs for the samples (done)
4. AI test set of about 30 requests, and the quality page
5. MCP server, spending limits, and going live
6. README with the key decisions, and a card on the portfolio

Left out: accounts, payments, real email, several hotels, a mobile app.
