import '../../../../../chunks/internal.js-C1XJL850.js';
import { ah as head, ai as attr, aj as escape_html, ak as attr_class, al as ensure_array_like, P as derived } from '../../../../../chunks/server.js-DX6i2g-V.js';
import '../../../../../chunks/client.js-B0P5g0xy.js';
import { H as Header } from '../../../../../chunks/Header.js-CUd_LB-H.js';
import { F as FriendsTab } from '../../../../../chunks/FriendsTab.js-BRdAbhPz.js';
import { M as MAX_MESSAGE_LENGTH } from '../../../../../chunks/limits.js-BySSZsDE.js';
import '../../../../../chunks/shared.js-DYB8ZcVp.js';
import '../../../../../chunks/exports.js-BV1ypIjJ.js';
import '../../../../../chunks/utils.js-Fhngk_D1.js';
import '../../../../../chunks/AddButton.js-DKS0ZUg2.js';

//#region src/routes/[id]/main/components/ChatWindow.svelte
function ChatWindow($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { viewerId, partner, status, initialMessages, requested, canSend } = $$props;
		let messages = [...initialMessages];
		let body = "";
		const displayName = derived(() => partner.name ?? partner.username ?? `User ${partner.id}`);
		const initial = derived(() => displayName().slice(0, 1).toUpperCase());
		const oldestId = derived(() => messages.length ? messages[0].id : 0);
		/** The messages that are on the page, within the window. */
		const visible = derived(() => messages.slice(-300));
		$$renderer.push(`<section aria-label="Conversation" class="flex h-[min(78vh,42rem)] flex-col overflow-hidden rounded-xl border border-white/10 bg-white/5 backdrop-blur-md"><header class="flex items-center gap-3 border-b border-white/10 p-4"><span role="img"${attr("aria-label", `${displayName()} avatar`)} class="grid size-10 shrink-0 place-items-center rounded-full border border-white/15 bg-white/10 font-semibold text-white">${escape_html(initial())}</span> <div class="flex min-w-0 flex-col"><p class="truncate font-semibold text-white">${escape_html(displayName())}</p> <p class="truncate text-xs text-surface-400">${escape_html(partner.username ? `@${partner.username}` : `User ${partner.id}`)}</p></div> <span${attr_class("ml-auto flex shrink-0 items-center gap-2 text-[11px] uppercase tracking-widest", void 0, {
			"text-emerald-300": false,
			"text-amber-300": false,
			"text-surface-400": true
		})}><span${attr_class("size-1.5 rounded-full", void 0, {
			"bg-emerald-300": false,
			"bg-amber-300": false,
			"bg-surface-400": true
		})}></span> ${escape_html("Connecting")}</span> <a${attr("href", `/${partner.id}/UserProfile`)} class="btn btn-sm preset-tonal shrink-0">View profile</a></header> `);
		if (status === "pending") {
			$$renderer.push(`<!--[0--><div class="flex flex-wrap items-center gap-3 border-b border-amber-300/20 bg-amber-400/10 px-4 py-3 text-sm text-amber-100">`);
			if (requested) $$renderer.push(`<!--[0--><p class="min-w-0 flex-1">${escape_html(displayName())} has not answered yet. Your messages are held until they do.</p>`);
			else $$renderer.push(`<!--[-1--><p class="min-w-0 flex-1">${escape_html(displayName())} would like to talk to you.</p> <form method="POST" action="?/acceptChat"><button type="submit" class="btn btn-sm preset-filled-primary-500">Accept</button></form> <form method="POST" action="?/declineChat"><button type="submit" class="btn btn-sm preset-tonal">Decline</button></form>`);
			$$renderer.push(`<!--]--></div>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <div class="flex-1 overflow-y-auto p-4">`);
		if (visible().length) {
			$$renderer.push(`<!--[0--><ol class="flex flex-col gap-1"><!--[-->`);
			const each_array = ensure_array_like(visible());
			for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
				let message = each_array[$$index];
				$$renderer.push(`<li${attr_class(`flex ${message.senderId === viewerId ? "justify-end" : "justify-start"}`)}><div${attr_class(`max-w-[85%] rounded-xl border px-3 py-2 ${message.senderId === viewerId ? "border-cyan-300/25 bg-cyan-400/10" : "border-white/10 bg-white/5"}`)}><p class="text-sm whitespace-pre-wrap text-surface-100">${escape_html(message.body)}</p> <p class="mt-1 text-right text-[10px] text-surface-400">${escape_html(new Date(message.sentAt).toLocaleTimeString([], {
					hour: "2-digit",
					minute: "2-digit"
				}))}</p></div></li>`);
			}
			$$renderer.push(`<!--]--></ol>`);
		} else $$renderer.push(`<!--[-1--><div class="flex h-full flex-col items-center justify-center gap-2 text-center"><p class="text-sm text-surface-300">No messages yet.</p> <p class="text-xs text-surface-400">Say hello to ${escape_html(displayName())}.</p></div>`);
		$$renderer.push(`<!--]--></div> <form method="POST" action="?/loadOlder" class="hidden"><input type="hidden" name="before"${attr("value", oldestId())}/></form> <form method="POST" action="?/sendMessage" class="flex flex-col gap-2 border-t border-white/10 p-3"><label class="sr-only" for="chat-message">Write a message</label> <textarea id="chat-message" name="body" rows="2"${attr("maxlength", MAX_MESSAGE_LENGTH)}${attr("disabled", !canSend, true)}${attr("placeholder", canSend ? "Write a message…" : "You cannot write in this conversation yet")} class="textarea w-full resize-y bg-slate-950/60 text-sm text-white placeholder:text-surface-400 disabled:opacity-60">`);
		const $$body = escape_html(body);
		if ($$body) $$renderer.push(`${$$body}`);
		$$renderer.push(`</textarea> `);
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <div class="flex items-center justify-end gap-3"><span class="text-xs text-surface-400">Enter sends · Shift + Enter adds a line</span> <button type="submit" class="btn btn-sm preset-filled-primary-500"${attr("disabled", body.trim().length === 0 || !canSend, true)}>${escape_html("Send")}</button></div></form></section>`);
	});
}
//#endregion
//#region src/routes/[id]/main/[chatId]/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { data } = $$props;
		head("krgrmk", $$renderer, ($$renderer) => {
			$$renderer.title(($$renderer) => {
				$$renderer.push(`<title>Chat · Orbit</title>`);
			});
		});
		Header($$renderer, { data: {
			isGuest: false,
			userId: String(data.viewerId)
		} });
		$$renderer.push(`<!----> <main class="mx-auto w-full max-w-4xl px-4 pb-28 pt-8 sm:px-6">`);
		ChatWindow($$renderer, {
			viewerId: data.viewerId,
			chatId: data.chatId,
			partner: data.partner,
			status: data.status,
			token: data.token,
			initialMessages: data.messages,
			requested: data.requested,
			canSend: data.canSend
		});
		$$renderer.push(`<!----></main> `);
		FriendsTab($$renderer, { viewerId: data.viewerId });
		$$renderer.push(`<!---->`);
	});
}

export { _page as default };
//# sourceMappingURL=_page.svelte.js-TGicHbtj.js.map
