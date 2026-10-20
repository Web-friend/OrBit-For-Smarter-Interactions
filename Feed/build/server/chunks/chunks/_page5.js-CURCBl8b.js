import { ai as attr, aj as escape_html, al as ensure_array_like, P as derived } from './server.js-BAwDMdxv.js';
import './client.js-04BuVRvB.js';

//#region src/routes/[id]/UserProfile/components_Profile/Requests/RequestCard/card.svelte
function Card($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { requestId, displayName, username, direction } = $$props;
		const initial = derived(() => (displayName || username || "?").slice(0, 1).toUpperCase());
		const label = derived(() => username ? `@${username}` : "No username yet");
		$$renderer.push(`<article class="flex items-center justify-between gap-4 rounded-lg border border-white/10 bg-white/5 p-4 backdrop-blur-sm transition hover:bg-white/10"><div class="flex min-w-0 items-center gap-3"><div role="img"${attr("aria-label", `${displayName} avatar`)} class="grid size-10 shrink-0 place-items-center rounded-full border border-white/15 bg-white/10 text-sm font-semibold text-white">${escape_html(initial())}</div> <div class="flex min-w-0 flex-col"><p class="truncate text-sm font-medium text-white">${escape_html(displayName)}</p> <p class="truncate text-xs text-surface-400">${escape_html(label())}</p></div></div> <div class="flex shrink-0 items-center gap-2">`);
		if (direction === "incoming") $$renderer.push(`<!--[0--><form method="POST" action="?/acceptRequest"><input type="hidden" name="requestId"${attr("value", requestId)}/> <button type="submit" class="btn btn-sm preset-filled-primary-500">Accept</button></form> <form method="POST" action="?/declineRequest"><input type="hidden" name="requestId"${attr("value", requestId)}/> <button type="submit" class="btn btn-sm preset-tonal">Decline</button></form>`);
		else $$renderer.push(`<!--[-1--><span class="rounded-full border border-amber-300/20 bg-amber-300/10 px-2.5 py-1 text-xs text-amber-200">Pending</span>`);
		$$renderer.push(`<!--]--></div></article>`);
	});
}
//#endregion
//#region src/routes/[id]/UserProfile/components_Profile/Requests/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { friendRequests } = $$props;
		let showPending = true;
		let showReceived = true;
		let selectedType = "Friends";
		const incoming = derived(() => friendRequests.filter((request) => request.direction === "incoming"));
		const outgoing = derived(() => friendRequests.filter((request) => request.direction === "outgoing"));
		$$renderer.push(`<div class="rounded-xl border border-white/10 bg-white/5 p-6 text-white backdrop-blur-xl"><section class="relative mb-6 rounded-xl border border-white/10 bg-white/5 p-4 backdrop-blur-md"><div class="flex flex-wrap items-start justify-between gap-4 pr-32"><div class="flex flex-wrap items-start gap-4"><div class="flex flex-col gap-2"><button type="button" class="text-xs font-semibold uppercase tracking-wider text-surface-300 hover:text-white"${attr("aria-expanded", showPending)}>Sent Requests (${escape_html(outgoing().length)})</button> `);
		{
			$$renderer.push(`<!--[0--><ul class="flex flex-col gap-1 text-sm text-surface-200">`);
			const each_array = ensure_array_like(outgoing());
			if (each_array.length !== 0) {
				$$renderer.push("<!--[-->");
				for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
					let request = each_array[$$index];
					$$renderer.push(`<li class="rounded-md px-2 py-1 hover:bg-white/5">${escape_html(request.user.name ?? request.user.username ?? `User ${request.user.id}`)}</li>`);
				}
			} else $$renderer.push(`<!--[!--><li class="px-2 py-1 text-surface-400">No sent requests.</li>`);
			$$renderer.push(`<!--]--></ul>`);
		}
		$$renderer.push(`<!--]--></div> <div class="flex flex-col gap-2"><button type="button" class="text-xs font-semibold uppercase tracking-wider text-surface-300 hover:text-white"${attr("aria-expanded", showReceived)}>Received Requests (${escape_html(incoming().length)})</button> `);
		{
			$$renderer.push(`<!--[0--><ul class="flex flex-col gap-1 text-sm text-surface-200">`);
			const each_array_1 = ensure_array_like(incoming());
			if (each_array_1.length !== 0) {
				$$renderer.push("<!--[-->");
				for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
					let request = each_array_1[$$index_1];
					$$renderer.push(`<li class="rounded-md px-2 py-1 hover:bg-white/5">${escape_html(request.user.name ?? request.user.username ?? `User ${request.user.id}`)}</li>`);
				}
			} else $$renderer.push(`<!--[!--><li class="px-2 py-1 text-surface-400">No received requests.</li>`);
			$$renderer.push(`<!--]--></ul>`);
		}
		$$renderer.push(`<!--]--></div></div> <div class="absolute right-4 top-4">`);
		$$renderer.select({
			class: "select btn-sm w-32",
			value: selectedType,
			"aria-label": "Request type"
		}, ($$renderer) => {
			$$renderer.option({ value: "Friends" }, ($$renderer) => {
				$$renderer.push(`Friends`);
			});
			$$renderer.option({ value: "Communities" }, ($$renderer) => {
				$$renderer.push(`Communities`);
			});
		});
		$$renderer.push(`</div></div></section> <section class="rounded-xl border border-white/10 bg-white/5 p-4 backdrop-blur-md"><h2 class="mb-3 text-sm font-semibold text-white">${escape_html("Friend Requests")}</h2> `);
		if (friendRequests.length) {
			$$renderer.push(`<!--[1--><div class="flex flex-col gap-3"><!--[-->`);
			const each_array_2 = ensure_array_like(friendRequests);
			for (let $$index_2 = 0, $$length = each_array_2.length; $$index_2 < $$length; $$index_2++) {
				let request = each_array_2[$$index_2];
				Card($$renderer, {
					requestId: request.id,
					displayName: request.user.name ?? request.user.username ?? `User ${request.user.id}`,
					username: request.user.username,
					direction: request.direction
				});
			}
			$$renderer.push(`<!--]--></div>`);
		} else $$renderer.push(`<!--[-1--><p class="text-sm text-surface-400">No pending friend requests.</p>`);
		$$renderer.push(`<!--]--></section></div>`);
	});
}

export { _page as _ };
//# sourceMappingURL=_page5.js-CURCBl8b.js.map
