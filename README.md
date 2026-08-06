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
- [Prisma 7](https://www.prisma.io) + SQLite (via `better-sqlite3`) for storage —
  a single file, no external database service, nothing to pay for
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

## Running it for free

This is designed to cost nothing to run:

- **Self-host anywhere** that can run a small Node process and keep a local
  file around (a spare machine, a free-tier VM, a Docker container on your
  own box) — `npm run build && npm run start`, with `DATABASE_URL` pointing
  at a persistent `.db` file.
- **Deploy to Vercel's free tier** — Vercel's serverless functions don't
  keep a writable local disk between requests, so swap the SQLite adapter
  for [Turso](https://turso.tech) (libSQL), which has a free tier and the
  same file-like SQLite semantics:
  1. `npm install @prisma/adapter-libsql @libsql/client`
  2. In `src/lib/db.ts`, swap `PrismaBetterSqlite3` for `PrismaLibSql` with
     your Turso `url`/`authToken`.
  3. Point `DATABASE_URL` (used by `prisma migrate`) at the same Turso
     database and run `npx prisma migrate deploy`.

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
```

## Known simplifications

- Participant identity is just a name (unique per session) plus a token kept
  in `localStorage` — good enough for a group of colleagues/friends, not a
  substitute for real auth.
- Editing a submitted order isn't supported yet — cancel and resubmit if you
  change your mind before the round closes.
