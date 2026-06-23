# JamJoys Frontend Client — Candidate Submission

This repository contains the candidate submission for the JamJoys React Native (Expo) frontend client. All seeded bugs have been resolved, and the entire app's UI has been overhauled into a clean, modern, flat illustrative style (inspired by **Duolingo's flat, bold, minimal visual aesthetic**).

---

## 1. Prerequisites & Run Commands

To run this application, you must have the following tooling installed:

*   **Node.js**: `v18.0.0` or higher (tested on `v20.x`)
*   **Package Manager**: **Bun** (`v1.x` or higher) — used instead of npm for faster installs
*   **Expo Go**: Installed on a physical iOS/Android device, or an active Android Emulator / iOS Simulator.

### Installation

Navigate to the project directory and install the client dependencies:

```bash
cd candidate-app
bun install
```

### Running the App

1.  **Start the Mock Backend** (in a separate terminal tab):
    ```bash
    cd mock-backend
    node server.js
    ```
    *Note: Keep an eye on this terminal to view generated OTP codes for testing.*

2.  **Start the React Native Client**:
    ```bash
    cd candidate-app
    bun start
    ```

3.  **Launch on Device/Emulator**:
    *   Scan the QR code printed in the terminal using the **Expo Go** app on your physical device.
    *   Press `a` to open in an Android Emulator.
    *   Press `i` to open in an iOS Simulator.

---

## 2. Backend Base URL & Environment Configuration

The client discovers the NestJS mock backend via the `EXPO_PUBLIC_API_BASE_URL` environment variable.

### Configuration steps:

1.  Create a local `.env` file in the `candidate-app/` folder by copying the example:
    ```bash
    cd candidate-app
    cp .env.example .env
    ```
2.  Edit `.env` and configure the base URL:
    *   **Emulators**: Use `http://localhost:3000` (or `http://10.0.2.2:3000` for Android Emulator).
    *   **Physical Devices**: Replace `localhost` with your computer's local network LAN IP (e.g. `http://192.168.1.50:3000`).

| Variable | Required | Description | Example |
| --- | --- | --- | --- |
| `EXPO_PUBLIC_API_BASE_URL` | Yes | Base URL of the running backend | `http://192.168.1.50:3000` |

---

## 3. Project Structure & State Management

### Folder Tour
```text
candidate-app/src/
  api/          # Centralized API client (axios instance, interceptors) and modular endpoints
  components/   # Reusable UI component library (Button, Input, Badge, Skeletons)
  config/       # App-wide constants (paging sizes, timeouts, otp lengths)
  navigation/   # Stack/Tab navigation controllers (RootNavigator, AppTabs, AuthStack)
  screens/      # Screen UI views (auth, catalog, discover, favorites, history, profile)
  store/        # Zustand global store (authStore for session credentials)
  theme/        # Design system theme tokens (theme.ts with clean flat color specifications)
  utils/        # Pure helper utilities (RTL alignment, validation, reducer rollbacks)
```

### State Management
We use **Zustand** as our state management tool (defined in `src/store/authStore.ts`). 
*   **Rationale**: Zustand provides a lightweight, performant store with minimal boilerplate. It acts as our single source of auth truth, tracking the session status (`unknown`, `authenticated`, `unauthenticated`). 
*   **Flow**: On launch, the store hydrates tokens from `expo-secure-store`. The `RootNavigator` listens to this status, automatically swapping the active navigation tree between `AuthStack` and `AppTabs` without requiring manual page redirects.

---

## 4. Implemented Screens ↔ Backend Endpoints

All screens are fully implemented and integrated with their respective endpoints:

| Screen | Purpose | Backend endpoint(s) consumed |
| --- | --- | --- |
| **Phone Entry** | Enter Iranian phone number, send verification code | `POST /auth/send-otp` |
| **OTP Entry** | Submit 6-digit code, start session | `POST /auth/verify-otp` |
| **Discover** | Dashboard featuring rails, categories, and search | `GET /games/featured`, `GET /games`, `GET /watch-history` |
| **Catalog** | Browse paginated index of traditional games | `GET /games` |
| **Game Detail** | View description, metadata badges, and lesson list | `GET /games/:slugOrId`, `POST /games/:id/view`, `GET /favorites/:gameId/check` |
| **Video Player** | Play simulated video HLS stream, save progress | `GET /videos/:id`, `GET /videos/:id/validate-access`, `POST /watch-history/:videoId` |
| **Favorites** | Display games the user has favorited | `GET /favorites` |
| **Wishlist** | Display games the user has wishlisted | `GET /favorites/wishlist` |
| **History** | Display previously watched videos with progress indicators | `GET /watch-history` |
| **Profile** | Edit avatar URL, view coins/subscription status, log out | `GET /auth/me`, `PATCH /users/me`, `GET /users/me/token-balance`, `POST /auth/logout` |

---

## 4b. Design System & UI/UX Decisions

To elevate the visual craft, the user interface has been redesigned around a **modern, minimal, and flat illustrative design system** (following Duolingo's visual language):

*   **Colors**: Flat dark-slate styling (solid slate backgrounds, clean border lines, and no gradients or shadows).
*   **Interactive flat buttons**: Buttons feature a pushable 3D depth effect (modeled using solid bottom borders in a slightly darker shade, e.g. 4px `borderBottomWidth`), creating a tactile click sensation.
*   **Segmented Input**: The OTP verification screen features 6 clean individual digit boxes with focus highlights.
*   **Pulsing skeleton loader components**: Pulsing card, rail, and list row placeholders prevent screen jumps and give loading feedback.
*   **RTL / Persian compliance**: All text fields, input fields, cards, and horizontal scroll list views are aligned right-to-left. Farsi text labels are used for app actions and data badges.
*   **Simulated Player playback**: The video player features play/pause, seek bars that advance in real-time, tick labels, and a padlock guarded overlay when video access is restricted.
*   **2-column grid layouts**: Catalog, Favorites, and Wishlist screens use 2-column grids for better content density and visual hierarchy.
*   **TikTok-style video feed**: VideoPlayerScreen uses a vertical swipe `FlatList` for immersive theater-mode playback.

### Screenshots

<!-- TODO: Add real device screenshots after running the app on a device/emulator.
     Save images to a screenshots/ directory at the project root, then uncomment below.

#### Sign-In (Phone Screen)
![Phone Screen](./screenshots/phone_screen.png)

#### OTP Verification
![OTP Screen](./screenshots/otp_screen.png)

#### Discover (Home)
![Discover Screen](./screenshots/discover_screen.png)

#### Catalog (2-column grid)
![Catalog Screen](./screenshots/catalog_screen.png)

#### Game Detail
![Game Detail](./screenshots/game_detail_screen.png)

#### Video Player (TikTok Feed)
![Video Player](./screenshots/video_player_screen.png)

#### Favorites (2-column grid)
![Favorites](./screenshots/favorites_screen.png)

#### Wishlist (2-column grid)
![Wishlist](./screenshots/wishlist_screen.png)

#### Watch History
![Watch History](./screenshots/watch_history_screen.png)

#### Profile
![Profile](./screenshots/profile_screen.png)
-->

---

## 5. Related Documents

*   **Bug-fix notes**: [`BUGFIX_NOTES.md`](./BUGFIX_NOTES.md) — contains details on the root causes and applied fixes for all 6 seeded bugs.
*   **AI-usage log**: [`AI_USAGE.md`](./AI_USAGE.md) — contains documentation of how AI tools assisted this implementation.

---

## 6. Git Workflow Note

The initial bug-fix commits (BUG-01 through BUG-06) and the first UI overhaul were authored with the help of the Antigravity AI agent and landed as a small set of cohesive commits rather than one-per-bug `fix:` commits. Each bug's root cause, fix, and AI/hand-written split is fully documented in [`BUGFIX_NOTES.md`](./BUGFIX_NOTES.md) with per-bug traceability. Subsequent feature improvements (UI/UX polish, CatalogScreen pull-to-refresh, 2-column grids, etc.) are made on a dedicated feature branch (`feat/screenshots-readme-polish-catalog-refresh`) following the Conventional Commits specification.

---

## 7. Run on a Clean Checkout (Walkthrough)

Follow these step-by-step instructions to run the application from a fresh checkout:

1.  Clone the repository and start the mock backend:
    ```bash
    cd mock-backend
    node server.js
    ```
    *Confirm backend is active by checking `🎲 JamJoys mock backend running at http://localhost:3000` in the output.*
2.  In a second terminal window, install client packages:
    ```bash
    cd candidate-app
    bun install
    ```
3.  Set up your env:
    ```bash
    cp .env.example .env
    ```
    *Note: Set `EXPO_PUBLIC_API_BASE_URL` to your local machine IP if running on Expo Go (e.g. `http://192.168.1.50:3000`).*
4.  Launch the client:
    ```bash
    bun start
    ```
5.  Type `a` for Android emulator or `i` for iOS simulator.
6.  To sign in:
    *   Enter any valid phone number matching the pattern (e.g., `09121112233`).
    *   Read the generated code logged in the backend terminal console (or read from the JSON response).
    *   Type the 6-digit code into the boxed OTP inputs.
