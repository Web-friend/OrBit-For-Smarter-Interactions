import { al as ensure_array_like, aj as escape_html, ai as attr, ak as attr_class, P as derived } from './server.js-DX6i2g-V.js';
import './client.js-B0P5g0xy.js';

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

export { CommunityCarousel as C, PostCarousel as P, PostFeed as a };
//# sourceMappingURL=PostFeed.js-DGtnDoU9.js.map
