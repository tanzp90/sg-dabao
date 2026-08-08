# sg-dabao 🥢

Collate takeaway (dabao) orders for Singapore hawker food. One person starts
a session for a stall, shares the link, and everyone else adds their own
order with their own customisations — add egg, add meat, no chili, spicy —
so the organiser ends up with one consolidated order to hand to the stall,
plus a per-person breakdown for paying them back.

No accounts, no app install — it's a shared link.

## How it works

- **Start a session** — pick a stall, give the round a name, and (optionally)
  drop your PayNow/bank details so people know how to pay you back.
- **Build the menu** — the organiser adds dishes with a base price and any
  customisation groups (pick-one or pick-many), e.g. an "Add-ons" group with
  *Add Egg (+$1.00)*, *Add Meat (+$1.50)*, or a "Spice Level" group with
  *No Spice / Mild / Spicy*. Common hawker customisations are one click away
  as quick-add templates.
- **Share the link/QR code** — anyone with the link (or the 6-character
  session code) can open the session, browse the menu, and submit their own
  order.
- **Live collated order** — everyone sees a running kitchen-ready list
  ("3× Chicken Rice — Add Egg, Spicy") with a grand total, plus who ordered
  what, updated automatically every few seconds.
- **Close the round** — the organiser closes the session once it's time to
  walk over to the stall; no more orders can be added or changed after that.

There are no user accounts. The organiser gets an admin link (stored in
their browser) to manage the menu and close the session; each participant
gets an edit link (also stored in their browser) so they can cancel their
own order before the round closes.

## Tech stack

- [Next.js 16](https://nextjs.org) (App Router, Route Handlers) + TypeScript
- [Tailwind CSS 4](https://tailwindcss.com) for styling
- [Prisma 7](https://www.prisma.io) + SQLite for storage. Locally this is a
  single file via `better-sqlite3` — no external database service, nothing to
  pay for. In production on a serverless host, `src/lib/db.ts` automatically
  switches to [Turso](https://turso.tech) (libSQL) instead, which is the same
  SQL over the network and also has a free tier — see
  [Deploying](#deploying) below.
- [SWR](https://swr.vercel.app) for polling the session so collated orders
  update live across everyone's browser

Menu prices and customisation choices are re-derived from the current menu
on the server whenever an order is submitted — the client never gets to
dictate what something costs. Line items snapshot their name/price/options
at order time, so later menu edits don't rewrite history.

## Getting started

```bash
npm install
npx prisma migrate deploy   # creates/updates dev.db
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Deploying

This is designed to cost nothing to run, either way:

### Option A — self-host (no code changes)

Run it anywhere that can keep a small Node process alive with a local disk
(a spare machine, a free-tier VM, a Docker container on your own box):

```bash
npm run build
DATABASE_URL="file:/path/to/persistent/prod.db" npx prisma migrate deploy
DATABASE_URL="file:/path/to/persistent/prod.db" npm run start
```

Just make sure `prod.db` lives on a disk that survives restarts/redeploys.

### Option B — Vercel (free) + Turso (free)

Vercel's serverless functions don't keep a writable local disk between
requests, so this path swaps SQLite-on-disk for [Turso](https://turso.tech)
(libSQL) — same SQL, hosted, with a free tier. This is already wired up:

1. Create a free Turso database and grab its `libsql://...` URL and an auth
   token (via the [Turso dashboard](https://turso.tech) or `turso` CLI).
2. Apply the schema to it — `prisma migrate deploy` can't target a remote
   libSQL URL directly (its schema engine only speaks the local SQLite file
   format), so use the bundled script instead, which replays the same
   `prisma/migrations/*/migration.sql` files over Turso's client and tracks
   what's applied so it's safe to re-run:
   ```bash
   TURSO_DATABASE_URL="libsql://<db>-<org>.turso.io" \
   TURSO_AUTH_TOKEN="..." \
     npm run db:migrate:turso
   ```
3. In your Vercel project, set the `TURSO_DATABASE_URL` and
   `TURSO_AUTH_TOKEN` environment variables, then deploy. `src/lib/db.ts`
   picks up `TURSO_DATABASE_URL` automatically and uses the libSQL adapter
   instead of `better-sqlite3` — no other code changes needed. `postinstall`
   already runs `prisma generate` on every install/deploy.
4. Whenever the schema changes, run `npx prisma migrate dev` locally as
   usual to generate the new migration file, then re-run
   `npm run db:migrate:turso` (with the Turso env vars) to apply it to
   production before deploying.

No other paid services are required — no auth provider, no email service,
no queue.

## Project structure

```
prisma/schema.prisma        Session / MenuItem / CustomizationGroup+Option /
                             Participant / Order / OrderItem+Option models
src/app/api/sessions/...    Route Handlers (create session, manage menu,
                             submit/edit/cancel orders, close session)
src/app/s/[slug]/page.tsx   The session page (shared by organiser & guests)
src/components/             SessionView and its child UI (menu editor, order
                             builder, collated summary, share link)
src/lib/                    Prisma client, DTOs, money/id helpers, the
                             customisation quick-add templates
scripts/                    apply-turso-migrations.mjs — applies
                             prisma/migrations/* to a Turso database
```

## Known simplifications

- Participant identity is just a name (unique per session) plus a token kept
  in `localStorage` — good enough for a group of colleagues/friends, not a
  substitute for real auth.
- Editing a submitted order isn't supported yet — cancel and resubmit if you
  change your mind before the round closes.
