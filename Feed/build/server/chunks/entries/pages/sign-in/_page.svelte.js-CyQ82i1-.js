import { ah as head, ai as attr, ak as ensure_array_like, al as attr_class, aj as escape_html } from '../../../chunks/server.js-D9eB2LC1.js';
import { p as page } from '../../../chunks/state.js-CFP1OziQ.js';
import '../../../chunks/internal.js-1x81oFSc.js';
import '../../../chunks/shared.js-SoCnoB-k.js';
import '../../../chunks/exports.js-D1ZnZxsF.js';
import '../../../chunks/utils.js-DyerjzfJ.js';

//#region src/routes/sign-in/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let step = 0;
		let username = page.url.searchParams.get("username")?.trim() ?? "";
		let workspaceType = "";
		let termsAccepted = false;
		head("qccg9o", $$renderer, ($$renderer) => {
			$$renderer.title(($$renderer) => {
				$$renderer.push(`<title>Set up your account · Orbit</title>`);
			});
			$$renderer.push(`<meta name="description" content="Personalize your Orbit account in a few quick steps."/>`);
		});
		$$renderer.push(`<main class="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10 text-white sm:px-8"><div aria-hidden="true" class="pointer-events-none absolute -left-40 top-10 size-[28rem] rounded-full bg-cyan-400/[0.07] blur-[110px]"></div> <div aria-hidden="true" class="pointer-events-none absolute -right-40 bottom-0 size-[30rem] rounded-full bg-violet-500/[0.08] blur-[120px]"></div> <section aria-labelledby="setup-title" class="relative z-10 w-full max-w-2xl rounded-[2rem] border border-white/10 bg-slate-950/80 p-6 shadow-[0_0_50px_rgba(34,211,238,0.08),0_30px_100px_rgba(2,6,23,0.65)] backdrop-blur-2xl sm:p-10"><a href="/" class="mb-8 inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-cyan-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-300"><svg viewBox="0 0 24 24" fill="none" class="size-4" aria-hidden="true"><path d="m15 18-6-6 6-6M9 12h11" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"></path></svg> Back to feed</a> `);
		{
			$$renderer.push(`<!--[-1--><div class="mb-8 flex items-start justify-between gap-5"><div><p class="text-xs font-semibold uppercase tracking-[0.25em] text-cyan-300">`);
			$$renderer.push(`<!--[0-->Account setup`);
			$$renderer.push(`<!--]--></p> <h1 id="setup-title" class="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">`);
			$$renderer.push(`<!--[0-->Make it yours`);
			$$renderer.push(`<!--]--></h1> <p class="mt-3 max-w-md text-sm leading-6 text-slate-400">`);
			$$renderer.push(`<!--[0-->Add a few details so your workspace is ready when you arrive.`);
			$$renderer.push(`<!--]--></p></div> <div class="flex size-12 shrink-0 items-center justify-center rounded-2xl border border-cyan-300/20 bg-cyan-400/10 text-lg font-semibold text-cyan-200 shadow-[0_0_22px_rgba(34,211,238,0.1)]" aria-hidden="true">`);
			$$renderer.push(`<!--[0-->O`);
			$$renderer.push(`<!--]--></div></div> <div class="mb-8 flex items-center gap-3" role="group"${attr("aria-label", `Step 1 of 3`)}><!--[-->`);
			const each_array = ensure_array_like([
				0,
				1,
				2
			]);
			for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
				let index = each_array[$$index];
				$$renderer.push(`<div${attr_class(`h-1.5 flex-1 rounded-full transition-colors ${index <= step ? "bg-cyan-300 shadow-[0_0_12px_rgba(34,211,238,0.45)]" : "bg-white/10"}`)}></div>`);
			}
			$$renderer.push(`<!--]--> <span class="text-xs text-slate-500">${escape_html(1)} of 3</span></div> `);
			$$renderer.push(`<!--[0--><form class="space-y-5"><label class="block text-sm font-medium text-slate-200">Username <input type="text" name="username"${attr("value", username)} placeholder="Choose a username" required="" class="mt-2 h-12 w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 text-white outline-none transition placeholder:text-slate-600 focus:border-cyan-300/60 focus:ring-4 focus:ring-cyan-300/10"/></label> <label class="block text-sm font-medium text-slate-200">What brings you here? `);
			$$renderer.select({
				name: "workspaceType",
				value: workspaceType,
				required: true,
				class: "mt-2 h-12 w-full rounded-xl border border-white/10 bg-slate-900 px-4 text-white outline-none transition focus:border-cyan-300/60 focus:ring-4 focus:ring-cyan-300/10"
			}, ($$renderer) => {
				$$renderer.option({
					value: "",
					disabled: true
				}, ($$renderer) => {
					$$renderer.push(`Select a focus`);
				});
				$$renderer.option({ value: "personal" }, ($$renderer) => {
					$$renderer.push(`Personal projects`);
				});
				$$renderer.option({ value: "team" }, ($$renderer) => {
					$$renderer.push(`Team projects`);
				});
				$$renderer.option({ value: "business" }, ($$renderer) => {
					$$renderer.push(`Business operations`);
				});
				$$renderer.option({ value: "other" }, ($$renderer) => {
					$$renderer.push(`Other reasons`);
				});
			});
			$$renderer.push(`</label> <label class="flex items-start gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-300"><input type="checkbox"${attr("checked", termsAccepted, true)} class="mt-0.5 size-4 accent-cyan-400"/> <span>I agree to the terms of use.</span></label> `);
			$$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> <button type="submit" class="h-12 w-full rounded-xl bg-cyan-300 px-5 text-sm font-bold text-slate-950 shadow-[0_0_22px_rgba(34,211,238,0.14)] transition hover:bg-cyan-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-200">Continue</button></form> <p class="mt-6 text-center text-xs leading-5 text-slate-500">You can update these details anytime from your workspace settings.</p>`);
			$$renderer.push(`<!--]-->`);
		}
		$$renderer.push(`<!--]--></section></main>`);
	});
}

export { _page as default };
//# sourceMappingURL=_page.svelte.js-CyQ82i1-.js.map
