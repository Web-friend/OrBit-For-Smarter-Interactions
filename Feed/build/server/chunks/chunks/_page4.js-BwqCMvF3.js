import { al as ensure_array_like, ai as attr, ak as attr_class, aj as escape_html, P as derived } from './server.js-BAwDMdxv.js';
import './client.js-OzFB2GKm.js';

//#region src/routes/[id]/UserProfile/components_Profile/Communities/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		/**
		* Whether the profile being looked at belongs to the visitor.
		*
		* The first two lists describe the profile's owner, so the roles in
		* them are the owner's. Only on the visitor's own profile are those
		* roles the visitor's as well, and only then may a membership be
		* joined or left.
		*/
		let { communities, ownedCommunities, browseCommunities, viewerId, isOwner } = $$props;
		let activeTab = "yours";
		const tabs = derived(() => [
			{
				id: "yours",
				label: isOwner ? "Your communities" : "Communities",
				count: communities.length
			},
			{
				id: "owned",
				label: "Owned",
				count: ownedCommunities.length
			},
			{
				id: "discover",
				label: "Discover",
				count: browseCommunities.length
			}
		]);
		const listed = derived(() => communities);
		/**
		* Whether the roles in the list on screen describe the visitor.
		*
		* The discover list always does. The other two describe the profile's
		* owner, so they only do on the visitor's own profile.
		*/
		const listedIsViewerScoped = derived(() => isOwner);
		$$renderer.push(`<div class="flex flex-col gap-6 px-6 py-6 sm:px-10 sm:py-8"><section aria-labelledby="communities-heading" class="flex flex-col gap-5 rounded-xl border border-white/10 bg-white/5 p-4 backdrop-blur-md sm:p-6"><div class="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4"><h2 id="communities-heading" class="h4">Communities</h2></div> <div role="tablist" aria-label="Community lists" class="flex flex-wrap gap-2"><!--[-->`);
		const each_array = ensure_array_like(tabs());
		for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
			let tab = each_array[$$index];
			$$renderer.push(`<button type="button" role="tab"${attr("aria-selected", activeTab === tab.id)}${attr_class(`btn btn-sm ${activeTab === tab.id ? "preset-filled-primary-500" : "preset-tonal"}`)}>${escape_html(tab.label)} (${escape_html(tab.count)})</button>`);
		}
		$$renderer.push(`<!--]--></div> `);
		if (listed().length) {
			$$renderer.push(`<!--[0--><ul class="flex flex-col gap-3"><!--[-->`);
			const each_array_1 = ensure_array_like(listed());
			for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
				let community = each_array_1[$$index_1];
				$$renderer.push(`<li class="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-white/10 bg-white/5 p-4 backdrop-blur-sm transition hover:bg-white/10"><div class="flex min-w-0 flex-col"><div class="flex flex-wrap items-center gap-2"><p class="truncate text-sm font-medium text-white">${escape_html(community.name)}</p> `);
				if (community.role !== "none" && community.role !== "member") $$renderer.push(`<!--[0--><span class="rounded-full border border-violet-300/20 bg-violet-300/10 px-2 py-0.5 text-xs capitalize text-violet-100">${escape_html(community.role)}</span>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--></div> <p class="truncate text-xs text-surface-400">${escape_html(community.description ?? "No description yet.")}</p> <p class="text-xs text-surface-400">${escape_html(community.memberCount)} members</p></div> `);
				if (listedIsViewerScoped() && viewerId !== null && community.role === "none") $$renderer.push(`<!--[0--><form method="POST" action="?/joinCommunity"><input type="hidden" name="communityId"${attr("value", community.id)}/> <button type="submit" class="btn btn-sm preset-filled-primary-500">Join</button></form>`);
				else if (listedIsViewerScoped() && viewerId !== null && community.role === "member" && community.creatorId !== viewerId) $$renderer.push(`<!--[1--><form method="POST" action="?/leaveCommunity"><input type="hidden" name="communityId"${attr("value", community.id)}/> <button type="submit" class="btn btn-sm preset-tonal">Leave</button></form>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--></li>`);
			}
			$$renderer.push(`<!--]--></ul>`);
		} else $$renderer.push(`<!--[-1--><p class="py-8 text-center text-sm text-surface-400">${escape_html("You have not joined any communities yet.")}</p>`);
		$$renderer.push(`<!--]--></section></div>`);
	});
}

export { _page as _ };
//# sourceMappingURL=_page4.js-BwqCMvF3.js.map
