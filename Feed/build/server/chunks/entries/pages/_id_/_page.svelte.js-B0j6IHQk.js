import { ag as escape_html, ai as ensure_array_like } from '../../../chunks/server.js-DjyTMdM4.js';
import { H as Header } from '../../../chunks/Header.js-DzmOICid.js';
import '../../../chunks/shared.js-aOE7U-Iu.js';
import '../../../chunks/AddButton.js-CW3UqTPJ.js';
import '../../../chunks/client.js-BApoaCRD.js';
import '../../../chunks/index-server.js-DUyQvDBH.js';
import '../../../chunks/exports.js-BihWDFSh.js';
import '../../../chunks/internal2.js-cfHIVtG-.js';
import '../../../chunks/utils.js-B1oUlmY1.js';

//#region src/routes/[id]/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { data } = $$props;
		const emptyCards = Array.from({ length: 6 });
		Header($$renderer, { data });
		$$renderer.push(`<!----> <main class="mx-auto w-full max-w-7xl space-y-12 px-4 pb-16 pt-12 sm:px-6 sm:pt-16 lg:px-8"><section aria-labelledby="recommended-posts-heading" class="space-y-5"><div class="flex items-end justify-between gap-4"><div class="space-y-2"><p class="text-[11px] font-medium uppercase tracking-[0.24em] text-cyan-300/70">${escape_html(data.isGuest ? "Guest session" : "Your daily orbit")}</p> <h1 id="recommended-posts-heading" class="text-2xl font-semibold tracking-tight text-slate-100 sm:text-3xl">Recommended posts</h1></div> <span class="mb-1 hidden text-xs tracking-wide text-slate-500 sm:block">FOR YOU</span></div> <div role="region" aria-label="Recommended posts carousel" class="flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain pb-4"><!--[-->`);
		const each_array = ensure_array_like(emptyCards);
		for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
			each_array[$$index];
			$$renderer.push(`<div aria-hidden="true" class="h-52 w-[78vw] max-w-[19rem] shrink-0 snap-start rounded-2xl border border-cyan-200/10 bg-gradient-to-br from-cyan-300/[0.035] via-slate-900/50 to-slate-950/80 shadow-[0_0_26px_rgba(34,211,238,0.045),0_16px_34px_rgba(2,6,23,0.3)] transition duration-300 hover:border-cyan-200/25 hover:shadow-[0_0_30px_rgba(34,211,238,0.09),0_16px_34px_rgba(2,6,23,0.4)] sm:h-56 sm:w-[calc((100%-2rem)/3)]"></div>`);
		}
		$$renderer.push(`<!--]--></div></section> <section aria-labelledby="recommended-communities-heading" class="space-y-5"><div class="flex items-end justify-between gap-4"><div class="space-y-2"><p class="text-[11px] font-medium uppercase tracking-[0.24em] text-violet-300/70">Find your people</p> <h2 id="recommended-communities-heading" class="text-2xl font-semibold tracking-tight text-slate-100 sm:text-3xl">Recommended communities</h2></div> <span class="mb-1 hidden text-xs tracking-wide text-slate-500 sm:block">DISCOVER</span></div> <div role="region" aria-label="Recommended communities carousel" class="flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain pb-4"><!--[-->`);
		const each_array_1 = ensure_array_like(emptyCards);
		for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
			each_array_1[$$index_1];
			$$renderer.push(`<div aria-hidden="true" class="h-52 w-[78vw] max-w-[19rem] shrink-0 snap-start rounded-2xl border border-violet-200/10 bg-gradient-to-br from-violet-300/[0.035] via-slate-900/50 to-slate-950/80 shadow-[0_0_26px_rgba(167,139,250,0.045),0_16px_34px_rgba(2,6,23,0.3)] transition duration-300 hover:border-violet-200/25 hover:shadow-[0_0_30px_rgba(167,139,250,0.09),0_16px_34px_rgba(2,6,23,0.4)] sm:h-56 sm:w-[calc((100%-2rem)/3)]"></div>`);
		}
		$$renderer.push(`<!--]--></div></section></main>`);
	});
}

export { _page as default };
//# sourceMappingURL=_page.svelte.js-B0j6IHQk.js.map
