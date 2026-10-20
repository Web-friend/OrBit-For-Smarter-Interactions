# Change Report

## Summary

Added Tailwind CSS 4 to the SvelteKit app, replaced the temporary header placeholder with a responsive, neon-accented navigation bar, built an empty feed page with recommended-post and recommended-community carousels, and converted the linked account-creation design into a local Svelte onboarding flow. The onboarding is frontend-only and does not call backend services. Added Valkey-backed profile caching and delayed post publishing through a write-behind queue.

### Profile page social graph

Finished the `/[id]/UserProfile` page. The nav, the Friends panel, the Communities panel, the ongoing-requests panel, the profile statistics and the Add menu now run against the database instead of placeholder markup. Added a `Follow` model to the data contract so the follower and following counts are real.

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

### Profile page social graph

- Added a `Follow` model to `prisma/contract.prisma` with a `following` / `followers` relation on `User` and a unique constraint on `(followerId, followingId)`. Re-emitted the contract and applied the planned migration `migrations/app/20261020T1419_add_follow_model` (six additive operations, no data transform).
- Added `src/lib/server/social.ts` as the server-side query layer for the profile page. It exposes `getProfileStats`, `getFriends`, `getFollowers`, `getFollowing`, `isFollowing`, `getFriendRequests`, `getUserCommunities`, `getOwnedCommunities`, `getAllCommunities` and `getMembershipIds`. All of them use the Prisma 8 ORM against the `public` namespace.
- Added `src/lib/types/social.ts` with the `SocialUser`, `ProfileStats`, `CommunitySummary` and `FriendRequestSummary` types so the browser components never import a server-only module.
- Rewrote the profile page load in `src/routes/[id]/UserProfile/+page.server.ts`. It now returns the statistics, the friend list, the follower and following lists, the community memberships, the owned communities, a browsable community list, the pending friend requests and the viewer's follow state, in addition to the profile and posts it already returned.
- Replaced the five static statistic labels in the Profile component with live counts, and added the profile description to the summary card.
- Wired the sidebar navigation. Friends, Communities, Ongoing Requests and Settings now switch panels instead of being inert buttons, and Log out posts to `/logout`. The Ongoing Requests entry is only shown to the profile owner.
- Made the panel selection URL-driven. The active tab is read from the `?tab=` query parameter on the server and written back with `replaceState` when the nav is clicked, so a panel can be linked to and is rendered on the server.
- Replaced the hardcoded request list in the Requests panel with the real pending requests, split into sent and received. The request card now posts to the `acceptRequest` and `declineRequest` actions and the list refreshes afterwards.
- Implemented the Friends panel with Friends, Followers and Following lists that link to the other account's profile.
- Implemented the Communities panel with Your communities, Owned and Discover lists, showing the member count and the viewer's role, with Join and Leave actions. Community owners cannot leave their own community.
- Added the `acceptRequest`, `declineRequest`, `follow`, `unfollow`, `createCommunity`, `joinCommunity`, `leaveCommunity` and `publishCommunityPost` server actions. Each one scopes the mutation to the signed-in session user, and the request and community actions verify that the target row still exists and is in the expected state.
- Added a Follow / Unfollow button to the summary card. It is only rendered for a signed-in visitor who is not the profile owner.
- Added `CommunityComposer.svelte` and `CommunityPostComposer.svelte` as the modals behind the Add menu's "Create Community" and "Add Community Post" entries. Creating a community writes the community and its owner membership in one transaction, and posting to a community requires a membership.
- Added a `publishAction` prop to the shared `AddButton` component so the profile page can post to its own action, and hid the Create Community and Add Community Post entries when the host page has not supplied a handler for them. The Add menu on the feed page no longer shows entries that lead nowhere.
- Pointed the header menu's Friends, Communities and Settings entries at the matching profile panels. They previously linked to routes that did not exist.
- Deleted `src/routes/[id]/UserProfile/components_Profile/Add-Button/`. It was an accidental route that exposed a component directory as a URL and duplicated the profile page's own publish action.
- Added `scripts/seed-social.ts` and a `seed:social` package script that populate a development social graph (communities, memberships, friend requests and follows) without duplicating existing rows.
- Fixed the completion heading in `src/routes/sign-in/+page.svelte`. It read `form.username`, but the register action only ever returns a `message`, so the expression was a type error and always fell through to the local state. The heading now reads the local `username` state directly.

## Verification

- `bun add -d tailwindcss @tailwindcss/vite` completed successfully and saved the Bun lockfile.
- `bun run check` passed after the account setup page update with 0 errors and 0 warnings.
- `bun run build` completed successfully after the account setup page update with the SvelteKit Node adapter.
- Opened the development route in a browser and confirmed the navigation, search field, inbox, profile, and menu trigger render.
- Started the Podman Valkey service and confirmed `feed-valkey-1` was running with port `6379` published.
- No checks or tests were run for the profile cache and delayed post-publishing changes.
- `prisma contract emit` and `prisma migration plan --name add_follow_model` completed successfully, and `prisma db migrate` applied the six operations.
- `bun run check` reports 0 errors. The single error that was in `src/routes/sign-in/+page.svelte` predates this work and was fixed as part of it.
- `bun run build` completed successfully with the SvelteKit Node adapter.
- Exercised every new server action against the local database over HTTP and confirmed the resulting rows: accepting and declining a request, following and unfollowing, creating a community, joining and leaving a community, publishing a community post, and the existing personal-post publish.
- Confirmed the rejected paths return the expected failures: accepting a request addressed to somebody else, re-accepting a resolved request, following yourself, leaving a community you own, posting to a community you have not joined, and a post title under five words.
- Opened the profile page in a headless browser as the profile owner and as a guest and confirmed the statistics, the panel switching, the Add menu, the create-community modal, the accept and decline buttons, and the follow and unfollow buttons all behave as expected.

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
- `prisma/contract.prisma`
- `prisma/contract.json` (re-emitted)
- `prisma/contract.d.ts` (re-emitted)
- `migrations/app/20261020T1419_add_follow_model/` (new)
- `migrations/snapshots/7612c7f7f85ea7d5de421a88cc9a967754b5c1b2dfe2eea620afe0709dfea324/` (new)
- `src/lib/server/social.ts` (new)
- `src/lib/types/social.ts` (new)
- `src/lib/components/AddButton.svelte`
- `src/routes/Header.svelte`
- `src/routes/[id]/UserProfile/+page.server.ts`
- `src/routes/[id]/UserProfile/+page.svelte`
- `src/routes/[id]/UserProfile/components_Profile/Profile/+page.svelte`
- `src/routes/[id]/UserProfile/components_Profile/Friends/+page.svelte`
- `src/routes/[id]/UserProfile/components_Profile/Communities/+page.svelte`
- `src/routes/[id]/UserProfile/components_Profile/Requests/+page.svelte`
- `src/routes/[id]/UserProfile/components_Profile/Requests/RequestCard/card.svelte`
- `src/routes/[id]/UserProfile/components_Profile/CommunityComposer.svelte` (new)
- `src/routes/[id]/UserProfile/components_Profile/CommunityPostComposer.svelte` (new)
- `src/routes/[id]/UserProfile/components_Profile/Add-Button/` (deleted)
- `scripts/seed-social.ts` (new)
- `src/routes/sign-in/+page.svelte`
