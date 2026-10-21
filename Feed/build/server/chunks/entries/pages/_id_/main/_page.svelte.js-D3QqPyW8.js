import { ah as head, al as ensure_array_like, ai as attr, aj as escape_html } from '../../../../chunks/server.js-BAwDMdxv.js';
import { H as Header } from '../../../../chunks/Header.js-4zsdD05q.js';
import '../../../../chunks/AddButton.js-DwGzWiWO.js';
import '../../../../chunks/client.js-BBZWVX3h.js';
import '../../../../chunks/internal.js-C-lgNYig.js';
import '../../../../chunks/shared.js-A7--o266.js';
import '../../../../chunks/exports.js-DfQipb04.js';
import '../../../../chunks/utils.js-C0tMACF7.js';

//#region src/routes/[id]/main/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { data } = $$props;
		function displayName(friend) {
			return friend.name ?? friend.username ?? `User ${friend.id}`;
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
		if (data.friends.length) {
			$$renderer.push(`<!--[0--><ul class="flex flex-col gap-2"><!--[-->`);
			const each_array = ensure_array_like(data.friends);
			for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
				let friend = each_array[$$index];
				$$renderer.push(`<li><a${attr("href", `/${data.viewerId}/main/${friend.id}`)} class="flex min-w-0 items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-4 transition hover:bg-white/10"><span aria-hidden="true" class="grid size-10 shrink-0 place-items-center rounded-full border border-white/15 bg-white/10 font-semibold text-white">${escape_html(displayName(friend).slice(0, 1).toUpperCase())}</span> <span class="flex min-w-0 flex-col"><span class="truncate text-sm font-medium text-white">${escape_html(displayName(friend))}</span> `);
				if (friend.username) $$renderer.push(`<!--[0--><span class="truncate text-xs text-surface-400">@${escape_html(friend.username)}</span>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--></span> <span class="ml-auto text-xs text-surface-400">Open chat</span></a></li>`);
			}
			$$renderer.push(`<!--]--></ul>`);
		} else $$renderer.push(`<!--[-1--><p class="py-10 text-center text-sm text-surface-400">You don't have any friends yet, so there is nobody to talk to yet.</p>`);
		$$renderer.push(`<!--]--></section></main>`);
	});
}

export { _page as default };
//# sourceMappingURL=_page.svelte.js-D3QqPyW8.js.map
