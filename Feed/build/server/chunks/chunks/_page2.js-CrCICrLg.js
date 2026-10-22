import { aj as escape_html, ak as attr_class, ai as attr, al as ensure_array_like, an as spread_props, P as derived } from './server.js-DX6i2g-V.js';
import './client.js-B0P5g0xy.js';
import { P as PostCard } from './PostCard.js-DpFX6n4_.js';
import { C as ChatButton } from './ChatButton.js-BBMnckd-.js';

//#region src/routes/[id]/UserProfile/components_Profile/Profile/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		/** The account looking at the profile. */
		let { profile, posts, stats, profileId, viewerId, isOwner, viewerFollowsProfile, canFollow } = $$props;
		let bioExpanded = false;
		const statItems = derived(() => [
			{
				label: "Friends",
				value: stats.friends
			},
			{
				label: "Followers",
				value: stats.followers
			},
			{
				label: "Following",
				value: stats.following
			},
			{
				label: "Communities",
				value: stats.communities
			},
			{
				label: "Own Communities",
				value: stats.ownCommunities
			}
		]);
		$$renderer.push(`<div class="flex w-full flex-col gap-6 px-6 py-6 sm:px-10 sm:py-8"><section aria-label="Profile summary" class="rounded-xl border border-white/10 bg-white/5 p-8 backdrop-blur-md sm:p-10"><div class="flex flex-col items-center gap-16"><div class="flex flex-col items-center gap-8 text-center"><div role="img" aria-label="User avatar placeholder" class="grid size-16 shrink-0 place-items-center rounded-full border border-white/15 bg-white/10 text-xl font-semibold text-white">${escape_html((profile.username ?? profile.name ?? "U").slice(0, 1).toUpperCase())}</div> <div class="flex flex-col gap-3"><h1 class="h3">${escape_html(profile.username ?? profile.name ?? "User")}</h1> <p class="text-sm text-surface-300">${escape_html(profile.selectedPlan ?? profile.workspaceType ?? "Member")}</p> `);
		if (profile.description) {
			$$renderer.push(`<!--[0--><div class="flex max-w-2xl flex-col items-center gap-2"><p${attr_class(`text-sm whitespace-pre-wrap text-surface-300 line-clamp-4`)}>${escape_html(profile.description)}</p> `);
			if (profile.description.length > 240) $$renderer.push(`<!--[0--><button type="button" class="text-xs font-medium text-cyan-300 transition hover:text-cyan-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"${attr("aria-expanded", bioExpanded)}>${escape_html("Read more")}</button>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></div>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <section aria-label="Profile skills" class="mb-8 flex max-w-2xl flex-col items-center gap-3"><h2 class="text-xs font-semibold uppercase tracking-wider text-surface-400">Skills</h2> `);
		if (profile.skills.length) {
			$$renderer.push(`<!--[0--><ul class="flex flex-wrap justify-center gap-2"><!--[-->`);
			const each_array = ensure_array_like(profile.skills);
			for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
				let skill = each_array[$$index];
				$$renderer.push(`<li class="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1 text-xs text-cyan-100">${escape_html(skill)}</li>`);
			}
			$$renderer.push(`<!--]--></ul>`);
		} else $$renderer.push(`<!--[-1--><p class="text-sm text-surface-400">No skills added yet.</p>`);
		$$renderer.push(`<!--]--></section> `);
		if (canFollow) $$renderer.push(`<!--[0--><form method="POST"${attr("action", viewerFollowsProfile ? "?/unfollow" : "?/follow")}><input type="hidden" name="userId"${attr("value", profileId)}/> <button type="submit"${attr_class(`btn ${viewerFollowsProfile ? "preset-tonal" : "preset-filled-primary-500"}`)}>${escape_html(viewerFollowsProfile ? "Unfollow" : "Follow")}</button></form>`);
		else if (isOwner) $$renderer.push(`<!--[1--><p class="text-xs text-surface-400">This is your profile.</p>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (!isOwner) {
			$$renderer.push("<!--[0-->");
			ChatButton($$renderer, {
				viewerId,
				userId: profileId,
				label: "Message"
			});
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></div></div></div> <ul aria-label="Profile statistics" class="flex w-full flex-wrap items-center gap-x-6 gap-y-5 text-center text-sm text-surface-200"><!--[-->`);
		const each_array_1 = ensure_array_like(statItems());
		for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
			let stat = each_array_1[$$index_1];
			$$renderer.push(`<li class="min-w-32 flex-1"><span class="block text-2xl font-semibold text-white">${escape_html(stat.value)}</span> <span class="block">${escape_html(stat.label)}</span></li>`);
		}
		$$renderer.push(`<!--]--></ul></section> <section aria-labelledby="personal-posts-heading" class="flex flex-col gap-5 rounded-xl border border-white/10 bg-white/5 p-4 backdrop-blur-md sm:p-6"><div class="flex items-center justify-between gap-4 border-b border-white/10 pb-4"><h2 id="personal-posts-heading" class="h4">Personal Posts</h2> <span class="text-xs text-surface-400">${escape_html(posts.length)} ${escape_html(posts.length === 1 ? "post" : "posts")}</span></div> `);
		if (posts.length) {
			$$renderer.push(`<!--[0--><div class="flex flex-col gap-5"><!--[-->`);
			const each_array_2 = ensure_array_like(posts);
			for (let $$index_2 = 0, $$length = each_array_2.length; $$index_2 < $$length; $$index_2++) {
				let post = each_array_2[$$index_2];
				PostCard($$renderer, spread_props([post]));
			}
			$$renderer.push(`<!--]--></div>`);
		} else $$renderer.push(`<!--[-1--><p class="py-8 text-center text-sm text-surface-400">No personal posts yet.</p>`);
		$$renderer.push(`<!--]--></section></div>`);
	});
}

export { _page as _ };
//# sourceMappingURL=_page2.js-CrCICrLg.js.map
