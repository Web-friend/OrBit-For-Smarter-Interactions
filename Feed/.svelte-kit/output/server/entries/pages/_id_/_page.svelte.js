import { i as head, x as escape_html } from "../../../chunks/server.js";
import { t as Header } from "../../../chunks/Header.js";
import { n as CommunityCarousel, r as PostCarousel, t as PostFeed } from "../../../chunks/PostFeed.js";
import { t as FriendsTab } from "../../../chunks/FriendsTab.js";
//#region src/routes/[id]/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { data } = $$props;
		head("1icv0gg", $$renderer, ($$renderer) => {
			$$renderer.title(($$renderer) => {
				$$renderer.push(`<title>Feed · Orbit</title>`);
			});
		});
		Header($$renderer, { data });
		$$renderer.push(`<!----> `);
		FriendsTab($$renderer, {});
		$$renderer.push(`<!----> <main class="mx-auto w-full max-w-7xl space-y-12 px-4 pb-16 pt-12 sm:px-6 sm:pt-16 lg:px-8"><section aria-labelledby="recommended-posts-heading" class="space-y-5"><div class="flex items-end justify-between gap-4"><div class="space-y-2"><p class="text-[11px] font-medium uppercase tracking-[0.24em] text-cyan-300/70">${escape_html(data.isGuest ? "Guest session" : "Your daily orbit")}</p> <h1 id="recommended-posts-heading" class="text-2xl font-semibold tracking-tight text-slate-100 sm:text-3xl">Recommended posts</h1></div> <span class="mb-1 hidden text-xs tracking-wide text-slate-500 sm:block">FOR YOU</span></div> `);
		PostCarousel($$renderer, { posts: data.carouselPosts });
		$$renderer.push(`<!----></section> <section aria-labelledby="recommended-communities-heading" class="space-y-5"><div class="flex items-end justify-between gap-4"><div class="space-y-2"><p class="text-[11px] font-medium uppercase tracking-[0.24em] text-violet-300/70">Find your people</p> <h2 id="recommended-communities-heading" class="text-2xl font-semibold tracking-tight text-slate-100 sm:text-3xl">Recommended communities</h2></div> <span class="mb-1 hidden text-xs tracking-wide text-slate-500 sm:block">DISCOVER</span></div> `);
		CommunityCarousel($$renderer, { communities: data.communities });
		$$renderer.push(`<!----></section> <section aria-labelledby="latest-posts-heading" class="space-y-5"><div class="flex items-end justify-between gap-4"><div class="space-y-2"><p class="text-[11px] font-medium uppercase tracking-[0.24em] text-cyan-300/70">Latest</p> <h2 id="latest-posts-heading" class="text-2xl font-semibold tracking-tight text-slate-100 sm:text-3xl">Latest posts</h2></div> <span class="mb-1 hidden text-xs tracking-wide text-slate-500 sm:block">EVERYONE</span></div> `);
		PostFeed($$renderer, {
			posts: data.posts,
			hasMore: data.hasMorePosts
		});
		$$renderer.push(`<!----></section></main>`);
	});
}
//#endregion
export { _page as default };
