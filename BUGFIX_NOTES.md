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

**Symptom:** _Protected screens always show 401 even right after signing in._

### Root cause
In client.ts inside the request interceptor (apiClient.interceptors.request.use), the Authorization header is set as `Bearer${accessToken}`. This creates a malformed header without a space between "Bearer" and the token itself (e.g. `Bearerxyz` instead of `Bearer xyz`), which the backend rejects with a 401 status code.

### Applied fix
Modified the request interceptor in client.ts to set `Bearer ${accessToken}` (adding the missing space).

### AI-assisted vs hand-written split
- Investigation: AI-assisted — the agent identified that the authorization scheme string literal was missing a space.
- Fix: Hand-written.

### Commit reference
`fix(api): add space to Bearer token authorization header (BUG-02)`

---

## BUG-03

**Symptom:** _After ~15 minutes the app logs me out instead of refreshing._

### Root cause
In client.ts inside the response interceptor's 401 error handler, the code starts the token refresh promise via `await getOrStartRefresh()`, but then incorrectly re-applies the expired token `tokenBeforeRefresh` to the retried request's Authorization header instead of the new token returned by the refresh call. This makes the retried request fail with 401 again, leading to an immediate local session clearance and logout.

### Applied fix
Modified the response interceptor in client.ts to capture the newly generated access token returned by `await getOrStartRefresh()` and set it as the Authorization header for the retried request.

### AI-assisted vs hand-written split
- Investigation: AI-assisted — analyzed the 401 catch block and noticed tokenBeforeRefresh was being re-applied to the retried request's headers.
- Fix: AI-assisted — generated the code to store the return value of getOrStartRefresh() and apply it to originalRequest.headers.

### Commit reference
`fix(api): apply refreshed access token to retried requests (BUG-03)`

---

## BUG-04

**Symptom:** _Toggling a favorite shows it as favorited, then it silently flips back / the wrong game gets favorited._

### Root cause
In favoritesReducer.ts, the revert helper (which rolls back optimistic state updates when network requests fail) is defined but returns the list of games exactly as is (return games.map((game) => game)). It never resets the targeted game's isFavorite flag to its previous boolean value.

### Applied fix
Modified the revert function in favoritesReducer.ts to call applyToggle(games, gameId, prevValue), resetting the game's favorite state to prevValue on failure.

### AI-assisted vs hand-written split
- Investigation: AI-assisted — identified that revert returned unchanged mapped items.
- Fix: Hand-written.

### Commit reference
`fix(favorites): implement correct state rollback in revert reducer (BUG-04)`

---

## BUG-05

**Symptom:** _Game cards render blank titles/categories on the detail screen._

### Root cause
In gameDisplay.ts inside the mapping function toDisplayGame, the category and difficulty properties are read directly from legacy fields (game as any).category and (game as any).difficulty. The mock backend returns these legacy fields as null and instead provides category/difficulty details inside categoryConfig and difficultyConfig objects. Because of this, categories and difficulties rendered empty.

### Applied fix
Modified toDisplayGame in gameDisplay.ts to derive category and difficulty values using the provided readConfigLabel helper on game.categoryConfig and game.difficultyConfig respectively.

### AI-assisted vs hand-written split
- Investigation: AI-assisted — read the Game interface in types.ts, comparing it to the mock backend database schemas and the incorrect mapping in gameDisplay.ts.
- Fix: Hand-written.

### Commit reference
`fix(ui): derive display fields from category and difficulty configs (BUG-05)`

---

## BUG-06

**Symptom:** _The catalog spinner never disappears even after data loads (or it crashes on empty results)._

### Root cause
1. In loadFirstPage of CatalogScreen.tsx, the catch block does not invoke setLoading(false). If a request fails, loading remains true forever.
2. If the response returns an empty or undefined data list, normalizeListResult or items.length crashes because it tries to read properties on undefined items.

### Applied fix
1. Added a finally block in loadFirstPage to guarantee that setLoading(false) is always invoked.
2. Updated normalizeListResult to safely default items to [] and total to null if the response object or its inner list is missing.

### AI-assisted vs hand-written split
- Investigation: AI-assisted — spotted the unhandled catch state loading leak and the crash vector in normalizeListResult.
- Fix: AI-assisted — generated the finally block restructuring.

### Commit reference
`fix(catalog): handle catalog fetch failures and empty items safely (BUG-06)`
