# Change Report

## Summary

Added Tailwind CSS 4 to the SvelteKit app, replaced the temporary header placeholder with a responsive, neon-accented navigation bar, built an empty feed page with recommended-post and recommended-community carousels, and converted the linked account-creation design into a local Svelte onboarding flow. The onboarding is frontend-only and does not call backend services. Added Valkey-backed profile caching and delayed post publishing through a write-behind queue.

## Changes made

### Tailwind CSS setup

- Added `tailwindcss` and `@tailwindcss/vite` as development dependencies and updated the Bun lockfile.
- Registered the Tailwind Vite plugin alongside the SvelteKit plugin in `vite.config.ts`.
- Created `src/routes/app.css`, loaded Tailwind with `@import "tailwindcss"`, and added the app's dark canvas, subtle cyan/violet ambient lighting, system font stack, and selection styling.
- Imported the stylesheet from the root `+layout.svelte`, so Tailwind utilities and shared page styling are available throughout the app.

### Navigation bar

- Replaced the temporary header content with an `ORBIT` brand mark and a compact, responsive main navigation layout.
- Added a labeled search field with a search icon and a desktop-only `⌘ K` visual hint.
- Added accessible inbox and profile icon buttons, plus a three-dot menu toggle.
- Implemented the requested empty dropdown panel. Its visibility is controlled with Svelte 5 reactive state, and the trigger exposes its expanded state and associated panel to assistive technology.
- Used dark glass surfaces, restrained cyan/violet neon borders, layered glow and drop shadows, hover transitions, and visible keyboard focus outlines.
- Updated the page to import the header using the component's `Header.svelte` filename.

### Empty feed page

- Added a responsive main content area beneath the navigation with distinct “Recommended posts” and “Recommended communities” sections.
- Added six intentionally blank cards to each horizontally scrollable carousel. The cards use scroll snapping, subtle neon borders and shadows, and hover lighting while remaining visually empty.
- Labeled each carousel region for assistive technologies and hid the decorative, content-free cards from the accessibility tree.

### Account setup page

- Added a SvelteKit `/sign-in` route based on the linked React account-creation page's three-step onboarding design and adapted its interaction state to Svelte 5.
- Added profile/workspace selection, terms acceptance, selectable skills, a 100-word bio counter and validation, and selectable membership plans with their displayed feature lists.
- Added back/continue navigation, a step indicator, query-string username prefill, responsive styling, keyboard focus indicators, and cyan/violet/amber lighting consistent with the app.
- Added a frontend-only completion state. Removed the reference component's API request, save-status/error handling, and redirect to its dashboard; choices remain transient in browser memory and the page tells the user that data is not saved.
- Added a **Sign in** navigation link from the main header to `/sign-in`, and a return-to-feed link from the setup page.

### Valkey profile cache and delayed post publishing

- Added `getCachedProfile` in `src/lib/server/profile-cache.ts`. It uses Valkey key `profile:<userId>` with a five-minute TTL. On a cache miss it connects to the app's Prisma 8 database, selects only the public profile fields (`id`, `username`, `name`, `description`, `workspaceType`, `selectedPlan`, and `skills`), stores that projection in Valkey, and returns it. Malformed cached JSON is removed before querying the database.
- Changed `src/routes/[id]/+page.server.ts` and `src/routes/[id]/UserProfile/+page.server.ts` to use this shared helper. The root profile page and the UserProfile page therefore reuse the same cached record instead of independently querying the user on each route load.
- Updated the UserProfile load to return the actual profile instead of the placeholder `usersCount`, `activeSessions`, and timestamp values. Updated the Profile component to render the user's name/username, selected plan or workspace type, and description or skills from that returned data.
- Added the shared `PublicProfile` type in `src/lib/types/public-profile.ts` so the server cache helper and the browser-rendered Profile component agree on the public data shape without importing a server-only module into client code.
- Added `src/lib/server/post-write-behind.ts` for delayed post persistence. When the Publish action runs, it writes the post into an expiring Valkey cache key, a persistent pending-post key, and a sorted-set schedule in one Valkey transaction. The cache key expires after 60 seconds; the pending key and schedule remain available so expiration does not discard the post.
- The write-behind worker starts from `src/hooks.server.ts` and polls Valkey every two seconds for posts whose 60-second delay has elapsed. It uses a Valkey lock to avoid multiple app instances processing the queue at once. Successful Supabase inserts remove the pending key and queue entry. Failed inserts remain queued and are retried after a short backoff.
- Changed the `publish` server action in `PostCardTemplate/+page.server.ts` to enqueue the post in Valkey rather than insert immediately into Supabase. It returns a queued status, which the form displays to the user. The queued payload currently contains only `userId`, `title`, and `content`; file attachments, flair, and privacy are not sent or persisted yet.
- Added the Valkey client to `event.locals` in `src/hooks.server.ts` and declared its type in `src/app.d.ts`, allowing server loads and actions to use the shared client as `locals.valkey`.
- The Podman Valkey service is configured with append-only persistence and a named volume. The worker requires the app server to be running to process due posts; pending items stay in Valkey while the app is stopped and are eligible for processing after it starts again.
- This write-behind flow is at-least-once: if the Supabase insert succeeds but the worker stops before removing the queue entry, that post can be inserted again on retry. No database idempotency key has been added.

## Verification

- `bun add -d tailwindcss @tailwindcss/vite` completed successfully and saved the Bun lockfile.
- `bun run check` passed after the account setup page update with 0 errors and 0 warnings.
- `bun run build` completed successfully after the account setup page update with the SvelteKit Node adapter.
- Opened the development route in a browser and confirmed the navigation, search field, inbox, profile, and menu trigger render.
- Started the Podman Valkey service and confirmed `feed-valkey-1` was running with port `6379` published.
- No checks or tests were run for the profile cache and delayed post-publishing changes.

## Files changed

- `package.json`
- `bun.lock`
- `vite.config.ts`
- `src/routes/app.css` (new)
- `src/routes/+layout.svelte`
- `src/routes/+page.svelte`
- `src/routes/sign-in/+page.svelte` (new)
- `src/routes/Header.svelte`
- `src/routes/Header.svelte` (renamed from `header.svelte`)
- `compose.yaml` (added Valkey service)
- `README.md` (documented local Valkey configuration)
- `src/app.d.ts`
- `src/hooks.server.ts`
- `src/lib/server/profile-cache.ts` (new)
- `src/lib/server/post-write-behind.ts` (new)
- `src/lib/types/public-profile.ts` (new)
- `src/routes/[id]/+page.server.ts`
- `src/routes/[id]/UserProfile/+page.server.ts`
- `src/routes/[id]/UserProfile/+page.svelte`
- `src/routes/[id]/UserProfile/components_Profile/Profile/+page.svelte`
- `src/routes/GitIgnoresTheseBitches/PostPlayGround/PostCardTemplate/+page.server.ts`
- `src/routes/GitIgnoresTheseBitches/PostPlayGround/PostCardTemplate/+page.svelte`
