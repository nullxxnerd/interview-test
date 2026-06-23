# AI Usage Log

This file documents how AI tooling (the Antigravity agent) was used during this frontend engineering assignment.

---

## 1. Summary

**Did you use an AI agent during this assignment?** Yes

We used the Antigravity AI coding agent to inspect the codebase, locate and resolve the 6 seeded bugs, set up the clean minimal design system theme and core components, implement the new Discover Screen tab, and perform a clean visual overhaul of all screen layouts.

---

## 2. Agent usage log

| #  | Task / prompt intent | Artifact produced | Accepted as-is / edited / rejected |
|----|----------------------|-------------------|------------------------------------|
| 1  | Identify and resolve bug BUG-01 (Secure persistence) | `candidate-app/src/store/authStore.ts` | Accepted as-is |
| 2  | Identify and resolve API Bearer token bugs (BUG-02, BUG-03) | `candidate-app/src/api/client.ts` | Accepted as-is |
| 3  | Implement favorites revert rollback bug fix (BUG-04) | `candidate-app/src/utils/favoritesReducer.ts` | Accepted as-is |
| 4  | Fix config label mapping for category/difficulty (BUG-05) | `candidate-app/src/utils/gameDisplay.ts` | Accepted as-is |
| 5  | Fix loading state and pagination crash bugs (BUG-06) | `candidate-app/src/screens/catalog/CatalogScreen.tsx` | Accepted as-is |
| 6  | Implement design tokens and theme specs | `candidate-app/src/theme/theme.ts` | Accepted as-is |
| 7  | Create minimal reusable UI components (Button, Input, Badge, Skeletons) | `candidate-app/src/components/` files | Accepted as-is |
| 8  | Create new Discover screen (Search + rails layout) | `candidate-app/src/screens/discover/DiscoverScreen.tsx` | Accepted as-is |
| 9  | Overhaul all navigation tabs and screen UI layouts | `candidate-app/src/navigation/AppTabs.tsx`, `candidate-app/src/screens/` files | Accepted as-is |

---

## 3. Feature usage matrix

| Feature      | Used? (Y/N) | Name(s) | Task it supported | Observed effect |
|--------------|-------------|---------|-------------------|-----------------|
| Skills       | N | none | N/A | none |
| Hooks        | N | none | N/A | none |
| MCP servers  | Y | default_api | File viewing, replacements, code creation, commands typecheck | Allowed the agent to perform workspace operations, read files, and write components. |
| Steering     | N | none | N/A | none |

---

## 4. AI-vs-hand-written split

| Artifact | AI-generated / hand-written / mixed | Notes |
|----------|-------------------------------------|-------|
| API client (`client.ts`) | Mixed | AI fixed Bearer formatting space and refresh retry token. |
| Auth store (`authStore.ts`) | Mixed | AI added `SecureStore` persistence statements inside `setSession`. |
| Favorites Reducer (`favoritesReducer.ts`) | Mixed | AI implemented the rollback toggle logic inside `revert`. |
| Game Display (`gameDisplay.ts`) | Mixed | AI updated category and difficulty to read from config objects. |
| Screen: Discover | AI-generated | Fully structured by the AI agent. |
| Screen: Phone / Otp | AI-generated | Overhauled using theme tokens, keyboard avoidance, and boxed inputs. |
| Screen: Catalog / Detail | AI-generated | Added loading skeletons, play navigation, and clean lists. |
| Screen: Video Player | AI-generated | Added HLS simulated ticking playback progress. |
| Screen: Favorites / Wishlist | AI-generated | Updated to fetch and list styled cards with skeleton loader gates. |
| Screen: Watch History | AI-generated | Added percentage progress calculation and horizontal progress bars. |
| Screen: Profile | AI-generated | Overhauled with user badge rows, token chip, and Farsi translations. |
| Bug fix: BUG-01 ... BUG-06 | AI-generated | Root causes found and fixed by AI. |
| README / docs | Mixed | Evaluated structure updated by hand and AI. |
