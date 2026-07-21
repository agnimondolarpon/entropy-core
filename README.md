# Entropy Core

An AI chat workspace built with Next.js (App Router), MongoDB, Clerk, and
the Grok API.

This project is being built in stages. Each stage is a working, deployable
milestone — check the commit history / project notes for what's landed so
far.

**Current stage: Step 2 — authentication.**
Clerk is wired in: every route except `/sign-in` and `/sign-up` requires
a signed-in user (enforced in `middleware.ts`). Database and the chat UI
land in Steps 3+.

## Setup (Termux or any local machine)

```bash
# 1. Install dependencies
npm install

# 2. Copy the env template and fill in real keys as each step adds them
cp .env.example .env.local

# 3. Run the dev server
npm run dev
```

Then open the printed local URL (usually `http://localhost:3000`) in a
browser. You should be redirected to `/sign-in` (Clerk's hosted sign-in
form, styled to match the app's dark theme). After signing in, you
should land on the homepage and see "Step 2 complete: signed in as
<your email>" plus an avatar button (top-level `UserButton`) that opens
a menu with a working sign-out option.

### Clerk setup

1. In your Clerk dashboard, grab the **Publishable key** and **Secret
   key** for your app instance.
2. Put them in `.env.local`:
   ```
   NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_...
   CLERK_SECRET_KEY=sk_...
   ```
3. The other four `NEXT_PUBLIC_CLERK_*` variables in `.env.example`
   already point at the right routes — no changes needed unless you
   rename the sign-in/sign-up paths.
4. On Vercel, add the same two keys (plus the four routing ones) under
   **Environment Variables** before deploying — a missing
   `CLERK_SECRET_KEY` will make every route 500 in production.

## Deploying to Vercel

1. Push this repo to GitHub.
2. In Vercel, "Add New Project" → import the GitHub repo.
3. Framework preset should auto-detect as Next.js — leave build settings
   default.
4. Under **Environment Variables**, add every key from `.env.example`
   with its real value (as each step introduces new ones, add them here
   too and redeploy).
5. Deploy. Vercel will give you a live URL and auto-redeploy on every
   push to your main branch.

## Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js 14 (App Router), TypeScript |
| Styling | Tailwind CSS |
| Database | MongoDB (Mongoose) — added Step 3 |
| Auth | Clerk — added Step 2 |
| AI | Grok API — added Step 5 |
| Hosting | Vercel |

## Project structure

```
src/
  app/            Next.js routes (App Router)
  components/     Reusable UI components
  lib/            Utilities, DB connection, API clients
  models/         Mongoose schemas
  hooks/          React hooks
```

## Security note

`.env.local` is gitignored. Never commit real API keys. If a key is ever
pushed by accident, rotate it immediately in the provider's dashboard
(Clerk / MongoDB Atlas / x.ai) — a git revert does not undo the exposure
since the key was already visible in the pushed history.
