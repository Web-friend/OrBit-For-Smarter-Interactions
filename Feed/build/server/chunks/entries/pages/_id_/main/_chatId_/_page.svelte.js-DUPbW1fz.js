import { ah as head, ai as attr, aj as escape_html, al as ensure_array_like, ak as attr_class, P as derived } from '../../../../../chunks/server.js-BAwDMdxv.js';
import '../../../../../chunks/client.js-OzFB2GKm.js';
import { H as Header } from '../../../../../chunks/Header.js-BKQLQ97P.js';
import { F as FriendsTab } from '../../../../../chunks/FriendsTab.js-DxHV84Pi.js';
import { M as MAX_MESSAGE_LENGTH } from '../../../../../chunks/limits.js-BySSZsDE.js';
import '../../../../../chunks/internal.js-CouzaxHG.js';
import '../../../../../chunks/shared.js-A7--o266.js';
import '../../../../../chunks/exports.js-DfQipb04.js';
import '../../../../../chunks/utils.js-C0tMACF7.js';
import '../../../../../chunks/AddButton.js-CPxUOy9G.js';

//#region src/routes/[id]/main/components/ChatWindow.svelte
function ChatWindow($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		/** The account the conversation runs as. */
		/** The other person in the conversation. */
		/** The messages of the conversation, oldest first. */
		let { viewerId, partner, messages } = $$props;
		let body = "";
		const displayName = derived(() => partner.name ?? partner.username ?? `User ${partner.id}`);
		const initial = derived(() => displayName().slice(0, 1).toUpperCase());
		/**
		* Keeps the newest message in view.
		*
		* The effect reads the length of the list, so it runs again whenever a
		* message arrives, which is what the websocket layer will trigger later.
		*/
		function formatTime(iso) {
			return new Date(iso).toLocaleTimeString([], {
				hour: "2-digit",
				minute: "2-digit"
			});
		}
		function formatDay(iso) {
			return new Date(iso).toLocaleDateString([], {
				weekday: "long",
				month: "short",
				day: "numeric"
			});
		}
		/** True when the message starts a new day, so the day can be announced. */
		function startsNewDay(index) {
			if (index === 0) return true;
			const previous = new Date(messages[index - 1].sentAt);
			const current = new Date(messages[index].sentAt);
			return previous.toDateString() !== current.toDateString();
		}
		$$renderer.push(`<section aria-label="Conversation" class="flex h-[min(78vh,42rem)] flex-col overflow-hidden rounded-xl border border-white/10 bg-white/5 backdrop-blur-md"><header class="flex items-center gap-3 border-b border-white/10 p-4"><span role="img"${attr("aria-label", `${displayName()} avatar`)} class="grid size-10 shrink-0 place-items-center rounded-full border border-white/15 bg-white/10 font-semibold text-white">${escape_html(initial())}</span> <div class="flex min-w-0 flex-col"><p class="truncate font-semibold text-white">${escape_html(displayName())}</p> <p class="truncate text-xs text-surface-400">${escape_html(partner.username ? `@${partner.username}` : `User ${partner.id}`)}</p></div> <a${attr("href", `/${partner.id}/UserProfile`)} class="btn btn-sm preset-tonal ml-auto shrink-0">View profile</a></header> <div class="flex-1 overflow-y-auto p-4">`);
		if (messages.length) {
			$$renderer.push(`<!--[0--><ol class="flex flex-col gap-1"><!--[-->`);
			const each_array = ensure_array_like(messages);
			for (let index = 0, $$length = each_array.length; index < $$length; index++) {
				let message = each_array[index];
				if (startsNewDay(index)) $$renderer.push(`<!--[0--><li class="my-3 text-center text-[11px] uppercase tracking-[0.2em] text-surface-400">${escape_html(formatDay(message.sentAt))}</li>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--> <li${attr_class(`flex ${message.senderId === viewerId ? "justify-end" : "justify-start"}`)}><div${attr_class(`max-w-[85%] rounded-xl border px-3 py-2 ${message.senderId === viewerId ? "border-cyan-300/25 bg-cyan-400/10" : "border-white/10 bg-white/5"}`)}><p class="text-sm whitespace-pre-wrap text-surface-100">${escape_html(message.body)}</p> <p class="mt-1 text-right text-[10px] text-surface-400">${escape_html(formatTime(message.sentAt))}</p></div></li>`);
			}
			$$renderer.push(`<!--]--></ol>`);
		} else $$renderer.push(`<!--[-1--><div class="flex h-full flex-col items-center justify-center gap-2 text-center"><p class="text-sm text-surface-300">No messages yet.</p> <p class="text-xs text-surface-400">Say hello to ${escape_html(displayName())}.</p></div>`);
		$$renderer.push(`<!--]--></div> <form method="POST" action="?/sendMessage" class="flex flex-col gap-2 border-t border-white/10 p-3"><label class="sr-only" for="chat-message">Write a message</label> <textarea id="chat-message" name="body" rows="2"${attr("maxlength", MAX_MESSAGE_LENGTH)} placeholder="Write a message…" class="textarea w-full resize-y bg-slate-950/60 text-sm text-white placeholder:text-surface-400">`);
		const $$body = escape_html(body);
		if ($$body) $$renderer.push(`${$$body}`);
		$$renderer.push(`</textarea> `);
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <div class="flex items-center justify-end gap-3"><span class="text-xs text-surface-400">Enter sends · Shift + Enter adds a line</span> <button type="submit" class="btn btn-sm preset-filled-primary-500"${attr("disabled", body.trim().length === 0, true)}>${escape_html("Send")}</button></div></form></section>`);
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
			partner: data.partner,
			messages: data.messages
		});
		$$renderer.push(`<!----></main> `);
		FriendsTab($$renderer, { viewerId: data.viewerId });
		$$renderer.push(`<!---->`);
	});
}

export { _page as default };
//# sourceMappingURL=_page.svelte.js-DUPbW1fz.js.map
