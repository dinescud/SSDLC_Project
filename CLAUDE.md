# Bookly: conventions for agents

This repository is a software factory: agents build the product, people build the harness.

## The product
Bookly is a small room-booking web app: accounts, roles (member, admin), personal data
(name, email) and one external service (Stripe in test mode, for paid bookings).
See `docs/product/VISION.md`.

## Stack
- Node.js 22 (`.nvmrc`), ES modules, Express 5, Helmet.
- Tests: Node's built-in test runner (`node:test`) plus `supertest`. Files are `test/**/*.test.js`.
- Lint: ESLint flat config (`eslint.config.js`).
- `npm run check` = lint + tests + pinned-dependency check. It must pass before you finish.

## Layout
- `src/app.js` builds the Express app (no `listen`). `src/server.js` starts it.
- Put features in `src/<feature>/` (routes, service, validation), and wire them up in `src/app.js`.
- Tests mirror `src/`: `test/<feature>/*.test.js`.
- Threat models for flagged tickets go in `docs/threat-models/<ticket-number>-<slug>.md`.

## Rules
- Exact dependency versions only (`npm install name@1.2.3`). `.npmrc` sets `save-exact`.
- Prefer the standard library and the dependencies already present.
- Configuration from environment variables only; document new ones in `.env.example` with placeholder values.
- Never log personal data, passwords, tokens or full request bodies.
- Validate every input at the route boundary; return JSON errors without stack traces.
- Every acceptance criterion has a test. A bug fix starts with a test that fails.
- Do not touch the harness: `.github/`, `factory/`, `scripts/`, `.claude/`, this file,
  `.npmrc`, `.nvmrc`, `.gitleaks.toml`, `render.yaml`, `eslint.config.js`. CI rejects agent changes there.
