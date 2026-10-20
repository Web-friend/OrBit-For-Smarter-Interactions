import { al as ensure_array_like, ai as attr, ak as attr_class, aj as escape_html, P as derived } from './server.js-BAwDMdxv.js';

//#region src/routes/[id]/UserProfile/components_Profile/Friends/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { friends, followers, following } = $$props;
		let activeTab = "friends";
		const tabs = derived(() => [
			{
				id: "friends",
				label: "Friends",
				count: friends.length
			},
			{
				id: "followers",
				label: "Followers",
				count: followers.length
			},
			{
				id: "following",
				label: "Following",
				count: following.length
			}
		]);
		const people = derived(() => friends);
		$$renderer.push(`<div class="flex flex-col gap-6 px-6 py-6 sm:px-10 sm:py-8"><section aria-labelledby="connections-heading" class="flex flex-col gap-5 rounded-xl border border-white/10 bg-white/5 p-4 backdrop-blur-md sm:p-6"><div class="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4"><h2 id="connections-heading" class="h4">Connections</h2></div> <div role="tablist" aria-label="Connection lists" class="flex flex-wrap gap-2"><!--[-->`);
		const each_array = ensure_array_like(tabs());
		for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
			let tab = each_array[$$index];
			$$renderer.push(`<button type="button" role="tab"${attr("aria-selected", activeTab === tab.id)}${attr_class(`btn btn-sm ${activeTab === tab.id ? "preset-filled-primary-500" : "preset-tonal"}`)}>${escape_html(tab.label)} (${escape_html(tab.count)})</button>`);
		}
		$$renderer.push(`<!--]--></div> `);
		if (people().length) {
			$$renderer.push(`<!--[0--><ul class="flex flex-col gap-3"><!--[-->`);
			const each_array_1 = ensure_array_like(people());
			for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
				let person = each_array_1[$$index_1];
				$$renderer.push(`<li><a${attr("href", `/${person.id}/UserProfile`)} class="flex items-center gap-3 rounded-lg border border-white/10 bg-white/5 p-4 backdrop-blur-sm transition hover:bg-white/10"><span role="img"${attr("aria-label", `${person.name ?? person.username ?? "User"} avatar`)} class="grid size-10 shrink-0 place-items-center rounded-full border border-white/15 bg-white/10 text-sm font-semibold text-white">${escape_html((person.name ?? person.username ?? "U").slice(0, 1).toUpperCase())}</span> <span class="flex min-w-0 flex-col"><span class="truncate text-sm font-medium text-white">${escape_html(person.name ?? person.username ?? `User ${person.id}`)}</span> <span class="truncate text-xs text-surface-400">${escape_html(person.username ? `@${person.username}` : `User ${person.id}`)}</span></span></a></li>`);
			}
			$$renderer.push(`<!--]--></ul>`);
		} else $$renderer.push(`<!--[-1--><p class="py-8 text-center text-sm text-surface-400">${escape_html("No friends yet.")}</p>`);
		$$renderer.push(`<!--]--></section></div>`);
	});
}

export { _page as _ };
//# sourceMappingURL=_page3.js-Pda5X8Lm.js.map
