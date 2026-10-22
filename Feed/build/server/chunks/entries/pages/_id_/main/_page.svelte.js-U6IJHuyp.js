import { ah as head, al as ensure_array_like, ai as attr, aj as escape_html } from '../../../../chunks/server.js-DX6i2g-V.js';
import { H as Header } from '../../../../chunks/Header.js-CUd_LB-H.js';
import '../../../../chunks/AddButton.js-DKS0ZUg2.js';
import '../../../../chunks/client.js-B0P5g0xy.js';
import '../../../../chunks/internal.js-C1XJL850.js';
import '../../../../chunks/shared.js-DYB8ZcVp.js';
import '../../../../chunks/exports.js-BV1ypIjJ.js';
import '../../../../chunks/utils.js-Fhngk_D1.js';

//#region src/routes/[id]/main/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { data } = $$props;
		function displayName(friend) {
			return friend.name ?? friend.username ?? `User ${friend.id}`;
		}
		function formatTime(iso) {
			if (!iso) return "";
			return new Date(iso).toLocaleString([], {
				month: "short",
				day: "numeric",
				hour: "2-digit",
				minute: "2-digit"
			});
		}
		head("16mde1i", $$renderer, ($$renderer) => {
			$$renderer.title(($$renderer) => {
				$$renderer.push(`<title>Conversations · Orbit</title>`);
			});
		});
		Header($$renderer, { data: {
			isGuest: false,
			userId: String(data.viewerId)
		} });
		$$renderer.push(`<!----> <main class="mx-auto w-full max-w-4xl px-4 pb-16 pt-12 sm:px-6"><section aria-labelledby="conversations-heading" class="flex flex-col gap-5"><div class="flex flex-col gap-2"><p class="text-[11px] font-medium uppercase tracking-[0.24em] text-cyan-300/70">Your orbit</p> <h1 id="conversations-heading" class="text-2xl font-semibold tracking-tight text-slate-100 sm:text-3xl">Conversations</h1></div> `);
		if (data.chats.length) {
			$$renderer.push(`<!--[0--><ul class="flex flex-col gap-2"><!--[-->`);
			const each_array = ensure_array_like(data.chats);
			for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
				let chat = each_array[$$index];
				$$renderer.push(`<li><a${attr("href", `/${data.viewerId}/main/${chat.partner.id}`)} class="flex min-w-0 items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-4 transition hover:bg-white/10"><span aria-hidden="true" class="grid size-10 shrink-0 place-items-center rounded-full border border-white/15 bg-white/10 font-semibold text-white">${escape_html(displayName(chat.partner).slice(0, 1).toUpperCase())}</span> <span class="flex min-w-0 flex-col"><span class="truncate text-sm font-medium text-white">${escape_html(displayName(chat.partner))}</span> <span class="truncate text-xs text-surface-400">`);
				if (chat.status === "pending") $$renderer.push(`<!--[0-->${escape_html(chat.requested ? "Waiting for an answer" : "Wants to talk to you")}`);
				else if (chat.lastMessage) $$renderer.push(`<!--[1-->${escape_html(chat.lastMessage.body)}`);
				else $$renderer.push(`<!--[-1-->No messages yet`);
				$$renderer.push(`<!--]--></span></span> <span class="ml-auto shrink-0 text-xs text-surface-400">${escape_html(formatTime(chat.lastMessage?.sentAt ?? null))}</span></a></li>`);
			}
			$$renderer.push(`<!--]--></ul>`);
		} else $$renderer.push(`<!--[-1--><p class="py-10 text-center text-sm text-surface-400">No conversations yet. Open somebody's profile and start one.</p>`);
		$$renderer.push(`<!--]--></section></main>`);
	});
}

export { _page as default };
//# sourceMappingURL=_page.svelte.js-U6IJHuyp.js.map
