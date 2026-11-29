# SelfieCheck

A customer submits a live selfie from a personal link. Two members of staff then review it:
a **reviewer** records a first decision, and a **different approver** confirms it or sends it
back. Every selfie arrives with a **risk level (Low / Medium / High), a score and plain-language
reasons**.

Built for the SelfieCheck frontend take-home. Stack: TypeScript, React + Vite, Material UI,
tss-react, Redux Toolkit, React Router, Axios, React Hook Form, Vitest + React Testing Library,
ESLint + Prettier. Backend: small Express server with a **JSON file as the database** (no
PostgreSQL, no Docker, no cloud account).


## Requirements coverage

Every **Must**, **Should** and **Nice** item from the brief, and where to find it in the code.

| ID | Requirement | Priority | Status | Where |
| -- | ----------- | -------- | ------ | ----- |
| F1 | Personal link + live selfie | Must | Done | `server/src/routes/staffLinks.ts`, `customerLinks.ts`; `client/.../customer/CustomerFlowPage.tsx`, `steps/CameraStep.tsx` |
| F2 | Link single-use, time-limited, safe | Must | Done | `server/src/domain/linkToken.ts`, `routes/customerLinks.ts` |
| F3 | Say what is wrong with a bad photo, allow retry | Must | Done | `shared/src/imageQuality.ts`, `camera/useLiveCheck.ts`, `steps/CameraStep.tsx` |
| F4 | Success page with reference number | Must | Done | `steps/SuccessStep.tsx`, `shared/src/reference.ts` |
| F5 | Friendly page for used / expired / unknown link | Should | Done | `steps/LinkProblemStep.tsx` |
| F6 | Help when camera is blocked or missing | Nice | Done | `steps/CameraHelp.tsx` |
| F7 | Staff sign-in, role rules enforced beyond the screens | Must | Done | `server/src/http/auth.ts`, `shared/src/permissions.ts`, `features/auth/RequirePermission.tsx` |
| F8 | Search, filter, page through the queue | Nice | Done | `features/queue/*`, `server/src/domain/search.ts` |
| F9 | Large selfie beside details, risk and reasons | Nice | Done | `features/submission/SelfieViewer.tsx`, `RiskPanel.tsx`, `ApplicantDetails.tsx` |
| F10 | Record a decision with reasons | Must | Done | `features/submission/DecisionForm.tsx`, `routes/submissions.ts` |
| F11 | Decision not final until a different person confirms / sends back | Must | Done | `server/src/domain/workflow.ts`, `features/submission/ApprovalForm.tsx` |
| F12 | More justification for higher risk | Must | Done | `shared/src/justification.ts` (used by form **and** server) |
| F13 | Record key actions (who, what, when, why) | Nice | Done | `server/src/services/audit.ts` |
| F14 | History per submission | Nice | Done | `features/submission/HistoryTimeline.tsx`, `GET /api/submissions/:id/history` |

| Rule | What it says | Enforced in | Test |
| ---- | ------------ | ----------- | ---- |
| R1 | Link is single-use, expires, not guessable | `linkToken.ts`, `customerLinks.ts` (re-checked inside the transaction) | `linkToken.test.ts`, `api.rules.test.ts` |
| R2 | Not final until a second person confirms | `workflow.ts` | `workflow.test.ts`, `api.rules.test.ts` |
| R3 | First decider cannot confirm | `workflow.ts` `assertCanConfirm` | `workflow.test.ts`, `api.rules.test.ts` |
| R4 | Send back needs a comment, reviewer sees it | `justification.ts`, `submissionView.ts` | `justification.test.ts`, `api.rules.test.ts` |
| R5 | Final cannot change | `workflow.ts` | `workflow.test.ts`, `api.rules.test.ts` |
| R6 | Riskier → more justification | `justification.ts` | `justification.test.ts`, `api.rules.test.ts` |
| R7 | Rules hold even if the UI is bypassed | `requirePermission` on every staff route | `permissions.test.ts`, `api.rules.test.ts`, `RequirePermission.test.tsx` |
| R8 | Audit record: who, what, when, why; append only (no API route edits or deletes it) | `audit.ts` | not tested yet (see Known gaps) |

Screens: **C1–C5** are `WelcomeStep`, `CameraStep`, `PhotoResultStep`, `SuccessStep`, `LinkProblemStep`.
**I1–I5** are `LoginPage`, `QueuePage` (review and approval), `SubmissionDetailPage`,
`NotAllowed` and `NotFoundPage`. The staff home screen is `DashboardPage`. Screen states
(loading / empty / error / not allowed) come from `components/PageState.tsx`, `NotAllowed.tsx`
and `RequirePermission.tsx`.

---

## 1. Run it

You need **Node.js 20 or newer** and a laptop webcam. Nothing else.

```bash
npm install
npm run dev
```

- Staff app: <http://localhost:5173/staff/login>
- API: <http://localhost:4000> (the Vite dev server forwards `/api` to it)

The first time the server starts it creates `server/.env` and fills `server/data/` with demo
accounts and demo applicants (takes a few seconds). The three fresh customer links are printed
in the server terminal. To start again from clean demo data at any time:

```bash
npm run setup
```

> **Links expire after 30 minutes and work only once.** If a printed link says "expired" or
> "already used", create a new one from the staff app (**New link**) or run `npm run setup`.

### Other commands

| Command                              | What it does                              |
| ------------------------------------ | ----------------------------------------- |
| `npm test`                           | Runs all tests (shared, server, client)   |
| `npm run lint`                       | ESLint, fails on any warning              |
| `npm run typecheck`                  | TypeScript in all three packages          |
| `npm run format`                     | Prettier                                  |
| `npm run build --workspace client`   | Type-checks and builds the client         |

### Sign in (demo accounts)

| Role                | Email                        | Password       |
| ------------------- | ---------------------------- | -------------- |
| Reviewer            | `reviewer@selfiecheck.test`  | `Reviewer123!` |
| Reviewer (second)   | `reviewer2@selfiecheck.test` | `Reviewer123!` |
| Approver            | `approver@selfiecheck.test`  | `Approver123!` |
| Lead (both roles)   | `lead@selfiecheck.test`      | `Lead123!`     |

In development the sign-in page also has one-tap buttons that fill these in.
The "Lead" account has both roles on purpose: it can record a decision, but it can never confirm
its own.

### Try the whole flow in two minutes

1. Sign in as **Riya (reviewer)** → **New link** → enter a name → copy the link.
2. Open the link in another tab (or a private window). Allow the camera. Take a selfie.
   Try two faces, a covered face or a dark room first to see the errors. Send a good one and
   note the reference number (for example `SC-0022`).
3. Back in the reviewer's **Review queue**, open it, look at the selfie and risk, record a
   decision with reasons and a comment.
4. Sign out, sign in as **Aman (approver)**, open the **Approval queue**, confirm or send back
   with a comment.
5. Open the same link again: it now says "This link has already been used".

> The camera only works on `localhost` or HTTPS. To try it on a real phone you need an HTTPS
> tunnel; on the laptop, the browser's phone-size view is enough to check the layout.

---

## 2. What the customer sees (mobile first)

`/s/:token` → Welcome and tips → Live camera → Photo result → Success with a reference number.
A used, expired or unknown link shows a friendly "link problem" page. Only the first name is
shown.

- **Live selfie only.** The photo comes straight from `getUserMedia`. There is no file picker.
- **Bad photos are caught at the moment the photo is taken.** While the camera is open, a live
  hint tells the customer what to fix. When they tap *Take photo*, the photo is checked
  immediately and, if it is not usable, **the customer stays on the camera with a plain
  message** instead of moving on:
  no face · **more than one face (two people)** · face covered (hand, mask) · too far · too
  close · cut off · off-centre · too dark · too bright · face in shadow · blurry.
- The same checks run again on the server, so a bypassed screen cannot slip a bad photo through.
- A camera that is blocked or missing shows steps to fix it (`CameraHelp`).
- Works on a 360 px wide phone: large tap targets, sticky action bar, no sideways scrolling.

## 3. What staff see (desktop first)

- **Sign in** with email and password.
- **Dashboard** with how many selfies wait in *your* queues (split by risk), how long the oldest
  has waited, and a shortcut to create a link.
- **Review queue** (reviewer): search by name or reference, filter by risk, newest first, paged.
- **Approval queue** (approver): same tools; the approver's own decisions are marked.
- **Submission detail**: large zoomable selfie next to applicant details, risk level, score and
  reasons; decision form (reviewer) or confirm / send-back form (approver); history timeline.
- **Not allowed** and **Page not found** pages.
- Every screen has loading, empty, error (with Retry) and not-allowed states.

---

## 4. Key decisions

| Topic | Decision | Why |
| ----- | -------- | --- |
| Database | One JSON file (`server/data/db.json`) plus one JPEG per selfie, all changes inside a `transaction()` | The brief says a file is enough. Every transaction callback is synchronous (the slow photo work with `sharp` happens before it), so Node runs it to the end before handling the next request. "A link works once" and "second person confirms" cannot be raced. If a transaction throws, the database is not changed. |
| Risk score | Add up points per signal, cap at 100. **High ≥ 60, Medium ≥ 25, otherwise Low.** | Simple enough to explain and to change live (`server/src/domain/risk.ts`). |
| Where the rules live | In the **server** (and in `shared/` where the browser needs the same rule to show errors early) | The UI only mirrors the rules. Calling the API directly gets the same answers (R7). |
| Comment lengths | Low 10 chars, Medium 30, **High 80 + tick that every risk reason is addressed**; approver confirm needs 20 chars only for High; send-back always needs 10 | Must grow with risk and be enforced beyond the form (`shared/src/justification.ts`). |
| Link | 32 random bytes, only a SHA-256 **hash** is stored, 30 minutes, one use | Cannot be guessed, and a database leak does not leak working links. |
| Send back | Clears the first decision, keeps the comment visible to the reviewer ("Sent back" chip + notice on the detail page) | R4. The history keeps the old decision. |
| Face / hand detection | Google **MediaPipe** (`@mediapipe/tasks-vision`), running in the browser from local files | Free, open source, no cloud. Detection happens where the camera is, which gives instant feedback. |
| Seed images | Cartoon faces drawn with `sharp` | The brief says not to use photos of strangers. |

## 5. How the app state is organised

```
client/src
  api/            axios instance + one small function per endpoint; error → ApiError
  store/          configureStore, typed hooks, RequestStatus; logout resets the whole store
  features/
    auth/         authSlice (session, login), RequireSession, RequirePermission, LoginPage
    dashboard/    dashboardSlice (queue counts), DashboardPage
    queue/        queueSlice (filters, page, data per queue), table (desktop) / cards (tablet)
    submission/   submissionSlice (detail, history, actions), detail components
    links/        linksSlice (create link)
    customer/     customerSlice (link check + upload), camera/ (hooks + MediaPipe), steps/
  components/     shared pieces: PageState (loading/empty/error), RiskBadge, StatusChip...
shared/src        rules used by both sides: permissions, justification, image quality, reference
```

- Fetched data lives in Redux; every request goes through one `apiThunk` helper that turns any
  failure into a plain `ApiError`.
- Slices keep `status` (`idle | loading | succeeded | failed`) so every screen can show its
  loading, error and empty states.
- The queue ignores out-of-date responses (`latestRequestId`), so fast typing never shows old
  results.
- Forms use React Hook Form; server validation errors are shown on the matching field.
- Pages are lazy-loaded so the customer's phone does not download the staff app.

## 6. Backend: how the rules are enforced (and what is simplified)

| Rule | Where it is enforced |
| ---- | -------------------- |
| R1 one-time, time-limited, unguessable link | `domain/linkToken.ts` (state), `routes/customerLinks.ts` (checked again **inside** the transaction) |
| R2 / R5 not final until a second person confirms; final cannot change | `domain/workflow.ts` (allowed moves only) + status re-checked inside the transaction |
| R3 first decider cannot confirm | `domain/workflow.ts` `assertCanConfirm` (403) and again inside the transaction |
| R4 send back needs a comment the reviewer sees | `shared/justification.ts`, `submissionView.ts` (`sendBack`) |
| R6 more risk → more justification | `shared/justification.ts`, used by `routes/submissions.ts` |
| R7 rules hold without the UI | `http/auth.ts` `requirePermission` on every staff route, based on `shared/permissions.ts` |
| R8 history who / what / when / why | `services/audit.ts` — append only; no API route edits or deletes it |

Passwords are hashed with bcrypt. The session is a signed JWT in an `httpOnly` cookie.

**Simplified / not built:** no real database or migrations, no rate limiting, no password reset,
no CSRF token (cookie is `sameSite=lax`), no email or SMS (links are shown on screen), the whole
file is rewritten on every change (fine for a demo, not for production). The audit log lives in
the same JSON file, so someone with file access could change it; a real system would use a
write-once store.

---

## 7. Fraud checks

The checks **help the reviewer, they do not decide**. Every result is a hint with a reason.

### Built

| Threat | Check | How |
| ------ | ----- | --- |
| Poor or unusable photo | Face found, **exactly one face**, face not covered, placement, brightness, backlight, blur | MediaPipe face + hand detection in the browser; brightness and sharpness measured again on the server with `sharp`. Anything unusable is refused with its own message. |
| Same selfie used more than once | **Difference hash** (dHash, 64 bits) compared with every earlier selfie. ≤ 4 bits different = "Same photo as SC-0007" (+60), ≤ 10 = "Very similar photo" (+35) | Catches re-uploads, re-compression, small crops. |
| Suspicious behaviour | Sent unusually fast after opening the link (+20), many retries (+15), many selfies from the same network in one hour (+25) | Three signals (the brief asks for at least one). |

Other risk points: face check could not run (+15), face check found a wrong number of faces but
the photo was still sent (+40), hand or object over the face (+45), face unsure (+25), dark (+10),
slightly blurry (+10). Level: **High ≥ 60, Medium ≥ 25, Low below.** Every submission shows the word
(not only a colour), the score and the reasons in the queue and on the detail page. If nothing is
found it says "No risk signals found".

### Explain only (not built, on purpose)

- **Photo of a photo or a screen.** Free tools cannot tell this reliably (moiré patterns, glare
  and screen borders vary a lot). A fake alert would teach reviewers to ignore alerts. With more
  time: a trained anti-spoofing model, or asking for a random head turn.
- **Edited or AI-generated face.** Needs a trained detector that goes out of date quickly and
  produces false positives on good compression. With more time: a paid or open model as one more
  *hint*, never as a decision.
- **Fake camera feed (virtual webcam).** Needs a native app or device attestation; a browser
  cannot prove where the pixels came from.

### Honest limits

- Face and hand detection run **on the customer's device**. The server re-checks brightness,
  sharpness and the reported face numbers, but it **cannot** see the faces itself, so a technical
  person could report "1 face" for a photo with two. The real fix is to run the same detector on
  the server (or a face model in Node) — I did not, to keep the backend small.
- The image hash finds the same or a very similar *picture*. It does **not** find two different
  photos of the same *person* (that needs face embeddings and privacy thought).
- "Same network" is only the IP address: an office or a mobile network can look like a fraud ring.
- A hand covering the face is a guess from hand landmarks; sunglasses or a mask are caught only
  when MediaPipe fails to find a face.
- Thresholds were set by hand, not from real data.

---

## 8. Demo: how the system treated my own test selfies

All photos below are my own. Screenshots are in the [`screenshots/`](screenshots) folder.
A photo that is refused on the camera screen never reaches the queue, so it gets no risk level.

| What I captured | What the system did | Screenshot | Agree? |
| --------------- | ------------------- | ---------- | ------ |
| Good selfie, one face, good light | Accepted. Low risk, "No risk signals found" | [selfie.png](screenshots/selfie.png) | Yes |
| Too dark (lights off) | Refused on the camera screen: "Photo is too dark" | [dark.png](screenshots/dark.png) | Yes |
| No face (camera pointed at the wall) | Refused: "We can't see your face" | [no-face.png](screenshots/no-face.png) | Yes |
| Face covered (hand over face) | Refused: "Part of your face is covered" | [cover.png](screenshots/cover.png) | Yes |
| Two people in the frame | Refused: "More than one face" | [both.png](screenshots/both.png) | Yes |
| Face too close to the camera | Refused: "You are too close" | [close.png](screenshots/close.png) | Yes |
| Face too far from the camera | Refused: "You are too far away" | [far.png](screenshots/far.png) | Yes |
| Face not in the centre | Refused: "Your face is not in the middle" | [not-center.png](screenshots/not-center.png) | Yes |



## 9. Known gaps

- **Server-side face detection is missing** (see *Honest limits*): the server trusts the face
  count the phone reports.
- Not tested on a real phone over HTTPS; layout was checked in the browser's phone view only.
- Not built: gallery upload (forbidden by the brief), liveness / biometric match, screen-photo
  and AI-image detection, real email / SMS, deployment.
- No automated test drives the real camera; the camera screens are checked by hand.
- The audit log (R8) has no test of its own yet.
- Component tests cover the shared building blocks (risk badge, page states, link problem page,
  screen guard). The big forms (`DecisionForm`, `ApprovalForm`) are covered by the server tests
  of the same rules, not by their own component tests.

## 10. Tests

Business rules are covered by Vitest tests next to the code:

| Where | What it proves |
| ----- | -------------- |
| `shared/` | permissions per role, justification by risk level, image quality + face rules, reference numbers |
| `server/src/domain/` | allowed status moves, second-person rule, single-use / expired links, risk level and reasons, image hash, search |
| `server/src/store/` | the JSON store saves, reloads, rolls back and uses safe file names |
| `server/src/http/api.rules.test.ts` | the real API, called directly: R1 links, R7 roles, R2/R3/R4/R5 maker-checker, R6 justification |
| `client/src/**/*.test.tsx` | React Testing Library: risk shown as a word, loading / error / empty states, link-problem page, screen guard |
| `client/src/lib/` | zoom maths, "waiting" text |

```bash
npm test            # everything
npm run lint        # ESLint, no warnings allowed
npm run typecheck   # TypeScript in all three packages
```

## 11. Git history

The commit history shows the work in small steps. To see it:

```bash
git log --oneline
```

## 12. If something goes wrong

| Problem | Fix |
| ------- | --- |
| `npm install` fails on `sharp` | Use Node 20 or newer; delete `node_modules` and run `npm install` again |
| Port 4000 or 5173 is busy | Stop the other program using it (the Vite proxy expects the API on port 4000) |
| Camera does not start | Open `http://localhost:5173` (not an IP address), allow the camera, close other apps using it |
| Server says `Missing environment variable JWT_SECRET` | Run `npm run setup` |
| Demo data looks messy | `npm run setup` resets accounts and applicants |
| A customer link says "expired" or "already used" | Create a new link in the staff app, or run `npm run setup` |
| Face check never finishes | Check that `client/public/mediapipe/wasm` exists (copied by `npm install`) and that `client/public/models` has the two model files; run `npm install` again |