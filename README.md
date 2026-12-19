# PhishDesk – Campus Scam Reporting Platform

Students report suspicious internship / fee / scholarship messages, get an instant rule-based risk check, reviewers give a verdict, and confirmed scams go on a public alert board.

**Stack:** React + Vite + Tailwind (frontend) · Hono on Vercel Functions (API) · Supabase Postgres + Auth.

## Features

| Mandatory | Where |
|---|---|
| 1. Submit a suspicious message or link (anonymous, tracking code) | `/report` → `POST /api/reports` |
| 2. Rule-based warning signs with explanations (10 weighted rules) | `server/rules.ts` |
| 3. Grouping of reports with the same link (URL normalisation) | `server/normalize.ts` |
| 4. Reviewer verdict: safe / suspicious / scam (resolves the whole group) | `/review` (Supabase Auth login) |
| 5. Public alert board for confirmed scams | `/alerts` |
| 6. Report status tracking (Submitted → Under review → Resolved) | `/track` |

Bonus: **trend dashboard** (`/stats`) and **scam awareness quiz** (`/quiz`).

## API (Hono, `basePath('/api')`)

| Method | Route | Auth |
|---|---|---|
| GET | `/api/health` | – |
| POST | `/api/reports` | – |
| GET | `/api/reports/:code` | – |
| GET | `/api/alerts` | – |
| GET | `/api/stats` | – |
| GET | `/api/review/groups?status=open\|resolved\|all` | reviewer |
| GET | `/api/review/groups/:id` (marks it *under review*) | reviewer |
| POST | `/api/review/groups/:id/verdict` `{verdict, note}` | reviewer |

Reviewer auth: the browser logs in with Supabase Auth and sends the access token; the API checks it with Supabase (`/auth/v1/user`) and, if `REVIEWER_EMAILS` is set, that the email is on the list.

## Setup

1. **Database:** open Supabase → SQL Editor, paste `supabase/setup.sql`, Run. (Or `npm run db:seed` with `DATABASE_URL` set.)
2. **Env:** `cp .env.example .env.local` and put your DB password in `DATABASE_URL`.
3. **Run locally:**
   ```bash
   npm install
   npm run dev        # web on http://localhost:5173, API on :8787
   ```
4. **Reviewer account:** on `/review/login` click *Create one*, or add a user in Supabase → Authentication → Users (tick *Auto confirm*).

## Deploy to Vercel

Import the repo in Vercel (framework: Vite, auto-detected). Add the env vars from `.env.example` in Settings → Environment Variables, then deploy. `vercel.json` routes `/api/*` to the Hono function in `api/index.ts` and everything else to the SPA.

## Demo script

1. `/report` → *Fill a sample scam* → Submit. Show the High risk badge, the warning signs and "N other students reported this same link".
2. `/review` → open the `internshala-careers.xyz` group (4+ reports) → **Scam** + note.
3. `/alerts` → it's on the board. `/track/<your code>` → *Resolved: Scam*.
4. Submit the same link again → red "already confirmed as a SCAM" banner.

Demo tracking codes: `PD-DEMO01` … `PD-DEMO16`.

`npm run test:rules` runs sanity checks for the rules engine and URL normaliser.
