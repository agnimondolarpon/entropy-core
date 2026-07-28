# Entropy Core

An AI chat workspace built with Next.js (App Router), MongoDB, Clerk, and
the Grok API.

This project is being built in stages. Each stage is a working, deployable
milestone — check the commit history / project notes for what's landed so
far.

**Current stage: Step 10 — Projects, Library, and public share pages.**
**Projects** (side nav → Projects) supports full CRUD: create, rename,
delete (unassigning its chats rather than deleting them), and adding
chats to a project via the overflow menu's "Add to project." **Library**
(side nav → Library) aggregates every document you've attached across
all chats into one browsable list, each linking back to its source
conversation. **Share links** generated from the overflow menu now
resolve to a real public, no-login-required page at `/share/<id>`
instead of 404ing.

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

### Vision model setup (Step 8)

1. Add a second env var alongside the existing `GROQ_MODEL`:
   ```
   GROQ_VISION_MODEL=qwen/qwen3.6-27b
   ```
2. **Important:** as of Step 8, this is Groq's only vision-capable
   model, and Groq marks it as a preview/evaluation model — not
   recommended for production. The model picker shows a "Preview"
   badge on "Banana Vision" for this reason. Check
   [console.groq.com/docs/vision](https://console.groq.com/docs/vision)
   before shipping this for real in case a stable option has shipped
   since.
3. "Banana 1" (the default model, `GROQ_MODEL`) is text-only —
   attaching a photo automatically switches the composer to "Banana
   Vision" so the image isn't silently sent to a model that can't see
   it.
4. On Vercel, add `GROQ_VISION_MODEL` under **Environment Variables**
   too.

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

### Trying Settings + the color theme system (Step 7)

- Tap the avatar circle at the bottom of the side nav to open
  `/settings`.
- Tap **Appearance** to expand it, then tap any of the 6 accent
  swatches — the send button, active toggles, and other accented
  elements across the whole app should recolor immediately, not just
  inside Settings.
- Pick a **Font style** (Default/Serif/Monospace/Dyslexia-friendly) —
  the whole app's body text should change typeface right away. Note:
  "Dyslexia-friendly" is currently an approximation (wider letter/line
  spacing on a plain sans-serif) rather than a bundled OpenDyslexic
  font — see the note in `globals.css` if you want to swap in a real
  dyslexia-friendly typeface later.
- Refresh the page (or close and reopen the app) — your accent color
  and font style should still be applied, since they're saved to your
  account via `/api/settings`, not just held in memory.
- Tap **Profile** to expand it, change the display name, tap Save —
  this updates your name directly in Clerk.
- Toggle **Voice** or **Haptic feedback** — both save immediately.
  Haptic feedback has no visible effect on web (there's no vibration
  API to hook into in a browser), but the toggle itself and its saved
  state work correctly, ready for a future native wrapper.
- Tap **Privacy** to see a simple stats readout (chat/message counts,
  approximate storage used) — this stands in for the spec's on-device
  storage meter, adapted to the fact that data lives in MongoDB here,
  not on the device.
- Tap **Shared links** to see every chat you've generated a share link
  for, with **Copy link** and **Revoke** actions.
- **Billing**, **Capabilities**, **Connectors**, and **Permissions**
  show "Coming soon" and don't expand — these are the UI-only
  placeholders agreed on early in this project.

**Follow-up fix (still Step 7):** the avatar in the side nav now shows a
"Free" plan badge next to it — hardcoded for now since there's no real
billing/plan data yet; a proper `plan` field comes later as a separate
change. Also, the button at the top-left of `/settings` was originally
a leftover hamburger icon that acted as "back" — it's now a Home icon
that takes you straight to a fresh new chat, which is what it visually
implied it should do all along.

**Second follow-up fix:** Log out now shows a confirmation dialog
first, matching the same pattern as deleting a chat, instead of signing
out immediately on tap. Separately, signing back in after logging out
was landing back on whatever page triggered the logout (e.g. Settings)
instead of the homepage — both `/sign-in` and `/sign-up` now pass
`forceRedirectUrl="/"` so signing in always starts at a clean homepage
regardless of any `redirect_url` query param Clerk's middleware may
have attached.

**Third follow-up fix:** the toggle switch went through several rounds
of fixes for what turned out to be a stubborn bug — geometry overflow,
then a position/color inversion, then the circle disappearing entirely
in the "on" state. Code review never conclusively identified why the
Tailwind-class-based version behaved differently at runtime than the
source implied. Rather than keep guessing, the component was rebuilt
using only inline styles (no Tailwind classes at all, including our
custom `rounded-pill` utility) with named pixel constants and a
travel-distance-based transform, verified by calculator. This removes
every Tailwind-specific variable as a potential cause, even without
having pinned down which one it was. If a toggle ever looks wrong
again, the bug is almost certainly not in this file's own math (which
is now about as unambiguous as CSS gets) — check for a parent element
setting an unexpected `direction`, `transform`, or stacking context
instead.

### Trying voice output + image attachments (Step 8)

- Send any message and get a reply — tap the speaker icon under the
  assistant's response to hear it read aloud. Tap again (it becomes a
  "stop" icon while speaking) to cancel. This uses the browser's
  built-in voice, so quality/language support depends on the device —
  same caveat as voice input.
- Tap **+ → Add photo**, pick a normal JPEG/PNG. The composer's model
  pill should jump to "Banana Vision" automatically. Send it with a
  question like "what's in this photo?" — the reply should actually
  describe the image, confirming the vision request reached Groq
  correctly.
- Try a **HEIC** photo (common default on iPhone) — you should get a
  clear in-composer error explaining HEIC isn't supported, instead of
  a silently broken attachment.
- Manually switch back to "Banana 1" in the model picker, then attach
  a photo — it should auto-switch back to "Banana Vision" rather than
  silently sending an image to a model that can't see it.
- **Known limitation:** attached images are stored as base64 directly
  in each message's MongoDB document. At the current resize/compress
  settings this is normally a few hundred KB per image, well under
  MongoDB's 16MB document size limit — but a chat with many large
  images could theoretically approach it. Worth revisiting (e.g. moving
  to object storage like S3/Cloudinary) if image-heavy usage grows.
- PDF/.docx attachments still show up as removable chips in the
  composer but aren't sent to Groq yet — that's a later step.

**Follow-up fix:** attached photos weren't showing up in the chat
transcript itself — they appeared as a preview chip in the composer
before sending, but vanished from the message bubble the moment you
hit send, and reopening a saved chat from Recents wouldn't show them
either. Both are fixed now: sent images render as thumbnails inside the
user's message bubble immediately, and `/api/chats/[id]/messages` now
includes each message's attached image data so reopening a past
conversation shows the photos again, not just the text.

**Second follow-up fix:** Banana Vision (and potentially other
reasoning-style models later) prepends its raw response with a
`<think>...</think>` block, and the reply also contains real markdown
(`**bold**`, bullet lists, headings) that was rendering as literal
asterisks and dashes instead of formatted text — both made replies look
garbled. Fixed with two additions: `src/lib/parseThinking.ts` splits
the `<think>` block from the actual answer, and `ThinkingBlock.tsx`
renders it as a collapsed "Thought for a moment" toggle (expand to read
the reasoning), similar to Claude's extended thinking UI. The answer
itself now renders through `Markdown.tsx` (`react-markdown` +
`remark-gfm`), so formatting actually displays as intended. The
read-aloud button now reads only the final answer, not the internal
reasoning.

**Third follow-up fix:** the expanded thinking-block content itself was
still plain, unformatted text (just wrapped with `whitespace-pre-wrap`)
even after the answer above it got proper markdown rendering — if the
model's reasoning also uses bold/lists/numbered steps (which it
regularly does), that content was still showing raw asterisks and
dashes. `Markdown.tsx` now takes a `variant` prop (`'default'` for the
main answer, `'muted'` for secondary content); `ThinkingBlock` uses the
muted variant, so thinking content gets the same formatting as the
answer, just visually smaller and de-emphasized to keep the visual
hierarchy between "what the model concluded" and "how it got there."

### Trying PDF/.docx attachments (Step 9)

- Tap **+ → Add file**, pick a PDF or .docx with real text content. The
  composer shows it as a chip with "processing…" while the server
  extracts its text, then settles to just the filename once done.
- Send a message referencing the file (e.g. "summarize this") — the
  reply should actually reflect the document's content, confirming the
  extracted text reached Groq.
- Try a **scanned/image-only PDF** (no selectable text) — you should
  get a clear error in the composer rather than a silent empty
  extraction.
- Try a file **over 4MB** — you should get a clear size-limit error.
- Reopen the chat from Recents — the document chip (filename only, no
  re-extraction) should still be there in the transcript.
- **What's intentionally not implemented:** the original PDF/.docx file
  is never stored anywhere, on the server or in MongoDB — only the
  extracted plain text. If you need the original file preserved (not
  just its text), that's a different feature (file storage) than what
  this step builds.
- **Known limitation:** `pdf-parse`'s extraction quality varies with
  how the PDF was produced — text-based PDFs (exported from Word,
  Google Docs, etc.) extract cleanly; PDFs with complex multi-column
  layouts or heavy custom fonts may extract with garbled spacing or
  missing characters. This is a limitation of the underlying library,
  not a bug in the integration.

**Follow-up fix:** document uploads could fail with a generic "Failed
to fetch" browser error and no corresponding error in the dev server
terminal — a sign the connection dropped before the server responded,
not a server-side bug. Two changes address this: the extraction route
now explicitly declares `runtime = 'nodejs'` and `maxDuration = 30`
rather than relying on Vercel's inference (pdf-parse/mammoth need
Node's APIs, and a misdetected runtime can fail in a way that's
indistinguishable from a dropped connection from the client's point of
view); and the client now retries once automatically after a network-
level failure before surfacing an error, since Termux's network has
shown this kind of transient flakiness in earlier steps of this
project too (see the npm install retries above).

**Second follow-up fix (the real cause of "Failed to fetch" for this
particular file):** the actual problem wasn't network flakiness at all
— the dev server terminal showed Groq's own error clearly:
`Request too large... on tokens per minute (TPM): Limit 8000, Requested
9377`. The extracted document text was being capped at 50,000
characters (~12,500 tokens), which alone exceeded an 8,000 TPM account
limit before the system prompt or conversation history were even
added. Fixed by lowering the cap to `DOCUMENT_MAX_CHARS` (default
19,000) and adding a matching `HISTORY_CHAR_BUDGET` (default 8,000) in
`/api/chat/route.ts` — the two are sized together so their **combined**
worst case (a maxed-out document attached to a maxed-out 20-message
history) still fits within 8,000 TPM once the system prompt and the
model's response tokens are accounted for. Both are configurable via
`.env.local` for accounts with a higher TPM tier. While fixing this,
also caught and fixed a related latent bug in the history query: it was
sorting ascending then limiting, which returns the OLDEST 20 messages
in any conversation longer than 20 turns rather than the most recent
20 — backwards from what "recent context" should mean. Now sorts
descending, limits, then reverses back to chronological order.

### Trying Projects, Library, and share pages (Step 10)

- Side nav → **Projects** → tap + to create one, give it a name.
- Send a message to start any chat, then tap the overflow menu (\u22ee) →
  **Add to project** → pick the project you just created. Go back to
  Projects and open it — the chat should be listed there.
- From the project detail page, tap the chat to reopen it in the main
  chat view.
- Project detail page's own overflow menu (top-right \u22ee) lets you
  **Rename** or **Delete** the project. Deleting only removes the
  project folder — the chats inside it move back to your regular
  Recents list rather than being deleted.
- Side nav → **Library** — any PDF/.docx you've attached to any chat
  (from Step 9 onward) should show up here, each one linking back to
  the conversation it came from.
- Generate a share link (overflow menu → Share) from Step 6, then
  actually **open that link** — it should now render a real read-only
  view of the conversation (with formatted markdown and image/document
  attachments, matching the main chat's look) instead of the 404 it
  gave before this step. Try it in a private/incognito browser tab to
  confirm it truly doesn't require being signed in.
- **What's intentionally simple:** creating a new project from inside
  the "Add to project" picker uses a plain browser `prompt()` dialog
  rather than a styled in-app modal — functional, but visually
  inconsistent with the rest of the app. Worth a follow-up polish pass
  if it bothers you; flagging it here rather than pretending it's not
  a shortcut.

**Two bugs caught and fixed while building this step, before you ever
saw them:** first, the Project detail and Share pages initially used
React 19's `use()` hook to unwrap the dynamic route's `params` Promise
— this project runs React 18.3.1 (see `package.json`), where `use()`
doesn't exist, so both pages would have crashed immediately. Rewritten
to resolve `params` the React-18-compatible way (awaited in a
`useEffect`, stored in state). Second, several new pages used
`\u2026`-style unicode escapes directly inside JSX text (e.g.
`<p>Loading\u2026</p>`) — these only get interpreted inside an actual
JavaScript string literal; as bare JSX text they'd have rendered as the
literal six characters `\u2026` instead of an ellipsis. Fixed by using
the real character directly (`…`) everywhere it appeared in JSX text.

**Third follow-up fix:** the top bar (hamburger/new-chat/overflow) and
the composer at the bottom were scrolling away with the rest of the
page in a long conversation, instead of staying fixed in place while
only the messages scrolled underneath. Root cause: the outer `<main>`
used `min-h-screen`, which grows to fit however tall the content gets
— so the "fixed" header and footer were never actually fixed, they
were just at the top and bottom of an ever-taller page. Fixed by
locking `<main>` to exactly the viewport height (`h-screen`, with a
`100dvh` inline-style override for mobile browsers whose visible
viewport shrinks/grows as the URL bar shows and hides) with
`overflow-hidden`, marking the top bar and composer `shrink-0` so
flexbox never compresses them, and adding `min-h-0` to the scrollable
message area — a flexbox-specific requirement for `flex-1` +
`overflow-y-auto` to actually scroll instead of the item growing to
fit its content anyway.

**Fourth follow-up fix:** the background was a single flat color with
no depth, per feedback that it read as too plain compared to
reference apps. `globals.css` now adds two very faint radial-gradient
glows (Signal Amber at ~5-7% opacity) anchored to opposite corners of
the viewport — subtle enough to read as texture rather than a visible
color patch, and tied to the user's chosen accent color via
`color-mix()` so it stays coherent if they change it in Settings →
Appearance. An `rgba()` fallback is declared first for the ~9% of
browsers without `color-mix()` support, since CSS keeps the last
property value it understands rather than failing the whole
declaration.

**Fifth follow-up fix:** the background texture above wasn't actually
what was being asked for — the follow-up screenshot showed messages
gently fading to transparent right where they meet the fixed top bar
and composer, rather than getting clipped at a hard edge. That's a
different technique (a `mask-image` gradient on the scrollable message
container, not a background texture) and is now applied to the message
list: content fades out over the top/bottom ~32px as it scrolls behind
the fixed header and footer. Both the unprefixed `mask-image` and
`-webkit-mask-image` are set, since Chrome only reached full
(unprefixed-safe) support at version 120 — before that, and on Safari
for a long stretch too, only the prefixed property worked.

**Sixth follow-up fix:** the first real Vercel deployment failed at
the build step with a TypeScript error in `/api/chat/route.ts` —
`historyMessageToGroqContent(m)` was passed a raw Mongoose `.lean()`
document directly, whose compiler-generated type
(`FlattenMaps<any> & Required<{...}>`) didn't satisfy the function's
plain object parameter type, even though the actual fields lined up at
runtime. This never surfaced in `pnpm run dev` because Next.js dev mode
doesn't hard-fail on type errors the way a production build
(`next build`, what Vercel runs) does — dev mode shows them as a
non-blocking overlay and keeps running. Fixed by explicitly
destructuring just the three fields the function needs
(`role`, `content`, `attachments`) into a fresh plain object at the
call site, rather than passing the whole Mongoose document through.
Checked every other `.lean()` usage in the codebase for the same
pattern — all of them use the result inline in a `.map()` rather than
passing it to a separately-typed function, so this appears to have
been the only place the bug existed.

**Seventh follow-up fix:** the very next Vercel build attempt hit a
second, related but distinct type error — `m._id` was typed
`unknown` in `/api/chats/[id]/messages/route.ts`, on a `.lean()`
array result this time (not a raw document passed to a separately-
typed function, which is what the sixth fix addressed). Root cause:
none of the four Mongoose model interfaces (`IMessage`, `IChat`,
`IProject`, `IUser`) declared an `_id` field, even though Mongoose adds
one to every document at runtime — without it in the TypeScript
interface, `_id`'s inferred type on `.lean()` array results can
weaken to `unknown` in some Mongoose/TypeScript version combinations.
All four interfaces now explicitly declare `_id: mongoose.Types.ObjectId`.
The specific failing line also got a small extra safety net
(`String(m._id)` instead of `m._id.toString()` — `String()` accepts
`unknown` without complaint, `.toString()` doesn't) in case the model-
level fix alone isn't sufficient in every environment. Full honesty:
without a working local `next build` in this project's sandbox to
verify against, there's some chance a third call site surfaces the
same `unknown`-`_id` issue on the next deploy attempt — the model-level
fix should prevent it going forward, but every existing `._id.toString()`
call wasn't individually rewritten defensively, since most of them use
`.select()` before `.lean()` and hadn't failed the build, so rewriting
untested working code carried its own risk.

**Eighth follow-up fix:** as anticipated in the note above, the next
build hit a third error — `Parameter 'a' implicitly has an 'any' type`
in the same file, on `.filter((a) => a.type === 'image' ...)`. Same
underlying cause as the `_id` issue: `m.attachments` (a nested
subdocument array) loses precise type information through `.lean()`,
so callback parameters inferred from it fall back to `any`, which
strict mode's `noImplicitAny` rejects at build time. This time, rather
than fixing one call site and waiting for the next build to reveal the
next one, every `.filter((a) => ...)` / `.map((a) => ...)` over
`.attachments` across the whole codebase was searched for and checked:
`/api/chats/[id]/messages`, `/api/library`, and `/api/share/[shareId]`
all had the same unannotated pattern and now explicitly type the
callback parameter as `IAttachment`. Two other places matched the
search but turned out not to need changes after checking their actual
parameter types: `page.tsx`'s attachment handling operates on
`PendingAttachment[]`, a plain (non-Mongoose) interface with no weak-
inference problem; and `/api/chat/route.ts`'s two functions both
declare `attachments: IAttachment[]` directly as an explicit function
parameter rather than inferring it from a `.lean()` result, which is
also unaffected. Whether this is now truly the last one can't be
guaranteed without a working local build to test against, but the
search this time was exhaustive rather than reactive to a single
reported line.

**Ninth follow-up fix:** the next build still failed — same `unknown`
type issue as the sixth fix, but in yet another file
(`/api/chats/route.ts` this time) on `c._id.toString()`. The eighth
fix's "exhaustive search" checked for unannotated `.filter()`/`.map()`
callbacks over `.attachments`, but that search didn't cover the
broader `.toString()` pattern on `._id` / `.projectId` / `.chatId`
that the sixth fix had only partially addressed — it turned out
`.select()` before `.lean()` does **not** reliably preserve strong
typing on `_id` the way earlier fixes assumed, so leaving some
`.toString()` calls "as probably fine" was the mistake. This time
every single `.toString()` call in the codebase was found (16
occurrences across 7 files: `chats`, `projects`, `projects/[id]`,
`chats/[id]`, `chats/[id]/messages`, `library`, `shared-links`, `chat`)
and replaced with `String(...)`, with no exceptions carved out this
time — including ones on non-`.lean()` document instances that were
probably never at risk, since the cost of an unnecessary `String()` is
zero and the cost of guessing wrong again is another failed deploy.
`String()` accepts `unknown` without complaint; `.toString()` requires
TypeScript to already be sure the value has that method, which is
precisely what breaks under `.lean()`'s weaker inference. If a mongoose
`.lean()` value's ID or ObjectId ever needs stringifying anywhere in
this codebase going forward, use `String(x)`, not `x.toString()`.

**Tenth follow-up fix — the actual root cause of this entire chain:**
the next build failed differently: `Property '_id' does not exist on
type '(FlattenMaps<any> & Required<{...`, in
`/api/share/[shareId]/route.ts`. Not `unknown` this time — TypeScript
was now saying the field doesn't exist on the type at all. That's the
clue that finally pointed at what all nine previous fixes had been
dancing around: **string-based `.select('field names here')` calls do
not reliably preserve accurate TypeScript types on `.lean()` results in
this Mongoose/TypeScript version combination** — sometimes narrowing
a field's type to `unknown`, sometimes dropping it from the type
entirely, depending on exactly which fields were listed and in what
order. Every fix from the sixth through the ninth was correctly fixing
individual symptoms (`_id` typed `unknown`, `attachments` typed `any`)
without addressing why they kept recurring in new places. This fix
removes the actual cause: every `.select('...')` string-projection call
in the codebase (8 occurrences across 6 files — `share/[shareId]`,
`projects/[id]`, `chats`, `library` [×2], `shared-links`,
`storage-info` [×2]) has been deleted, so every query now returns the
full lean document instead of a partial, unreliably-typed projection.
The bandwidth/memory cost of fetching a few extra small fields on
Chat/Message documents (none of the removed projections were excluding
anything as large as base64 image data) is not a meaningful concern at
this app's scale, and is a trade worth making for a category of build
failure that has now cost ten rounds of fixes to fully track down.
**If `.select()` is ever reintroduced anywhere in this codebase, use
the object syntax (`.select({ field: 1 })`) and verify with a real
`next build` before considering it safe** — the string syntax is what
caused this whole chain.

**Eleventh follow-up fix:** removing `.select()` everywhere fixed the
`unknown`/`any` type errors, but a real local `pnpm run build` (run
for the first time in this project, rather than relying on Vercel's
build logs one attempt at a time) surfaced one more: `Property '_id'
does not exist on type '(... & Required<{ _id: unknown; }>)[] |
(...)'`. The `[]` in that union is the tell — TypeScript had inferred
that `Chat.findOne({ shareId }).lean()` might return an **array**,
even though `findOne()` (unlike `find()`) can only ever return a single
document or `null`. That spurious array possibility is why the
`if (!chat)` null-check right after it wasn't narrowing `chat` down to
a plain object afterward — narrowing removes `null`/`undefined` from a
union, not an unrelated array variant. Fixed with an explicit generic,
`Chat.findOne<IChat>({ shareId })`, which tells TypeScript definitively
what shape to expect instead of leaving it to infer (incorrectly) from
context. Checked every other `.findOne()` call in the codebase for the
same risk — this was the only one paired with `.lean()`; all the
others operate on the full Mongoose document (needed since they later
call `.save()` to persist edits), which doesn't hit this issue.
**Going forward, running `pnpm run build` locally before pushing is
the faster way to catch this whole category of error** — it surfaces
in seconds to minutes locally versus a full commit-push-wait-for-
Vercel round trip per attempt, which is how this chain of ten fixes
took as long as it did.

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
| Framework | Next.js 15 (App Router), TypeScript |
| Styling | Tailwind CSS |
| Database | MongoDB (Mongoose) — added Step 3 |
| Auth | Clerk — added Step 2 |
| AI | Groq API — text model added Step 5, vision model added Step 8 |
| Document extraction | `pdf-parse` + `mammoth` (Vercel serverless function) — added Step 9 |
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
(Clerk / MongoDB Atlas / Groq console) — a git revert does not undo the
exposure since the key was already visible in the pushed history.
