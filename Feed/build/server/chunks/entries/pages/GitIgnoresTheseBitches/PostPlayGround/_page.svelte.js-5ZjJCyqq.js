import { ae as head, ah as ensure_array_like, aj as spread_props } from '../../../../chunks/server.js-N7t7B-A_.js';
import { P as PostCard } from '../../../../chunks/PostCard.js-Bonm1CY4.js';
import '../../../../chunks/shared.js-aOE7U-Iu.js';

//#region src/routes/GitIgnoresTheseBitches/PostPlayGround/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { data } = $$props;
		head("18myxkr", $$renderer, ($$renderer) => {
			$$renderer.title(($$renderer) => {
				$$renderer.push(`<title>Posts</title>`);
			});
			$$renderer.push(`<meta name="description" content="Community posts."/>`);
		});
		$$renderer.push(`<main class="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6 sm:p-10">`);
		const each_array = ensure_array_like(data.posts);
		if (each_array.length !== 0) {
			$$renderer.push("<!--[-->");
			for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
				let post = each_array[$$index];
				PostCard($$renderer, spread_props([post]));
			}
		} else $$renderer.push(`<!--[!--><p class="rounded-xl border border-white/10 bg-white/5 p-8 text-center text-surface-300">No posts yet.</p>`);
		$$renderer.push(`<!--]--></main>`);
	});
}

export { _page as default };
//# sourceMappingURL=_page.svelte.js-5ZjJCyqq.js.map
