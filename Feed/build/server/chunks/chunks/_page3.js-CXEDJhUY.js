import { ai as attr, al as ensure_array_like, ak as attr_class, aj as escape_html, P as derived } from './server.js-DX6i2g-V.js';
import './client.js-B0P5g0xy.js';
import { C as ChatButton } from './ChatButton.js-BBMnckd-.js';

//#region src/lib/components/FriendOrNeutralCard.svelte
function FriendOrNeutralCard($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		/**
		* The account the card is shown to.
		*
		* The chat button needs it: a conversation is opened in the section
		* of whoever is looking at the list.
		*/
		/**
		* How the signed-in viewer stands in relation to this person.
		* `friends` renders the chat and remove controls, `none` renders the
		* add control, and the two pending states render their own.
		*
		* `null` means the relationship is not known, which is the case for
		* the followers and following lists: those people may or may not be
		* friends, so no action is offered.
		*/
		/**
		* The id of the pending `FriendRequest` behind the relation. Accepting
		* and declining need this, and it is not the same number as the
		* person's user id.
		*/
		/** The current people-search query, carried through so a change can refresh the results. */
		let { id, name, username, viewerId, relation, requestId = null, searchQuery = "" } = $$props;
		const displayName = derived(() => name ?? username ?? `User ${id}`);
		const initial = derived(() => displayName().slice(0, 1).toUpperCase());
		$$renderer.push(`<li class="flex flex-wrap items-center gap-3 rounded-lg border border-white/10 bg-white/5 p-4 backdrop-blur-sm transition hover:bg-white/10"><a${attr("href", `/${id}/UserProfile`)} class="flex min-w-0 flex-1 items-center gap-3"><span role="img"${attr("aria-label", `${displayName()} avatar`)} class="grid size-10 shrink-0 place-items-center rounded-full border border-white/15 bg-white/10 text-sm font-semibold text-white">${escape_html(initial())}</span> <span class="flex min-w-0 flex-col"><span class="truncate text-sm font-medium text-white">${escape_html(displayName())}</span> <span class="truncate text-xs text-surface-400">${escape_html(username ? `@${username}` : `User ${id}`)}</span></span></a> <div class="flex shrink-0 flex-wrap items-center gap-2">`);
		if (relation === null) $$renderer.push("<!--[0-->");
		else if (relation === "friends") {
			$$renderer.push("<!--[1-->");
			ChatButton($$renderer, {
				viewerId,
				userId: id
			});
			$$renderer.push(`<!----> <form method="POST" action="?/removeFriend"><input type="hidden" name="userId"${attr("value", id)}/> <input type="hidden" name="query"${attr("value", searchQuery)}/> <button type="submit" class="btn btn-sm preset-tonal">Remove friend</button></form>`);
		} else if (relation === "request-sent") $$renderer.push(`<!--[2--><form method="POST" action="?/removeFriend"><input type="hidden" name="userId"${attr("value", id)}/> <input type="hidden" name="query"${attr("value", searchQuery)}/> <button type="submit" class="btn btn-sm preset-tonal">Cancel request</button></form>`);
		else if (relation === "request-received" && requestId !== null) $$renderer.push(`<!--[3--><form method="POST" action="?/acceptRequest"><input type="hidden" name="requestId"${attr("value", requestId)}/> <input type="hidden" name="query"${attr("value", searchQuery)}/> <button type="submit" class="btn btn-sm preset-filled-primary-500">Accept</button></form> <form method="POST" action="?/declineRequest"><input type="hidden" name="requestId"${attr("value", requestId)}/> <input type="hidden" name="query"${attr("value", searchQuery)}/> <button type="submit" class="btn btn-sm preset-tonal">Decline</button></form>`);
		else $$renderer.push(`<!--[-1--><form method="POST" action="?/addFriend"><input type="hidden" name="userId"${attr("value", id)}/> <input type="hidden" name="query"${attr("value", searchQuery)}/> <button type="submit" class="btn btn-sm preset-filled-primary-500">Add friend</button></form>`);
		$$renderer.push(`<!--]--></div></li>`);
	});
}
//#endregion
//#region src/routes/[id]/UserProfile/components_Profile/Friends/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		/** The account the page belongs to, which is the one doing the looking. */
		/**
		* Whether the profile being looked at belongs to the visitor.
		*
		* The lists always describe the profile's owner. The controls beside
		* them describe the visitor's own relationships, so they are only
		* offered on the visitor's own profile: on somebody else's profile the
		* connections are a read-only list.
		*/
		/** Results of the last people search, or undefined when none has run. */
		/** The query that produced `searchResults`. */
		/** A message from the last people-search action, if it failed. */
		/** Whether that message describes a success rather than a failure. */
		let { friends, followers, following, viewerId, isOwner, searchResults, searchQuery = "", peopleMessage = "", peopleSucceeded = false } = $$props;
		let activeTab = "friends";
		let searchInput = "";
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
		/** True once a search has been run, even if it matched nobody. */
		const hasSearched = derived(() => searchResults !== void 0);
		$$renderer.push(`<div class="flex flex-col gap-6 px-6 py-6 sm:px-10 sm:py-8"><section aria-labelledby="connections-heading" class="flex flex-col gap-5 rounded-xl border border-white/10 bg-white/5 p-4 backdrop-blur-md sm:p-6"><div class="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4"><h2 id="connections-heading" class="h4">Connections</h2> `);
		if (isOwner) $$renderer.push(`<!--[0--><form method="POST" action="?/searchUsers" class="flex gap-2"><label class="sr-only" for="people-search">Search people</label> <input id="people-search" name="query" type="search" placeholder="Search people" maxlength="64" class="w-56 min-w-0 rounded-md border border-white/20 bg-white/5 px-3 py-2 text-sm text-white placeholder:text-surface-400"${attr("value", searchInput)}/> <button type="submit" class="btn btn-sm preset-filled-primary-500">Search</button></form>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></div> <div role="tablist" aria-label="Connection lists" class="flex flex-wrap gap-2"><!--[-->`);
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
				FriendOrNeutralCard($$renderer, {
					id: person.id,
					name: person.name,
					username: person.username,
					viewerId,
					relation: isOwner && true ? "friends" : null,
					searchQuery
				});
			}
			$$renderer.push(`<!--]--></ul>`);
		} else $$renderer.push(`<!--[-1--><p class="py-8 text-center text-sm text-surface-400">${escape_html("No friends yet.")}</p>`);
		$$renderer.push(`<!--]--></section> `);
		if (isOwner && hasSearched()) {
			$$renderer.push(`<!--[0--><section aria-labelledby="search-results-heading" class="flex flex-col gap-5 rounded-xl border border-white/10 bg-white/5 p-4 backdrop-blur-md sm:p-6"><div class="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4"><h2 id="search-results-heading" class="h4">Search results `);
			if (searchQuery) $$renderer.push(`<!--[0--><span class="text-sm font-normal text-surface-400">for “${escape_html(searchQuery)}”</span>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></h2> <span class="text-xs text-surface-400">${escape_html(searchResults?.length ?? 0)} ${escape_html(searchResults?.length === 1 ? "person" : "people")}</span></div> `);
			if (peopleMessage) $$renderer.push(`<!--[0--><p role="status"${attr_class(`rounded-xl border p-3 text-sm ${peopleSucceeded ? "border-emerald-300/20 bg-emerald-400/10 text-emerald-200" : "border-rose-300/20 bg-rose-400/10 text-rose-200"}`)}>${escape_html(peopleMessage)}</p>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			if (searchResults?.length) {
				$$renderer.push(`<!--[0--><ul class="flex flex-col gap-3"><!--[-->`);
				const each_array_2 = ensure_array_like(searchResults);
				for (let $$index_2 = 0, $$length = each_array_2.length; $$index_2 < $$length; $$index_2++) {
					let person = each_array_2[$$index_2];
					FriendOrNeutralCard($$renderer, {
						id: person.id,
						name: person.name,
						username: person.username,
						viewerId,
						relation: person.relation,
						requestId: person.requestId,
						searchQuery
					});
				}
				$$renderer.push(`<!--]--></ul>`);
			} else $$renderer.push(`<!--[-1--><p class="py-8 text-center text-sm text-surface-400">Nobody matches “${escape_html(searchQuery)}”.</p>`);
			$$renderer.push(`<!--]--></section>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></div>`);
	});
}

export { _page as _ };
//# sourceMappingURL=_page3.js-CXEDJhUY.js.map
