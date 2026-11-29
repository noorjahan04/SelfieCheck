# AI log

Tools used: Claude (chat) for planning, code and tests. Below are the three things the brief
asks for: three prompts and what I changed, one place the AI was wrong, and one design decision
I made myself.

---

## Three prompts and what I changed

### 1. "Write the maker-checker rules as tests first: the first decider cannot confirm, a final decision cannot change, and sending back needs a comment"

- **Prompt:** turn rules R2 to R5 from the brief into tests first, then write the code that
  makes them pass.
- **What the AI gave:** `server/src/domain/workflow.ts` with a table of allowed status moves
  (`ALLOWED_TRANSITIONS`), `assertCanRecordDecision` and `assertCanConfirm`, and the tests in
  `workflow.test.ts`. If the person who confirms is the same person who made the first decision,
  the server answers 403 `SAME_PERSON`. A final status has no moves out of it.
- **What I changed or checked:** I compared the table line by line with the status diagram in
  section 3.2 of the brief (Link sent → Submitted or Expired, Submitted → Pending approval,
  Pending approval → Final approved, Final rejected, or back to Submitted). I checked that
  skipping the second person (Submitted → Final) is blocked, and that the error messages are
  written in plain words a reviewer can understand. I ran `npm test` to see them pass.

### 2. "When a selfie is taken, show an error if two people are in it"

- **Prompt:** detect faces with a library when the selfie is taken; two faces must give an error.
- **What the AI gave:** the photo is checked right after *Take photo* and the customer stays on
  the camera with a message; the server also refuses `faceCount ≠ 1` and covered faces (before,
  the server only added risk points).
- **What I changed or checked:** I tried the camera with one person, with two people in the
  frame, and with a hand over the face, and checked that the customer stays on the camera screen
  with a clear message each time. I also read `customerLinks.ts` to confirm the same rule runs
  on the server through `evaluateQuality`, not only in the browser.

### 3. "Tell the customer exactly what is wrong with a bad photo: too dark, too blurry, face too far or cut off"

- **Prompt:** each photo problem needs its own short, plain message and a way to retry
  (requirement F3).
- **What the AI gave:** `shared/src/imageQuality.ts`. It measures brightness and sharpness from
  the pixels (a Laplacian variance for blur), keeps every threshold in `QUALITY_THRESHOLDS`, and
  has a `QUALITY_MESSAGES` table where each problem has a title, a fix, and a short live hint.
  The same code runs on the phone and on the server.
- **What I changed or checked:** I tested my own dark and blurry selfies against the numbers in
  `QUALITY_THRESHOLDS` and adjusted them where a normal photo was wrongly refused. I read the
  messages and shortened them so a non-technical customer knows what to do next.

---

## One place the AI was wrong

The AI made the face check sound fully enforced. While reading the server code I saw that the
server cannot detect faces itself: it only receives the `faceCount`, `faceScore` and
`faceCovered` values the phone sends (`customerLinks.ts`), refuses a bad count, and adds risk
points. So someone calling the API directly could send `faceCount: 1` with any image. I found
this by reading the route code, not from the browser, where it looks like it works. I did not
hide it: it is written in the README under *Known gaps*, and the risk score still flags
duplicate photos, very fast submits and many selfies from one network.

---

## One design decision I made myself

**Risk is a sum of points with two thresholds** (`server/src/domain/risk.ts`).

- Each signal (duplicate photo, face count, covered face, dark or blurry photo, fast submit,
  many retries, many selfies from one network) is a small separate rule that returns a reason
  and points. The score is the total, capped at 100. Under 25 is Low, 25 to 59 is Medium,
  60 and above is High (`RISK_LEVEL_THRESHOLDS`).
- **Why:** the reviewer can see exactly which reasons produced the level, and each reason is
  written in plain language. One weak signal alone should not block someone (a slightly dark
  photo is 10 points), but an identical duplicate (60 points) is High on its own.
- **How I would change it live:** to make a signal stricter or softer, change its `points`; to
  change how cautious the whole system is, move the two thresholds; to add a signal, add one
  function to the `rules` list. Nothing else changes.
- **Trade-off I accept:** the point values are my judgement, not trained on real fraud data.
  The README says so.