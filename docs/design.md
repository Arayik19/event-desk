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

## Build order

1. Repo, database, invented hotel, inbox (done)
2. The agent with four tools: search policies, check availability, calculate price, draft quote
3. Approve, edit and reject, plus saved runs for the samples
4. AI test set of about 30 requests, and the quality page
5. MCP server, spending limits, and going live
6. README with the key decisions, and a card on the portfolio

Left out: accounts, payments, real email, several hotels, a mobile app.
