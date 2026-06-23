# Bug-Fix Notes

> **How to use this file (candidate instructions)**
>
> The starter ships with six documented, intentionally-seeded bugs: `BUG-01` through `BUG-06`.
> Their observable symptoms are listed in [`BUGS.md`](./BUGS.md) (symptom-only — no root cause or fix).
>
> For **each** bug you fix:
> 1. Fill in the matching section below — replace every `TODO` placeholder with your own findings.
>    - **Root cause**: what was actually wrong in the code (file + reason), not just the symptom.
>    - **Applied fix**: the change you made to correct it.
>    - **AI-assisted vs hand-written split**: which parts of the investigation/fix were produced with
>      AI tooling (the agent, Skills, Hooks, MCP, Steering) and which parts you wrote by hand. Be specific.
>      If no AI tooling was used for a bug, write "None — hand-written" explicitly.
> 2. Commit the fix as its **own separate** [Conventional Commit](https://www.conventionalcommits.org/)
>    using the `fix:` type and referencing the bug identifier, for example:
>    ```
>    fix(auth): persist tokens to secure storage so session survives restart (BUG-01)
>    ```
>    Keep one bug per commit so each fix is a coherent, self-contained change.
>
> Leave a bug's section as `TODO` only if you did not fix it.

---

## BUG-01

**Symptom:** _After entering a valid OTP I'm briefly signed in, but on app restart I'm always logged out._

### Root cause
In authStore.ts at useAuthStore.setSession, the action successfully sets the session tokens and user state in memory, but it does not persist them to the device's secure storage. As a result, when the app restarts and runs the hydrate method, SecureStore returns null for the keys, causing the auth status to fallback to unauthenticated.

### Applied fix
Modified setSession inside authStore.ts to write accessToken, refreshToken, and the serialized user object to SecureStore using persistItem inside a Promise.all call before updating the in-memory state.

### AI-assisted vs hand-written split
- Investigation: AI-assisted — the agent read the authStore.ts file and spotted that setSession was missing any calls to persistItem compared to setAccessToken.
- Fix: AI-assisted — generated the Promise.all code block to serialize the user payload and store the credentials under the appropriate secure store keys.

### Commit reference
`fix(auth): persist tokens to secure storage on login (BUG-01)`

---

## BUG-02

**Symptom:** _See `BUGS.md` (BUG-02)._

### Root cause
TODO

### Applied fix
TODO

### AI-assisted vs hand-written split
TODO

### Commit reference
TODO _(e.g. `fix(...): ... (BUG-02)`)_

---

## BUG-03

**Symptom:** _See `BUGS.md` (BUG-03)._

### Root cause
TODO

### Applied fix
TODO

### AI-assisted vs hand-written split
TODO

### Commit reference
TODO _(e.g. `fix(...): ... (BUG-03)`)_

---

## BUG-04

**Symptom:** _See `BUGS.md` (BUG-04)._

### Root cause
TODO

### Applied fix
TODO

### AI-assisted vs hand-written split
TODO

### Commit reference
TODO _(e.g. `fix(...): ... (BUG-04)`)_

---

## BUG-05

**Symptom:** _See `BUGS.md` (BUG-05)._

### Root cause
TODO

### Applied fix
TODO

### AI-assisted vs hand-written split
TODO

### Commit reference
TODO _(e.g. `fix(...): ... (BUG-05)`)_

---

## BUG-06

**Symptom:** _See `BUGS.md` (BUG-06)._

### Root cause
TODO

### Applied fix
TODO

### AI-assisted vs hand-written split
TODO

### Commit reference
TODO _(e.g. `fix(...): ... (BUG-06)`)_
