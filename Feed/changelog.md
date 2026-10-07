# Changelog

## 2026-10-07 — Install Skeleton UI and refresh the profile settings layout

- Installed Skeleton UI `@skeletonlabs/skeleton` and its Svelte package `@skeletonlabs/skeleton-svelte` (both version `5.0.1`) as development dependencies.
- Registered Skeleton's core styles, Svelte styles, and Cerberus theme in the global stylesheet, and enabled the theme with `data-theme="cerberus"` on the document root.
- Restored visible breathing room around the profile page: the layout now has `1.5rem` of padding at its outside edges and a `1.5rem` gap between the left navigation and the right settings panel. Both panels retain their full-height stretch and translucent blurred surfaces.
- Replaced the left sidebar's plain text list items with full-width Skeleton buttons while preserving the original labels. The current Profile item is highlighted; buttons have animated hover lift, shadow, and pressed states, and Log out uses an error-toned style.
- Added padded, bordered surfaces to each settings section and to the username/password subsections, giving the content clear spacing inside the larger right panel.
- Replaced the section headings with Skeleton typography utilities and styled the phone, username, verification-key, password, and profile-picture file inputs with Skeleton's input utility.
- Removed the old horizontal rules because the separated, padded section cards now provide the visual grouping.

