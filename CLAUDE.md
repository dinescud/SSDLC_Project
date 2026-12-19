# Bookly: conventions for agents

This repository is a software factory: agents build the product, people build the harness.

## The product
Bookly is a small room-booking web app: accounts, roles (member, admin), personal data
(name, email) and one external service (Stripe in test mode, for paid bookings).
See `docs/product/VISION.md`.

## Stack
- Node.js 22 (`.nvmrc`), ES modules, Express 5, Helmet, PostgreSQL (`pg`).
- Tests: Node's built-in test runner (`node:test`) plus `supertest`. Files are `test/**/*.test.js`.
- Lint: ESLint flat config (`eslint.config.js`).
- `npm run check` = lint + tests + pinned-dependency check. It must pass before you finish.

## Layout
- `src/app.js` builds the Express app (no `listen`). `src/server.js` starts it.
- Put features in `src/<feature>/` (routes, service, validation), and wire them up in `src/app.js`.
- Database code in `src/db/`, migrations in `migrations/`, browser files in `public/`.
- Tests mirror `src/`: `test/<feature>/*.test.js`.
- Threat models for flagged tickets go in `docs/threat-models/<ticket-number>-<slug>.md`.

## Contracts other parts depend on
- `GET /health` -> `{"status":"ok","version":...}` and `GET /rooms` -> a public JSON array of rooms with
  `id`, `name`, `capacity`, `paid`. The deploy smoke test and the Watch workflow check both
  (`scripts/smoke-check.sh`). Do not change, remove or put them behind a login.

## Database
- PostgreSQL through the `pg` package (exact version). Connection string from `DATABASE_URL` only.
  Put the pool and queries in `src/db/`. Always use parameterised queries (`$1`, `$2`), never string building.
- Schema changes are plain SQL files in `migrations/`, named `NNNN_short_description.sql` (`0001_users.sql`, ...),
  applied in order and recorded in a `schema_migrations` table by `src/db/migrate.js`. Forward-only: never edit
  or delete a migration that is already on main; add a new one.
- **Destructive changes to data are a human decision.** `DROP TABLE`, `DROP COLUMN`, `TRUNCATE`, `DELETE` or
  `UPDATE` without a `WHERE`, or a type change that loses data, go in their own migration file, and the PR
  description must say what data is lost and why. Prefer additive changes (new column, copy, keep the old one).
- Tests: CI and the agent job provide a throwaway PostgreSQL 17 at `DATABASE_URL`. Tests must create what they
  need and clean up after themselves, and must work when run twice. Never connect to production.

## Accounts and roles
- Passwords: `node:crypto` `scrypt` with a random 16-byte salt per user, compared with `timingSafeEqual`.
  Minimum length 12. No extra crypto packages.
- Sessions: a random 32-byte token in an `HttpOnly`, `Secure`, `SameSite=Lax` cookie; store only its SHA-256
  hash in the database; expire after 7 days; logout deletes it. `SESSION_SECRET` comes from the environment.
- Roles are `member` and `admin`. Check authorisation on every route that is not public, on the server, by role
  and by ownership (a member can only see and change their own bookings).
- Login and signup errors must not reveal whether an email exists. Rate-limit login attempts per IP and per email.
- State-changing requests accept JSON only (`Content-Type: application/json`), which together with
  `SameSite=Lax` cookies protects against CSRF.

## Personal data
- Store only what a feature needs (name, email, bookings). Never log it; log user ids instead.
- Members can download all their data as JSON and delete their account (which deletes their sessions and
  bookings). That is a product feature, not a schema change.

## Payments (Stripe, test mode only)
- Keys from `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET`; refuse to start with a live key (`sk_live_`).
- A booking for a paid room is confirmed only by a verified Stripe webhook (check the signature), never by the
  browser's redirect.
- Tests never call Stripe: inject a fake client and sign test webhooks with a test secret.

## Frontend
- Plain HTML, CSS and JavaScript in `public/`, served by `express.static`. No frameworks, no build step,
  no CDN scripts. No inline `<script>` or `onclick=` (Helmet's Content-Security-Policy blocks them):
  put JavaScript in files under `public/js/`. Pages call the JSON API with `fetch`.
- Insert user data into the page with `textContent`, never `innerHTML`.

## Rules
- Exact dependency versions only (`npm install name@1.2.3`). `.npmrc` sets `save-exact`.
- Prefer the standard library and the dependencies already present.
- Configuration from environment variables only; document new ones in `.env.example` with placeholder values.
- Never log personal data, passwords, tokens or full request bodies.
- Validate every input at the route boundary; return JSON errors without stack traces.
- Every acceptance criterion has a test. A bug fix starts with a test that fails.
- Do not touch the harness: `.github/`, `factory/`, `scripts/`, `.claude/`, this file,
  `.npmrc`, `.nvmrc`, `.gitleaks.toml`, `render.yaml`, `eslint.config.js`. CI rejects agent changes there.
