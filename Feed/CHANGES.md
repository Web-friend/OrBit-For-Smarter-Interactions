# Change Report

## Summary

Added Tailwind CSS 4 to the SvelteKit app, replaced the temporary header placeholder with a responsive, neon-accented navigation bar, built an empty feed page with recommended-post and recommended-community carousels, and converted the linked account-creation design into a working three-step signup flow at `/sign-up` that creates an account and signs the user in. Added Valkey-backed profile caching and delayed post publishing through a write-behind queue.

### Signup and auth cleanup

- Made `/sign-up` the canonical three-step Orbit onboarding. The final step posts to the `register` action, which validates the profile, hashes the password, creates the user, starts the session, and redirects to the new profile.
- Moved the onboarding UI into `src/lib/components/SignupFlow.svelte` so there is one signup implementation. `/sign-in` and `/log-in` are now legacy paths that redirect to `/sign-up` and `/Auth`, with fallback pages so they cannot render an empty 500.
- Added shared password rules in `src/lib/password-policy.ts`: at least 12 characters, one uppercase letter, one number, and one special character. The browser enforces the same rule with a `pattern`, and the server action checks it again.
- Kept `/Auth` as the login page, linked it to the new signup flow, corrected the login autocomplete to `current-password`, and standardised the page on the Orbit name.

### Post composer

- Removed the attachment pickers, Flair selector, and privacy selector from `src/lib/components/PostComposer.svelte`. The Supabase `UserPosts32` table has no columns for flair or privacy and no storage bucket is provisioned, while the server action and write-behind payload only carry `userId`, `title`, and `content`. The controls were promising behaviour that did not exist.
- Added a clear “Posts are visible to everyone on Orbit” note so the remaining title/content composer does not imply a privacy choice.
- Kept the publish action and write-behind payload unchanged; they now match the fields the composer actually submits.

### Profile page social graph

Finished the `/[id]/UserProfile` page. The nav, the Friends panel, the Communities panel, the ongoing-requests panel, the profile statistics and the Add menu now run against the database instead of placeholder markup. Added a `Follow` model to the data contract so the follower and following counts are real.

## Changes made

### Valkey that cannot block the app

- `src/lib/server/valkey.ts` now reads `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` and derives the TLS Redis endpoint (`rediss://…:6379`) that the client needs for commands and pub/sub. `UPSTASH_REDIS_TCP_URL` overrides it, and `VALKEY_URL` remains the local fallback.
- Every command has a two-second `commandTimeout`, and `valkeyCall` races each operation against a hard 2.5-second deadline. Reconnect delays are capped at two seconds.
- `valkeySafe` makes cache operations optional: an unready or failing connection immediately returns the fallback, so profile and chat reads fall through to Postgres instead of holding the request.
- Added a throttled failure log and an error listener on both the command and subscriber connections, so a Valkey outage is visible without flooding the log or crashing the process.
- Chat cache reads, writes, clears, publishes and subscriptions are all bounded. A failed publication leaves the message in Postgres and lets the polling fallback deliver it.
- The post write-behind worker now runs one poll at a time and skips polls while the connection is not ready; queue reads for profile pages degrade to an empty pending list.
- A failed realtime handshake now answers 503 and closes the socket instead of leaving the browser waiting forever, and a subscription failure is logged rather than becoming an unhandled rejection.
- The `/ws/health` route reports the Valkey source, host and connection status without exposing the token.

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

- Added a SvelteKit `/sign-up` route based on the linked React account-creation page's three-step onboarding design and adapted its interaction state to Svelte 5.
- Added profile/workspace selection, terms acceptance, selectable skills, a 100-word bio counter and validation, and selectable membership plans with their displayed feature lists.
- Added back/continue navigation, a step indicator, responsive styling, keyboard focus indicators, and cyan/violet/amber lighting consistent with the app.
- Added password requirements to both the browser form and the server action, and added an explicit login link from the setup page.
- The final step submits to the server, which creates the account, hashes the password, starts the session, and redirects to the new profile. The old `/sign-in` path remains as a redirect so existing links keep working.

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

### People search and friend actions

- Added `src/lib/server/LoadFriends.ts` as the friend domain module. It owns the people search, the resolution of how the viewer stands in relation to each result, and the add and remove mutations. The module documents the central rule it is built on: a friendship is not a separate table, it is a `FriendRequest` row whose status is `accepted`.
- Added `searchUsers` to the module. It matches a case-insensitive substring against `name` and `username` with `ILIKE`, excluding the viewer. The `LIKE` wildcards in a query are escaped so a search for `100%` matches that text rather than everything. Email is deliberately not searched, because matching on it would turn the search box into an account enumeration oracle. Results are capped at twenty, with a hard ceiling of fifty.
- Added `resolveFriendRelations` to the module. It reads the viewer's `FriendRequest` rows once and resolves each other person to one of four states: `none`, `friends`, `request-sent` or `request-received`. An accepted request outranks a stale pending one, and the result carries the id of the request row so that accepting or declining does not have to guess it from the user id.
- Added `addFriend` and `removeFriend` to the module. Adding refuses when the two are already friends, when a request is already out, or when the other person has sent a request, since that request should be accepted rather than duplicated. Removing deletes every row between the two, whether it is an accepted friendship or a pending request, so the pair is left clean.
- Added the `FriendRelation` and `UserSearchResult` types to `src/lib/types/social.ts`.
- Added the `searchUsers`, `addFriend` and `removeFriend` server actions to the profile page, and extended `acceptRequest` and `declineRequest` to carry a refreshed result set. All five return the same payload shape, so a failure still hands back the results it was based on and the browser can keep showing them alongside the error.
- Rewrote the Friends panel so the search runs on the server through a form action with `use:enhance`, and added a separate Search results section below the connection tabs. The tabs keep listing the viewer's connections; the search finds people from the whole platform and shows the relationship-appropriate control for each one.
- Added `src/lib/components/FriendOrNeutralCard.svelte` as the shared row for a person, used by both the connection lists and the search results. It renders the chat and remove controls for a friend, the add control for a neutral person, and the cancel, accept or decline control for the two pending states. The chat control is a disabled placeholder, because no messaging feature exists yet.
- Removed the client-side filter that previously narrowed the connection tabs in the browser. The search now runs on the server and covers the whole platform, so the browser-side filter was redundant.
- De-duplicated `getFriendRequests` by counterpart. The contract places no unique constraint on the `FriendRequest` pair, so a duplicated request would otherwise list the same person twice.
- Deleted `src/routes/[id]/UserProfile/components_Profile/Friends/+page.server.ts`. It registered the component directory as the live route `/[id]/UserProfile/components_Profile/Friends`, and the actions it would have held could not have been reached by the panel, which is rendered inside the parent profile route.
- Fixed the completion heading in the signup flow (now `src/lib/components/SignupFlow.svelte`). It read `form.username`, but the register action only ever returns a `message`, so the expression was a type error and always fell through to the local state. The heading now reads the local `username` state directly.

### Posts on the main page

- Added `loadPosts` to `src/lib/server/social.ts`. It reads a page of posts from Supabase, newest first, and joins the author in from the user database. The Supabase client is passed in as an argument rather than created inside the module, because the application already builds one per request in the hooks and hands it to the load functions through `event.locals`.
- The module documents the two consequences of posts living in Supabase rather than in the user database. The table has no timestamp column, so ordering falls back to the id, which is the only monotonic column it has. And it has no foreign key, so a post can point at an account that no longer exists; the author is joined in separately and a post with no matching account simply has no author name.
- The function fetches one row more than the page size so it can report whether more posts exist without paying for a second count query. It reads every author on the page in a single query, so the cost does not grow with the number of posts.
- Added the `FeedPost` and `PostPage` types to `src/lib/types/social.ts`.
- Added `src/lib/components/FeedPostCard.svelte`, the card used by the feed and the carousel. It shows the author's name and handle, links to their profile, and falls back to `User {id}` when the account is gone.
- Added `src/lib/components/PostCarousel.svelte` and `src/lib/components/CommunityCarousel.svelte`, the horizontal carousels, each with an empty state for when there is nothing to show.
- Added `src/lib/components/PostFeed.svelte`, the vertical feed. Pages after the first are held in component state, so loading more appends to the list rather than restarting it, and the button disappears once the posts run out.
- Added the `loadMorePosts` action to both the root route and the profile route. The offset comes from a hidden field, and a negative or non-numeric offset is rejected.
- Replaced the six blank placeholder cards in the "Recommended posts" and "Recommended communities" carousels with real content on both the feed route and the root guest route, and added a "Latest posts" feed below them.
- The root guest route and the feed route shared an identical block of placeholder markup. Both now render the same three shared components, so the two pages can no longer drift apart.

### Seed data and cross-store integrity

- Replaced the unused lazy seed with an idempotent `prisma/seed.ts` that creates five deterministic test accounts with hashed passwords. The accounts are `alice`, `bob`, `carol`, `dave`, and `erin`, with ids 1-5 and the documented password `OrbitTest!2026` (override with `SEED_TEST_PASSWORD`).
- Added `bun run seed` and `scripts/seed.ts`. The deployment seeds automatically only when `SEED_TEST_ACCOUNTS=true`, through a SvelteKit `init` hook, so a production database is never seeded by accident.
- Added `bun run check:data` and `scripts/check-data-integrity.ts`. The check paginates `UserPosts32`, compares each author id with PostgreSQL, and exits non-zero when it finds an orphan.
- Added `dave` and `erin` at ids 4 and 5 to reconcile the Supabase demo posts that referenced those missing ids. The seed fixes the PostgreSQL sequence after inserting explicit ids so later signups cannot collide.
- Added `authorExists` to `FeedPost` and changed `FeedPostCard` to show a non-clickable “Unknown author” label when a post points at a missing account, instead of linking to a profile route that redirects home.
- Updated the README to remove the false claim that starter users are inserted on the first query, document the test accounts, and describe the startup and manual seed paths.

## Verification

- `bun add -d tailwindcss @tailwindcss/vite` completed successfully and saved the Bun lockfile.
- `bun run check` passes with 0 errors and 2 pre-existing warnings in `PostFeed.svelte` and `ChatWindow.svelte` after the signup changes.
- `bun run build` completes successfully with the SvelteKit Node adapter.
- Exercised the signup flow in development and in a production build: a valid submission created the account and session, duplicate email and username were rejected, each password rule returned its specific error, and the production build rejected a cross-origin POST with 403.
- Confirmed `/sign-in` redirects to `/sign-up` and `/log-in` redirects to `/Auth`, and removed the temporary signup test account afterwards.
- Removed the composer controls that had no backing fields or storage, and verified the composer now submits only `title` and `content`. Added the “Posts are visible to everyone on Orbit” note to make the remaining behaviour explicit.
- Opened the development route in a browser and confirmed the navigation, search field, inbox, profile, and menu trigger render.
- Started the Podman Valkey service and confirmed `feed-valkey-1` was running with port `6379` published.
- No checks or tests were run for the profile cache and delayed post-publishing changes.
- `prisma contract emit` and `prisma migration plan --name add_follow_model` completed successfully, and `prisma db migrate` applied the six operations.
- `bun run check` reports 0 errors. The single error that was in `src/routes/sign-in/+page.svelte` predates this work and was fixed as part of it.
- `bun run build` completed successfully with the SvelteKit Node adapter.
- Exercised every new server action against the local database over HTTP and confirmed the resulting rows: accepting and declining a request, following and unfollowing, creating a community, joining and leaving a community, publishing a community post, and the existing personal-post publish.
- Confirmed the rejected paths return the expected failures: accepting a request addressed to somebody else, re-accepting a resolved request, following yourself, leaving a community you own, posting to a community you have not joined, and a post title under five words.
- Opened the profile page in a headless browser as the profile owner and as a guest and confirmed the statistics, the panel switching, the Add menu, the create-community modal, the accept and decline buttons, and the follow and unfollow buttons all behave as expected.

- Confirmed the seed is idempotent: running it twice left the five test accounts at ids 1-5, verified all five hashes against `OrbitTest!2026`, and confirmed the next signup id was 9 (no collision with the explicit ids 4 and 5).
- Created a disposable empty `feed_seed_fresh` database, applied the contract with `prisma db update`, and ran `bun run seed` against it. It produced ids 1-5 and an `is_called` sequence value of 5, so the next signup would use id 6. Dropped the disposable database afterwards.
- Ran the integrity check before seeding and saw the four expected orphan posts for user ids 4 and 5; after seeding, the check reported that all 12 posts resolve to real users.
- Started the production build with `SEED_TEST_ACCOUNTS=true`, confirmed the `init` hook logged `Seeded deterministic test accounts.`, and logged in as `alice@prisma.io` with the documented password. The login action returned a 303 redirect to `/1`.
- `bun run check` reports 0 errors and the two pre-existing warnings; `bun run build` succeeds.

## Files changed

- `package.json`
- `bun.lock`
- `vite.config.ts`
- `src/routes/app.css` (new)
- `src/routes/+layout.svelte`
- `src/routes/+page.svelte`
- `src/lib/components/SignupFlow.svelte` (moved from `src/routes/sign-in/+page.svelte`)
- `src/routes/sign-up/+page.svelte`
- `src/routes/sign-up/+page.server.ts`
- `src/routes/sign-in/+page.server.ts`
- `src/routes/sign-in/+page.svelte`
- `src/routes/log-in/+page.server.ts`
- `src/routes/log-in/+page.svelte`
- `src/routes/Auth/+page.svelte`
- `src/lib/password-policy.ts` (new)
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
- `src/lib/server/LoadFriends.ts` (new)
- `src/lib/types/social.ts` (new)
- `src/lib/limits.ts` (new)
- `src/lib/components/FriendOrNeutralCard.svelte` (new)
- `src/lib/components/FeedPostCard.svelte` (new)
- `src/lib/components/PostCarousel.svelte` (new)
- `src/lib/components/CommunityCarousel.svelte` (new)
- `src/lib/components/PostFeed.svelte` (new)
- `src/lib/components/PostComposer.svelte`
- `src/lib/components/AddButton.svelte`
- `src/routes/Header.svelte`
- `src/routes/[id]/+page.server.ts`
- `src/routes/[id]/+page.svelte`
- `src/routes/+page.server.ts`
- `src/routes/+page.svelte`
- `src/routes/[id]/UserProfile/+page.server.ts`
- `src/routes/[id]/UserProfile/+page.svelte`
- `src/routes/[id]/UserProfile/components_Profile/Profile/+page.svelte`
- `src/routes/[id]/UserProfile/components_Profile/Friends/+page.svelte`
- `src/routes/[id]/UserProfile/components_Profile/Friends/+page.server.ts` (deleted)
- `src/routes/[id]/UserProfile/components_Profile/Communities/+page.svelte`
- `src/routes/[id]/UserProfile/components_Profile/Requests/+page.svelte`
- `src/routes/[id]/UserProfile/components_Profile/Requests/RequestCard/card.svelte`
- `src/routes/[id]/UserProfile/components_Profile/CommunityComposer.svelte` (new)
- `src/routes/[id]/UserProfile/components_Profile/CommunityPostComposer.svelte` (new)
- `src/routes/[id]/UserProfile/components_Profile/Add-Button/` (deleted)
- `scripts/seed-social.ts` (new)
- `prisma/seed.ts`
- `scripts/seed.ts` (new)
- `scripts/check-data-integrity.ts` (new)
- `src/lib/types/social.ts`
- `src/lib/server/social.ts`
- `src/lib/components/FeedPostCard.svelte`
- `src/hooks.server.ts`
- `package.json`
- `README.md`
- `CHANGES.md`
