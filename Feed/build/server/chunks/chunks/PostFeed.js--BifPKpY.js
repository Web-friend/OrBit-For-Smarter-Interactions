import { ai as attr, al as ensure_array_like, aj as escape_html, ak as attr_class, P as derived } from './server.js-BAwDMdxv.js';
import './client.js-04BuVRvB.js';
import { A as AddButton } from './AddButton.js-CIU_Wj4N.js';

//#region src/routes/Header.svelte
function Header($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let menuOpen = false;
		let { data } = $$props;
		$$renderer.push(`<header class="mx-auto w-full max-w-7xl px-4 pt-6 sm:px-6 lg:px-8"><nav aria-label="Main navigation" class="relative flex min-h-20 items-center gap-4 rounded-2xl border border-white/10 bg-slate-950/75 px-4 shadow-[0_0_32px_rgba(34,211,238,0.12),0_18px_60px_rgba(2,6,23,0.65)] backdrop-blur-xl sm:gap-6 sm:px-6"><a href="/" class="group flex shrink-0 items-center gap-3" aria-label="Orbit home"><span class="flex size-10 items-center justify-center rounded-xl border border-cyan-300/25 bg-cyan-400/10 text-cyan-200 shadow-[0_0_22px_rgba(34,211,238,0.18)] transition group-hover:border-cyan-200/50 group-hover:shadow-[0_0_28px_rgba(34,211,238,0.32)]" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" class="size-5"><path d="M12 3.5 14.5 9.5 20.5 12l-6 2.5-2.5 6-2.5-6-6-2.5 6-2.5L12 3.5Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"></path><circle cx="18.5" cy="5.5" r="1" fill="currentColor"></circle></svg></span> <span class="hidden text-sm font-semibold tracking-[0.22em] text-slate-100 sm:block">ORBIT</span></a> <form role="search" class="mx-auto flex h-11 min-w-0 max-w-xl flex-1 items-center gap-3 rounded-xl border border-white/10 bg-slate-900/80 px-3.5 text-slate-400 transition focus-within:border-cyan-300/50 focus-within:shadow-[0_0_20px_rgba(34,211,238,0.12)]"><svg viewBox="0 0 24 24" fill="none" class="size-[18px] shrink-0" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8" stroke="currentColor" stroke-width="1.6"></circle><path d="m16 16 4 4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"></path></svg> <input type="search" name="search" placeholder="Search anything..." aria-label="Search anything" class="w-full min-w-0 bg-transparent text-sm text-slate-100 outline-none placeholder:text-slate-500"/> <kbd class="hidden shrink-0 rounded-md border border-white/10 bg-slate-950 px-1.5 py-0.5 font-sans text-[10px] text-slate-500 sm:inline">⌘ K</kbd></form> <div class="ml-auto flex shrink-0 items-center gap-2 sm:gap-3">`);
		if (data.isGuest) $$renderer.push(`<!--[0--><a href="/Auth" class="inline-flex h-10 items-center justify-center rounded-xl border border-cyan-300/25 bg-cyan-400/10 px-3 text-xs font-semibold text-cyan-100 shadow-[0_0_16px_rgba(34,211,238,0.1)] transition hover:border-cyan-200/50 hover:bg-cyan-300/15 hover:shadow-[0_0_22px_rgba(34,211,238,0.2)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 sm:px-4 sm:text-sm">Log in</a>`);
		else $$renderer.push(`<!--[-1--><form method="POST" action="/logout"><button type="submit" class="inline-flex h-10 items-center justify-center rounded-xl border border-cyan-300/25 bg-cyan-400/10 px-3 text-xs font-semibold text-cyan-100 shadow-[0_0_16px_rgba(34,211,238,0.1)] transition hover:border-cyan-200/50 hover:bg-cyan-300/15 hover:shadow-[0_0_22px_rgba(34,211,238,0.2)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 sm:px-4 sm:text-sm">Log out</button></form>`);
		$$renderer.push(`<!--]--> <button type="button" aria-label="Inbox" class="relative flex size-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] text-slate-300 transition hover:border-cyan-300/40 hover:bg-cyan-300/[0.08] hover:text-cyan-100 hover:shadow-[0_0_18px_rgba(34,211,238,0.14)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"><svg viewBox="0 0 24 24" fill="none" class="size-5" aria-hidden="true"><path d="M4 5.5h16v13H4v-13Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"></path><path d="M4 13h4l1.5 2h5L16 13h4" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"></path></svg> <span class="absolute right-2 top-2 size-1.5 rounded-full bg-cyan-300 shadow-[0_0_8px_rgba(103,232,249,0.9)]" aria-hidden="true"></span></button> `);
		AddButton($$renderer, {});
		$$renderer.push(`<!----> <a${attr("href", data.userId ? `/${data.userId}/UserProfile` : "/Auth")} aria-label="User profile" class="flex size-10 items-center justify-center overflow-hidden rounded-xl border border-violet-300/30 bg-gradient-to-br from-violet-400/20 to-cyan-300/10 text-violet-100 shadow-[0_0_16px_rgba(167,139,250,0.12)] transition hover:border-violet-200/60 hover:shadow-[0_0_22px_rgba(167,139,250,0.25)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300"><svg viewBox="0 0 24 24" fill="none" class="size-5" aria-hidden="true"><circle cx="12" cy="8" r="3.25" stroke="currentColor" stroke-width="1.5"></circle><path d="M5.5 20c.8-3.1 3-4.75 6.5-4.75s5.7 1.65 6.5 4.75" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"></path></svg></a> <div class="relative"><button type="button" aria-label="Open menu"${attr("aria-expanded", menuOpen)} aria-controls="empty-menu" class="flex size-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] text-slate-300 transition hover:border-violet-300/40 hover:bg-violet-300/[0.08] hover:text-violet-100 hover:shadow-[0_0_18px_rgba(167,139,250,0.14)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300"><svg viewBox="0 0 24 24" fill="none" class="size-5" aria-hidden="true"><circle cx="5" cy="12" r="1" fill="currentColor"></circle><circle cx="12" cy="12" r="1" fill="currentColor"></circle><circle cx="19" cy="12" r="1" fill="currentColor"></circle></svg></button> `);
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></div></div></nav></header>`);
	});
}
//#endregion
//#region src/lib/components/FeedPostCard.svelte
function FeedPostCard($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		/** Renders a compact variant for the horizontal carousel. */
		let { post, compact = false } = $$props;
		const author = derived(() => post.authorName ?? post.authorUsername ?? `User ${post.userId}`);
		const handle = derived(() => post.authorUsername ? `@${post.authorUsername}` : null);
		const initial = derived(() => author().slice(0, 1).toUpperCase());
		$$renderer.push(`<article${attr_class(`card preset-outlined-surface-300-700 bg-surface-50-950/70 shadow-xl backdrop-blur-md ${compact ? "p-5" : "p-6 sm:p-8"}`)}><header class="flex items-center gap-4"><a${attr("href", `/${post.userId}/UserProfile`)} class="grid size-12 shrink-0 place-items-center rounded-full border border-white/15 bg-white/10 text-surface-100 transition hover:border-cyan-300/40"${attr("aria-label", `${author()}'s profile`)}><span aria-hidden="true" class="font-semibold">${escape_html(initial())}</span></a> <div class="flex min-w-0 flex-1 flex-col"><a${attr("href", `/${post.userId}/UserProfile`)} class="truncate font-semibold text-surface-50 transition hover:text-cyan-200">${escape_html(author())}</a> `);
		if (handle()) $$renderer.push(`<!--[0--><span class="truncate text-xs text-surface-400">${escape_html(handle())}</span>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></div></header> <div class="mt-6 space-y-3"><h2 class="h3 text-surface-50">${escape_html(post.title)}</h2> `);
		if (post.content) $$renderer.push(`<!--[0--><p class="whitespace-pre-wrap text-sm leading-relaxed text-surface-200 sm:text-base">${escape_html(post.content)}</p>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></div></article>`);
	});
}
//#endregion
//#region src/lib/components/PostCarousel.svelte
function PostCarousel($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		/** Shown when there is nothing to show. */
		let { posts, emptyMessage = "No posts yet." } = $$props;
		if (posts.length) {
			$$renderer.push(`<!--[0--><div role="region" aria-label="Recommended posts carousel" class="flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain pb-4"><!--[-->`);
			const each_array = ensure_array_like(posts);
			for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
				let post = each_array[$$index];
				$$renderer.push(`<div class="w-[78vw] max-w-[24rem] shrink-0 snap-start">`);
				FeedPostCard($$renderer, {
					post,
					compact: true
				});
				$$renderer.push(`<!----></div>`);
			}
			$$renderer.push(`<!--]--></div>`);
		} else $$renderer.push(`<!--[-1--><p class="rounded-2xl border border-cyan-200/10 bg-cyan-300/[0.035] px-6 py-12 text-center text-sm text-slate-500">${escape_html(emptyMessage)}</p>`);
		$$renderer.push(`<!--]-->`);
	});
}
//#endregion
//#region src/lib/components/CommunityCarousel.svelte
function CommunityCarousel($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { communities, emptyMessage = "No communities yet." } = $$props;
		if (communities.length) {
			$$renderer.push(`<!--[0--><div role="region" aria-label="Recommended communities carousel" class="flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain pb-4"><!--[-->`);
			const each_array = ensure_array_like(communities);
			for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
				let community = each_array[$$index];
				$$renderer.push(`<article class="flex h-52 w-[78vw] max-w-[19rem] shrink-0 snap-start flex-col justify-between rounded-2xl border border-violet-200/10 bg-gradient-to-br from-violet-300/[0.035] via-slate-900/50 to-slate-950/80 p-5 shadow-[0_0_26px_rgba(167,139,250,0.045),0_16px_34px_rgba(2,6,23,0.3)] transition duration-300 hover:border-violet-200/25 hover:shadow-[0_0_30px_rgba(167,139,250,0.09),0_16px_34px_rgba(2,6,23,0.4)] sm:h-56 sm:w-[calc((100%-2rem)/3)]"><div class="flex flex-col gap-2"><h3 class="truncate font-semibold text-slate-100">${escape_html(community.name)}</h3> <p class="line-clamp-3 text-sm leading-relaxed text-slate-400">${escape_html(community.description ?? "No description yet.")}</p></div> <p class="text-xs text-slate-500">${escape_html(community.memberCount)} ${escape_html(community.memberCount === 1 ? "member" : "members")}</p></article>`);
			}
			$$renderer.push(`<!--]--></div>`);
		} else $$renderer.push(`<!--[-1--><p class="rounded-2xl border border-violet-200/10 bg-violet-300/[0.035] px-6 py-12 text-center text-sm text-slate-500">${escape_html(emptyMessage)}</p>`);
		$$renderer.push(`<!--]-->`);
	});
}
//#endregion
//#region src/lib/components/PostFeed.svelte
function PostFeed($$renderer, $$props) {
	/** The first page of posts, loaded with the page. */
	/** Whether more posts exist beyond the first page. */
	/** The action that loads the next page. */
	let { posts, hasMore, loadMoreAction = "?/loadMorePosts", emptyMessage = "No posts yet. Follow some people to fill your feed." } = $$props;
	let extraPosts = [];
	let moreAvailable = hasMore;
	const feedPosts = derived(() => [...posts, ...extraPosts]);
	const nextOffset = derived(() => feedPosts().length);
	if (feedPosts().length) {
		$$renderer.push(`<!--[0--><div class="flex flex-col gap-5"><!--[-->`);
		const each_array = ensure_array_like(feedPosts());
		for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
			let post = each_array[$$index];
			FeedPostCard($$renderer, { post });
		}
		$$renderer.push(`<!--]--></div> `);
		if (moreAvailable) $$renderer.push(`<!--[0--><form method="POST"${attr("action", loadMoreAction)} class="flex justify-center pt-2"><input type="hidden" name="offset"${attr("value", nextOffset())}/> <button type="submit" class="btn btn-sm preset-tonal">Load more posts</button></form>`);
		else $$renderer.push(`<!--[-1--><p class="py-4 text-center text-xs text-slate-500">You have reached the end.</p>`);
		$$renderer.push(`<!--]-->`);
	} else $$renderer.push(`<!--[-1--><p class="rounded-2xl border border-white/10 bg-white/[0.03] px-6 py-16 text-center text-sm text-slate-400">${escape_html(emptyMessage)}</p>`);
	$$renderer.push(`<!--]-->`);
}

export { CommunityCarousel as C, Header as H, PostCarousel as P, PostFeed as a };
//# sourceMappingURL=PostFeed.js--BifPKpY.js.map
