import { ag as escape_html, ai as ensure_array_like, aj as spread_props } from './server.js-DjyTMdM4.js';
import { A as AddButton } from './AddButton.js-CW3UqTPJ.js';
import { P as PostCard } from './PostCard.js-C5zKamqL.js';

//#region src/routes/[id]/UserProfile/components_Profile/Profile/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { profile, posts } = $$props;
		$$renderer.push(`<div class="flex w-full flex-col gap-6 px-6 py-6 sm:px-10 sm:py-8"><section aria-label="Profile summary" class="rounded-xl border border-white/10 bg-white/5 p-8 backdrop-blur-md sm:p-10"><div class="flex flex-col items-center gap-16"><div class="flex flex-col items-center gap-8 text-center"><div role="img" aria-label="User avatar placeholder" class="grid size-16 shrink-0 place-items-center rounded-full border border-white/15 bg-white/10 text-xl font-semibold text-white">${escape_html((profile.username ?? profile.name ?? "U").slice(0, 1).toUpperCase())}</div> <div class="flex flex-col gap-3"><h1 class="h3">${escape_html(profile.username ?? profile.name ?? "User")}</h1> <p class="text-sm text-surface-300">${escape_html(profile.selectedPlan ?? profile.workspaceType ?? "Member")}</p> <section aria-label="Profile skills" class="mb-8 flex max-w-2xl flex-col items-center gap-3"><h2 class="text-xs font-semibold uppercase tracking-wider text-surface-400">Skills</h2> `);
		if (profile.skills.length) {
			$$renderer.push(`<!--[0--><ul class="flex flex-wrap justify-center gap-2"><!--[-->`);
			const each_array = ensure_array_like(profile.skills);
			for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
				let skill = each_array[$$index];
				$$renderer.push(`<li class="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1 text-xs text-cyan-100">${escape_html(skill)}</li>`);
			}
			$$renderer.push(`<!--]--></ul>`);
		} else $$renderer.push(`<!--[-1--><p class="text-sm text-surface-400">No skills added yet.</p>`);
		$$renderer.push(`<!--]--></section></div></div></div> <ul aria-label="Profile statistics" class="flex w-full flex-wrap items-center gap-x-6 gap-y-5 text-center text-sm text-surface-200"><li class="min-w-32 flex-1">Friends</li> <li class="min-w-32 flex-1">Followers</li> <li class="min-w-32 flex-1">Following</li> <li class="min-w-32 flex-1">Communities</li> <li class="min-w-32 flex-1">Own Communities</li></ul> <div class="mt-6 flex justify-end">`);
		AddButton($$renderer, {});
		$$renderer.push(`<!----></div></section> <section aria-labelledby="personal-posts-heading" class="flex flex-col gap-5 rounded-xl border border-white/10 bg-white/5 p-4 backdrop-blur-md sm:p-6"><div class="flex items-center justify-between gap-4 border-b border-white/10 pb-4"><h2 id="personal-posts-heading" class="h4">Personal Posts</h2> <span class="text-xs text-surface-400">${escape_html(posts.length)} ${escape_html(posts.length === 1 ? "post" : "posts")}</span></div> `);
		if (posts.length) {
			$$renderer.push(`<!--[0--><div class="flex flex-col gap-5"><!--[-->`);
			const each_array_1 = ensure_array_like(posts);
			for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
				let post = each_array_1[$$index_1];
				PostCard($$renderer, spread_props([post]));
			}
			$$renderer.push(`<!--]--></div>`);
		} else $$renderer.push(`<!--[-1--><p class="py-8 text-center text-sm text-surface-400">No personal posts yet.</p>`);
		$$renderer.push(`<!--]--></section></div>`);
	});
}

export { _page as _ };
//# sourceMappingURL=_page2.js-CnZuRONW.js.map
