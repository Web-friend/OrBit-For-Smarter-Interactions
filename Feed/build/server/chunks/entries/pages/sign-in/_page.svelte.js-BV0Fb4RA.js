import { ae as head, ag as escape_html, af as attr, ai as ensure_array_like, ah as attr_class } from '../../../chunks/server.js-DjyTMdM4.js';
import '../../../chunks/client.js-BApoaCRD.js';
import '../../../chunks/shared.js-aOE7U-Iu.js';
import '../../../chunks/index-server.js-DUyQvDBH.js';
import '../../../chunks/exports.js-BihWDFSh.js';
import '../../../chunks/internal2.js-cfHIVtG-.js';
import '../../../chunks/utils.js-B1oUlmY1.js';

//#region src/routes/sign-in/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { form } = $$props;
		let step = 0;
		let email = "";
		let username = "";
		let password = "";
		let workspaceType = "";
		let termsAccepted = false;
		head("qccg9o", $$renderer, ($$renderer) => {
			$$renderer.title(($$renderer) => {
				$$renderer.push(`<title>Set up your account · Orbit</title>`);
			});
			$$renderer.push(`<meta name="description" content="Personalize your Orbit account in a few quick steps."/>`);
		});
		$$renderer.push(`<main class="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10 text-white sm:px-8"><div aria-hidden="true" class="pointer-events-none absolute -left-40 top-10 size-[28rem] rounded-full bg-cyan-400/[0.07] blur-[110px]"></div> <div aria-hidden="true" class="pointer-events-none absolute -right-40 bottom-0 size-[30rem] rounded-full bg-violet-500/[0.08] blur-[120px]"></div> <section aria-labelledby="setup-title" class="relative z-10 w-full max-w-2xl rounded-[2rem] border border-white/10 bg-slate-950/80 p-6 shadow-[0_0_50px_rgba(34,211,238,0.08),0_30px_100px_rgba(2,6,23,0.65)] backdrop-blur-2xl sm:p-10"><a href="/" class="mb-8 inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-cyan-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-300"><svg viewBox="0 0 24 24" fill="none" class="size-4" aria-hidden="true"><path d="m15 18-6-6 6-6M9 12h11" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"></path></svg> Back to feed</a> `);
		if (form?.success) $$renderer.push(`<!--[0--><div class="py-10 text-center"><div class="mx-auto flex size-14 items-center justify-center rounded-2xl border border-emerald-300/25 bg-emerald-400/10 text-emerald-200 shadow-[0_0_24px_rgba(52,211,153,0.15)]" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" class="size-7"><path d="m5 12.5 4.5 4L19 7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"></path></svg></div> <p class="mt-6 text-xs font-semibold uppercase tracking-[0.25em] text-emerald-300">Setup complete</p> <h1 id="setup-title" class="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">You’re all set, ${escape_html(form.username ?? username)}!</h1> <p class="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-400">Your account details and preferences have been saved.</p> <a href="/" class="mt-8 inline-flex h-12 items-center justify-center rounded-xl bg-cyan-300 px-6 text-sm font-bold text-slate-950 shadow-[0_0_24px_rgba(34,211,238,0.18)] transition hover:bg-cyan-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-200">Return to Orbit</a></div>`);
		else {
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
			if (form?.message) $$renderer.push(`<!--[0--><p class="mb-5 rounded-xl border border-rose-300/20 bg-rose-400/10 p-4 text-sm text-rose-200" role="alert">${escape_html(form.message)}</p>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			$$renderer.push(`<!--[0--><form class="space-y-5"><label class="block text-sm font-medium text-slate-200">Username <input type="text" name="username"${attr("value", username)} placeholder="Choose a username" maxlength="64" required="" class="mt-2 h-12 w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 text-white outline-none transition placeholder:text-slate-600 focus:border-cyan-300/60 focus:ring-4 focus:ring-cyan-300/10"/></label> <label class="block text-sm font-medium text-slate-200">Email <input type="email" name="email"${attr("value", email)} placeholder="you@example.com" autocomplete="email" maxlength="254" required="" class="mt-2 h-12 w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 text-white outline-none transition placeholder:text-slate-600 focus:border-cyan-300/60 focus:ring-4 focus:ring-cyan-300/10"/></label> <label class="block text-sm font-medium text-slate-200">Password <input type="password" name="password"${attr("value", password)} placeholder="Choose a password" minlength="12" required="" class="mt-2 h-12 w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 text-white outline-none transition placeholder:text-slate-600 focus:border-cyan-300/60 focus:ring-4 focus:ring-cyan-300/10"/></label> <label class="block text-sm font-medium text-slate-200">What brings you here? `);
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
//# sourceMappingURL=_page.svelte.js-BV0Fb4RA.js.map
