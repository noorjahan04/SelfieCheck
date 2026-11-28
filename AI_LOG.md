# AI log

The brief asks for three things: **three prompts and what I changed in the output**, **one place
the AI was wrong and how I found it**, and **one design decision I made myself**.

> Everything marked **✍️ Your turn** must be written by you, in your own words, from what you
> really did. On the call you will be asked about every line, so do not leave these empty and do
> not copy them from someone else.

## Three prompts and what I changed

### 1. "Remove unnecessary files and PostgreSQL"

- **Prompt:** remove PostgreSQL, remove unnecessary files, and make it run without a database.
- **What the AI gave:** a JSON-file store (`server/src/store/jsonStore.ts`) with a
  `transaction()` helper; every route rewritten on top of it; the Prisma folder, migrations and
  the committed `.env` and `dist/` removed; auto-seeding on first start.
- **✍️ Your turn, what I changed or checked:** for example: read `jsonStore.ts` line by line;
  checked that the "link works once" check happens *inside* the transaction; ran `npm test` and
  the demo flow. Write only what you really did.

### 2. "When a selfie is taken, show an error if two people are in it"

- **Prompt:** detect faces with a library when the selfie is taken; two faces must give an error.
- **What the AI gave:** the photo is checked right after *Take photo* and the customer stays on
  the camera with a message; the server also refuses `faceCount ≠ 1` and covered faces (before,
  the server only added risk points).
- **✍️ Your turn, what I changed or checked:** for example: tested with two people, with a poster
  of a face, with the model failing to load.

### 3. "Make the sign-in page and dashboards good"

- **Prompt:** improve the sign-in page, the reviewer / approver dashboards and overall UI.
- **What the AI gave:** a two-column sign-in page, a dashboard with queue counts split by risk
  (`GET /api/submissions/summary`), a Dashboard link in the navigation.
- **✍️ Your turn, what I changed or checked:** for example: the colours, the wording, what you
  removed because it was too much.

## One place the AI was wrong

**✍️ Your turn.** Write one real example you found while running the app: something that looked
right in the code but behaved differently in the browser, and how you found it (a test, the
console, clicking through). A short, honest, specific story is better than a big one.

## One design decision I made myself

**✍️ Your turn.** One decision that is yours, with the reason. Ideas that match this code:

- why risk is a **sum of points with two thresholds** (`server/src/domain/risk.ts`), and how you
  would change it live if asked;
- why only a **hash of the link** is stored (`domain/linkToken.ts`);
- why the **server repeats the photo checks** the phone already did;
- why the rules live in `shared/` and not only in the forms.

## Extra: tests added with AI help

- `server/src/http/api.rules.test.ts` calls the real API to prove R1, R3, R5, R6 and R7 hold
  without the UI.
- `client/src/**/*.test.tsx` use React Testing Library for the risk badge, page states, link
  problem page and the screen guard.
- **✍️ Your turn:** run `npm test`, read each new test once, and note here anything you changed
  or had to fix.
