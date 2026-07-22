# Entropy Core

An AI chat workspace built with Next.js (App Router), MongoDB, Clerk, and
the Grok API.

This project is being built in stages. Each stage is a working, deployable
milestone — check the commit history / project notes for what's landed so
far.

**Current stage: Step 6 — sidebar + chat management.**
The hamburger button now opens a real side nav with a live Recents list
(pulled from MongoDB). Once a conversation has messages, the top bar
switches to New-chat + overflow-menu icons; the overflow menu wires up
Rename, Star, Delete, and Share (generates a `/share/<id>` link — the
public viewing page for that link lands in a later step). "Add to
project" is present in the menu but is a no-op until Projects exists in
Step 10.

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

### MongoDB setup

1. In MongoDB Atlas, grab your connection string from **Connect →
   Drivers**. It looks like:
   ```
   mongodb+srv://<user>:<password>@<cluster-host>/<dbname>?retryWrites=true&w=majority
   ```
2. Put the full string (with your real password swapped in) in
   `.env.local`:
   ```
   MONGODB_URI=mongodb+srv://...
   ```
3. Make sure **Network Access** in Atlas allows connections from
   anywhere (`0.0.0.0/0`) — Vercel doesn't have a fixed IP, so this is
   the standard setup for serverless hosting. Security relies on the
   username/password staying secret, not on IP restriction.
4. Visit `/api/db-check` after signing in. A successful response looks
   like:
   ```json
   { "status": "connected", "user": { "id": "...", "clerkId": "...", ... } }
   ```
   If you get a 500 instead, double-check `MONGODB_URI` is set and the
   password in it doesn't contain unescaped special characters (`@`,
   `:`, `/`, `#`, `%` need to be percent-encoded if present).
5. On Vercel, add `MONGODB_URI` under **Environment Variables** too.

### Trying the chat UI (Step 4)

- The homepage now shows the Welcome state ("What can we tackle
  together?") until you send a message.
- The mic button uses the browser's Web Speech API. It works in Chrome
  (Android and desktop) but isn't supported in every browser — if it's
  missing, you'll get an alert rather than a crash.
- The attach (+) button opens a menu; "Add file" and "Add photo" open
  the device's real file/photo picker, but nothing is uploaded or sent
  anywhere yet — attachments just show as removable chips above the
  composer.
- Sending a message shows your text plus a placeholder assistant reply
  that says so explicitly. Real Grok responses replace this in Step 5.
- `/debug` still has the Step 2/3 verification content (signed-in
  email, DB check button, sign-out) if you need to re-check those.

### Groq setup

1. Get an API key from [console.groq.com/keys](https://console.groq.com/keys).
2. In the Groq console's Playground or Models section, confirm the
   exact model ID you want to use — this changes over time, so don't
   assume the value already in `.env.example` is still current.
3. Add both to `.env.local`:
   ```
   GROQ_API_KEY=gsk_...
   GROQ_MODEL=openai/gpt-oss-120b
   ```
4. The UI always shows this model as **"Banana 1"** regardless of what
   `GROQ_MODEL` is set to — that display name lives in
   `src/lib/models.ts`, separate from the technical model ID Groq
   actually receives. To rebrand it later, edit that file; to point at
   a different Groq model, only change `GROQ_MODEL`.
5. On Vercel, add both `GROQ_API_KEY` and `GROQ_MODEL` under
   **Environment Variables**.
6. Send a message from the homepage. A real reply from Groq (not a
   placeholder) confirms this step works. If you get the red error
   banner instead, check the terminal running `pnpm run dev` — the
   actual Groq error (bad key, wrong model ID, rate limit) is logged
   there even though the browser only shows a generic message.

### Trying the sidebar + chat management (Step 6)

- Tap the hamburger (top-left) to open the side nav. It slides in with
  a dimmed backdrop over the previous screen.
- **Recents** lists your real chats from MongoDB, most recent first.
  Tap one to reopen its full transcript.
- **New chat** (bottom-right pill, or the + icon that replaces the
  ghost icon in the top bar once a conversation has messages) clears
  the screen for a fresh conversation without deleting the old one.
- Once a chat has at least one message, tap the three-dot icon
  (top-right) for **Share, Rename, Add to project, Star/Unstar,
  Delete**.
  - **Share** generates a link shaped like
    `yourapp.com/share/<id>` and copies it to your clipboard. The
    actual public page that link opens hasn't been built yet — that's
    a later step — so visiting it right now will 404. The link
    generation and copy-to-clipboard flow is what this step verifies.
  - **Delete** asks for confirmation first, since it's permanent.
  - **Add to project** is present in the menu but does nothing yet —
    Projects lands in Step 10.
- Renaming, starring, and deleting all update the Recents list right
  away.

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
