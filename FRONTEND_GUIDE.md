# Enjoint Frontend: Architecture and Code Guide

This guide describes the frontend code in `enjoint_front`. It explains the directory layout, the main React flows, the libraries in use, and what the map, events, chat, friends, and settings screens currently do. It does not describe backend implementation.

## 1. Technology at a glance

### Languages and rendering

- **JavaScript (ES modules)** is used for application logic. There are no TypeScript source files in `src`.
- **JSX** is used to describe React components and their HTML-like UI.
- **HTML** provides the document shell in `index.html`.
- **CSS** is authored mainly as Tailwind utility classes directly in JSX, with a small amount of global CSS in `src/index.css`.
- **React 19** renders the application and manages component state.

### Main libraries and tools

Versions below are the ranges declared in `package.json`; the lock file pins the exact installed dependency tree.

| Library or tool | Role in this frontend |
| --- | --- |
| React and React DOM (`^19.2.8`) | UI components, state, effects, and mounting the application. |
| Vite (`^8.3.0`) | Development server, JSX build pipeline, and production bundling. |
| `@vitejs/plugin-react` (`^6.1.1`) | React support and fast refresh in Vite. |
| Tailwind CSS (`^4.3.3`) and `@tailwindcss/vite` (`^4.3.3`) | Utility-first styling and build-time CSS generation. |
| Leaflet (`^1.9.4`) and React Leaflet (`^5.0.0`) | Interactive map, map tiles, markers, and map events. |
| `lucide-react` (`^1.70.0`) | Icons used throughout the interface. |
| Oxlint (`^1.81.0`) | JavaScript/JSX linting. |
| `react-router-dom` (`^7.18.4`) | Declared as a dependency, but no current source file imports it; page navigation is currently state-driven. |
| Zod (`^4.6.7`) | Declared as a dependency, but no current source file imports it. |

Other development dependencies include PostCSS, Autoprefixer, and React type packages. The current source itself is JavaScript rather than TypeScript.

The available npm scripts are:

- `npm run dev` — start the Vite development server.
- `npm run build` — create a production build in `dist`.
- `npm run preview` — serve the production build locally.
- `npm run lint` — run Oxlint.

There is no test script declared in `package.json`.

## 2. Directory layout

```text
enjoint_front/
├── public/                 Static files served as-is
├── src/                    React application source
│   ├── components/         Shared and feature-level UI components
│   ├── data/               Demo records and shared lists
│   └── pages/              Top-level application screens
├── .env                    Frontend environment-variable configuration
├── .gitignore              Files excluded from Git
├── .oxlintrc.json          Oxlint rules
├── index.html              Vite HTML entry document
├── package.json            Scripts and direct dependencies
├── package-lock.json       Exact npm dependency resolution
├── README.md               Existing Tailwind/setup notes
└── vite.config.js          Vite plugin configuration
```

`node_modules/` contains installed dependencies, `dist/` contains generated build output, and `.git/` contains repository metadata. These are not application source folders. The `.gitignore` excludes `node_modules`, `dist`, logs, and common editor files.

## 3. Root files and build configuration

- [`index.html`](./index.html) is Vite's HTML shell. It defines the page title, viewport, favicon, the `#root` mount point, and the module entry at `src/main.jsx`.
- [`package.json`](./package.json) defines the npm scripts and direct dependencies.
- [`package-lock.json`](./package-lock.json) records the exact npm dependency tree so installs are reproducible.
- [`vite.config.js`](./vite.config.js) enables the React plugin and the Tailwind CSS v4 Vite plugin.
- [`.env`](./.env) supplies `VITE_API_BASE_URL` for API requests and `VITE_STADIA_API_KEY` for map tiles. Values are intentionally not reproduced here. Vite exposes variables prefixed with `VITE_` to browser code, so these must not be treated as private server-side secrets.
- [`.gitignore`](./.gitignore) excludes generated dependencies/build output, logs, and editor files.
- [`.oxlintrc.json`](./.oxlintrc.json) enables Oxlint's React and Oxc plugins and makes the Rules of Hooks an error.
- [`README.md`](./README.md) contains existing setup and Tailwind notes. It is not a full application architecture guide, and some of its file examples reflect an older folder layout.
- [`public/favicon.svg`](./public/favicon.svg) is the browser-tab icon referenced from `index.html`.
- [`public/icons.svg`](./public/icons.svg) is an additional static SVG asset available to the frontend.

## 4. Application entry and state ownership

### Entry sequence

1. The browser loads `index.html`.
2. [`src/main.jsx`](./src/main.jsx) creates a React root in `#root`, enables `React.StrictMode`, imports the global stylesheet, and renders `AuthGate`.
3. [`src/AuthGate.jsx`](./src/AuthGate.jsx) decides whether to show registration, login, a session-checking state, an error/retry state, or the authenticated application.
4. [`src/App.jsx`](./src/App.jsx) owns the authenticated application state and selects the active screen.

There is no `BrowserRouter`, route table, or URL-based page routing in the current source. Navigation between Explore Map, Chat, My Events, Friends, and Settings is controlled by the `activeTab` React state in `App.jsx`.

### Authentication and sessions

`AuthGate.jsx` uses the session-storage key `enjoint_access_token`.

- If no access token is present, the initial screen is registration.
- If a token exists, the frontend requests `/auth/me` to restore the current user.
- A `401` response clears the stored token and shows login.
- Other session-check failures show an error and retry action rather than silently treating the user as signed out.
- Successful registration or login stores the access token in `sessionStorage` and passes both token and user data into `App`.
- Signing out or ending a session clears the token and returns to login.

The token is kept in `sessionStorage`, so it is scoped to the current browser tab session. The theme is stored separately in `localStorage`.

### Shared API helper

[`src/api.js`](./src/api.js) exports `apiRequest` and `ApiError`.

`apiRequest`:

1. Builds the URL from `VITE_API_BASE_URL` plus the supplied API path.
2. Adds JSON content type when a body is provided.
3. Adds a bearer `Authorization` header when a token is supplied.
4. Parses JSON, text, or an empty `204` response.
5. Converts non-success responses into `ApiError`, using the API's `detail` where possible.

Pages and feature components use this helper instead of duplicating authentication headers and response parsing.

### Authenticated app state

`App.jsx` owns shared event data, joined/created/history groups, the selected tab, theme state, and the request to open a chat. It loads these four API resources together:

- `/events/map`
- `/events/mine?scope=joined`
- `/events/mine?scope=created`
- `/events/mine?scope=history`

It validates that the responses are arrays, adapts events into the UI's shape, and exposes callbacks for creating, joining, leaving, updating, and deleting events. It passes those callbacks to the page that needs them. Page-local state, such as an open dialog or a filter selection, generally stays inside that page component.

## 5. Source file catalog

### Core files in `src/`

- [`src/main.jsx`](./src/main.jsx) — React bootstrap and global stylesheet import.
- [`src/AuthGate.jsx`](./src/AuthGate.jsx) — session restore, login/register switching, token lifecycle, and authenticated app handoff.
- [`src/App.jsx`](./src/App.jsx) — main authenticated state owner, page selection, theme persistence, event loading and mutations, and creation of private/group chat requests.
- [`src/api.js`](./src/api.js) — shared fetch wrapper, bearer-token header, response parsing, and API error type.
- [`src/index.css`](./src/index.css) — active global stylesheet. It imports the Rubik font, Tailwind CSS, and Leaflet CSS; defines theme tokens, the class-based dark variant, global reset, registration-card animations, autofill overrides, and small map/dropdown overrides.
- [`src/App.css`](./src/App.css) — currently empty and not imported by the application.
- [`src/postcss.config.js`](./src/postcss.config.js) — legacy-style PostCSS configuration placed under `src`; the active Vite config instead uses the Tailwind v4 Vite plugin.
- [`src/tailwind.config.js`](./src/tailwind.config.js) — older JavaScript-format Tailwind configuration. The active Tailwind v4 setup is CSS-first in `index.css`; the current source does not load this file through an `@config` directive.

### Top-level screens in `src/pages/`

- [`src/pages/Register.jsx`](./src/pages/Register.jsx) — registration wizard container. It holds the combined registration data, current step, theme, and final registration request; it composes the eight step components.
- [`src/pages/LoginPage.jsx`](./src/pages/LoginPage.jsx) — login and password-reset UI. Login calls `/auth/login`. Password reset requests a code, verifies it, then submits a new password through `/auth/password-reset`; the returned reset token is held in component state.
- [`src/pages/ExplorePage.jsx`](./src/pages/ExplorePage.jsx) — map screen, event filtering, event preview/details state, joining, location selection, and event-creation modal orchestration. It can use supplied app/API data or its local demo data when used without props.
- [`src/pages/MyEventsPage.jsx`](./src/pages/MyEventsPage.jsx) — Joined, Created, and History tabs. It renders event cards and dialogs for details, edits, leave, and delete actions. Mutations are delegated to callbacks from `App`.
- [`src/pages/FriendsPage.jsx`](./src/pages/FriendsPage.jsx) — sample friend list, friend-ID display/copy, and live people search. Search calls `/users/search`; the sample friend list and invitation confirmation are not backed by friend-management API calls.
- [`src/pages/Chat.jsx`](./src/pages/Chat.jsx) — conversation list, private/group filters, search, message composer, file attachment display, and event information dialog. Its current messages and conversations are local demo data persisted in browser `localStorage`, not server-backed chat.
- [`src/pages/SettingsPage.jsx`](./src/pages/SettingsPage.jsx) — profile, account/security, and preferences/privacy panels, with forms for profile and preferences updates, email change, password update, account deletion, and theme/location settings.

### Shared and feature components in `src/components/`

- [`src/components/AppHeader.jsx`](./src/components/AppHeader.jsx) — shared top bar and tab navigation. On Explore it also provides city suggestions, category/friend/women-only/date filters, and theme selection; these controls are enabled by the callbacks supplied by the page.
- [`src/components/ExploreMap.jsx`](./src/components/ExploreMap.jsx) — Leaflet map rendering, tile layer, event markers, map click handling, marker preview overlay, map centering, and location-picking mode.
- [`src/components/CreateEventModal.jsx`](./src/components/CreateEventModal.jsx) — five-stage event-creation wizard, validation, photo selection, custom date/time controls, location choice, event payload creation, and success dialog. It calls the `onCreatedEvent` callback rather than calling the API itself.

#### `src/components/events/`

These components are grouped because they implement reusable event-specific UI and formatting:

- [`EventDateTimeFields.jsx`](./src/components/events/EventDateTimeFields.jsx) — shared date and time controls used when editing events; it renders custom calendar and scroll-wheel pickers through React portals.
- [`EventDetailsPanel.jsx`](./src/components/events/EventDetailsPanel.jsx) — map-side event details, schedule/location/capacity, participants, and join action.
- [`EventJoinedDialog.jsx`](./src/components/events/EventJoinedDialog.jsx) — confirmation after joining, with an action to open the event chat.
- [`EventParticipantsList.jsx`](./src/components/events/EventParticipantsList.jsx) — loads `/events/{eventId}/participants`, displays names and photos (or initials), and supports loading, error, and retry states.
- [`EventPreviewCard.jsx`](./src/components/events/EventPreviewCard.jsx) — compact map-marker preview with “See more” and “Join” actions.
- [`EventTypeSelect.jsx`](./src/components/events/EventTypeSelect.jsx) — custom, keyboard-accessible event-type menu rendered in a portal so it can escape clipping containers.
- [`eventUtils.js`](./src/components/events/eventUtils.js) — shared event adaptation and helpers for capacity, participant count, price, dates, locations, schedule, and women-only visibility.

#### `src/components/registration/`

- [`RegistrationControls.jsx`](./src/components/registration/RegistrationControls.jsx) — registration header, progress indicators, back/reset controls, and reuse of the shared theme toggle.
- [`RegistrationUI.jsx`](./src/components/registration/RegistrationUI.jsx) — shared registration heading and primary-button presentation.

#### `src/components/registration/steps/`

Each step owns the fields and validation for one registration stage. `Register.jsx` passes saved data forward so later steps do not need to own the full form.

1. [`Step1Account.jsx`](./src/components/registration/steps/Step1Account.jsx) — email, password, confirmation, validation, and email-verification request.
2. [`Step2Verification.jsx`](./src/components/registration/steps/Step2Verification.jsx) — six-digit email code, resend timer, verification request, and verification-token handoff.
3. [`Step3Profile.jsx`](./src/components/registration/steps/Step3Profile.jsx) — username, age, and gender.
4. [`Step4PhotoBio.jsx`](./src/components/registration/steps/Step4PhotoBio.jsx) — profile photo selection/preview and required bio.
5. [`Step5Interests.jsx`](./src/components/registration/steps/Step5Interests.jsx) — selectable interest tiles; at least four must be selected.
6. [`Step6Instagram.jsx`](./src/components/registration/steps/Step6Instagram.jsx) — optional Instagram handle entry. The current implementation stores a handle/connected flag; it is not an Instagram OAuth integration.
7. [`Step7Location.jsx`](./src/components/registration/steps/Step7Location.jsx) — optional browser geolocation, manual city entry, or skip.
8. [`Step8Notifications.jsx`](./src/components/registration/steps/Step8Notifications.jsx) — push-notification preference and final registration submission through `Register.jsx`.

The registration sequence first requests and verifies an email code. After the remaining profile steps, `Register.jsx` submits the combined data to `/auth/register`, including the verification token, and hands the response to `AuthGate`.

### Data modules in `src/data/`

- [`demoEvents.js`](./src/data/demoEvents.js) — Poznań center coordinates and sample map events. These are the local fallback used by Explore when no `events` prop is supplied; the authenticated app supplies events from its API.
- [`demoFriends.js`](./src/data/demoFriends.js) — sample friends and a sample user ID. The sample friends drive the current demo friend list and the map's “friend's events” host-name filter.
- [`demoEventHistory.js`](./src/data/demoEventHistory.js) — sample completed event record. It is not imported by the current source; My Events History is populated through the API.
- [`eventTypes.js`](./src/data/eventTypes.js) — shared event-category list used by filters, creation, and editing.

## 6. How the main features work

### Map and city/location behavior

`ExplorePage.jsx` composes `ExploreMap.jsx` with UI overlays. The default center is Poznań (`[52.4064, 16.9252]`), and the map uses Leaflet through React Leaflet.

- A tile layer loads map imagery. If `VITE_STADIA_API_KEY` is configured, the map uses Stadia's OSM Bright tile URL; otherwise it falls back to an ArcGIS World Street Map tile URL.
- Event markers are Leaflet `divIcon`s built from category-specific Lucide icons. Clicking a marker opens `EventPreviewCard`; “See more” opens `EventDetailsPanel`.
- A map click outside a marker/preview normally closes event UI and briefly shows a hint. In location-picking mode, the click instead returns coordinates to the event wizard.
- `MapController` animates the map to a newly selected center.
- The city search in `AppHeader.jsx` calls the Photon geocoding service and offers keyboard-selectable suggestions. Selecting one moves the map.
- “Use my location” uses the browser Geolocation API. Permission and availability are controlled by the browser.
- Event creation supports either a picked map point or manually entered city/address. Photon is used to geocode a manual address; Nominatim reverse geocoding is used to turn map coordinates into a readable address.
- Dark mode applies a CSS filter to the tile layer; it does not switch to a separate dark tile provider.

External map tiles and geocoding are separate from the application's event API. Their availability depends on the network and provider limits.

### Events

The authenticated `App.jsx` supplies API-loaded events to Explore and keeps the UI synchronized after mutations. `eventUtils.js` adapts API records and handles shared display rules.

The creation wizard has five labeled stages: Basics, Date & time, Location, People, and Review. It collects a title, optional description/photo, date/time, coordinates/address, participant capacity, category, women-only setting, and optional comments. Event photos are limited to JPEG, PNG, WebP, or GIF and 1 MiB; the browser reads the selected file as a data URL before submission. The final payload is passed to `App.jsx`, which sends it to `/events/`.

The Explore filters cover category, sample-friend-hosted events, women-only events, and date range. Joining uses `/events/{id}/participants/me`; the app also handles leave, update, and delete operations and updates its local React state from API responses. Event details load the participant list separately, so participant names and photos are fetched on demand.

`MyEventsPage.jsx` displays API-provided Joined, Created, and History groups. Created events can be edited/deleted and opened in a group chat; joined events can be left or opened in a chat. The History rating UI keeps ratings in component state only; it does not submit ratings to an API.

### Chat

The Chat page is currently a frontend prototype:

- `initialConversations` provides sample private and group conversations.
- Conversations are saved under `enjoint-chat-conversations` in `localStorage`.
- Sending a message appends it to React state and updates the conversation preview locally.
- Selecting an attachment records its name, type, and size in the message. The file itself is not uploaded.
- Opening an event/friend chat from another page passes a `chatRequest` into Chat and creates or selects a local conversation.
- No chat API request, WebSocket, server-side message persistence, or actual delivery/read receipt integration is present in `Chat.jsx`.

Therefore, chat interactions survive reloads in the same browser storage, but they are not shared across users or devices.

### Friends

The Friends page makes a distinction between demo and live functionality:

- The displayed friends list comes from `DEMO_FRIENDS`; the UI explicitly labels it sample data.
- The signed-in user's permanent friend ID comes from the authenticated user object and can be copied to the clipboard.
- People search calls `/users/search` after at least two characters and displays the returned username/photo.
- “Invite to event” currently shows a local confirmation notice. The friends list, friend requests, and invitation flow are not connected to backend mutation calls.

### Settings

Settings is split into Profile and interests, Account and security, and Preferences and privacy:

- Profile updates send username, age, gender, bio, interests, photo data, and Instagram handle to `/users/me`.
- Preference updates send notification flags, city, location/privacy flags, and coordinates to `/users/me`.
- Email change first requests a verification code, then verifies it; after a successful change the current session is ended.
- Password change calls `/users/me/password` and then requires the user to sign in again.
- Account deletion calls `DELETE /users/me` after requiring the current password. Sign out only clears the frontend session.
- Browser geolocation is used for current coordinates; a manual city can be entered separately.
- Theme is stored in browser `localStorage`; it is not part of the preference API payload.
- Instagram settings store a username only, not an external account connection.
- Notification preferences can be saved, but the settings UI states that notification delivery is not connected yet.

## 7. Styling and themes

The active styling path is:

```text
main.jsx -> index.css -> Tailwind CSS v4 via @tailwindcss/vite
```

Most visual styles are Tailwind classes beside the component markup. `index.css` defines shared design tokens such as `font-rubik`, `brand-pink`, `dark-surface`, and `dark-card`, plus the global reset and registration-card animations.

The class-based dark variant is enabled in `index.css`. Pages keep theme state in React, persist `"dark"`/`"light"` in `localStorage`, and apply the `dark` class to the document or a page root. Components use `dark:` utility variants for their alternate colors.

This arrangement keeps feature-specific styling close to its JSX while keeping global CSS limited to shared tokens, resets, animations, and browser/map overrides.

## 8. Why the project is organized this way

- **`AuthGate` is separate from `App`** so session restoration and public authentication screens are resolved before authenticated feature pages render.
- **Pages group complete screens and their local UI state.** This makes it possible to reason about filters, dialogs, and page-specific workflows without putting every control into the app root.
- **Shared components live under `components/`.** The event subfolder groups related display, editing, date/time, participant, and event-type controls that are reused across Explore and My Events.
- **Registration is split by step.** Each form stage owns its own inputs and validation; `Register.jsx` owns the combined data and final API submission.
- **`data/` separates sample fixtures and shared lists from UI code.** This is useful for local fallback/demo screens, while the authenticated event flow uses API data.
- **`api.js` centralizes request mechanics.** Individual screens supply endpoint paths, methods, bodies, and tokens without reimplementing response parsing.
- **The app currently uses state-driven navigation instead of URL routes.** This is simple for the tab-based interface but means the selected tab is not encoded in the browser URL.

Some screens are more fully integrated than others. Events and account/profile operations call the API; Chat, sample friends, friend invitations, and participant ratings remain local/demo behavior as described above.

## 9. Local setup and environment notes

From `enjoint_front`:

```powershell
npm install
npm run dev
```

For a production build and lint check:

```powershell
npm run build
npm run lint
```

The frontend expects `VITE_API_BASE_URL` for its API client. `VITE_STADIA_API_KEY` is optional because the map has a tile fallback. Since Vite variables with the `VITE_` prefix are included in browser-visible code, never place private backend credentials in them.
