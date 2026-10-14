import { c as slot, t as attr_class, x as attr } from "../../../../chunks/server.js";
import { t as invalidateAll } from "../../../../chunks/client.js";
import "../../../../chunks/forms.js";
import { t as PostComposer } from "../../../../chunks/PostComposer.js";
import "../../../../chunks/_page2.js";
//#region src/routes/[id]/UserProfile/components_Profile/Settings.svelte
function Settings($$renderer) {
	$$renderer.push(`<section class="flex flex-col gap-4 rounded-xl border border-white/10 bg-black/10 p-6"><h2 class="h3">Verify your mail to join communities</h2> <form method="POST" action="/VerifyMail"><button type="submit" class="rounded-lg bg-white px-4 py-2 text-sm font-medium text-black transition-colors hover:bg-zinc-200">Send verification key</button></form></section> <section class="flex flex-col gap-4 rounded-xl border border-white/10 bg-black/10 p-6"><h2 class="h3">2 Steps verification</h2> <form method="POST" action="/VerifyMail" class="flex max-w-md flex-col gap-3 sm:flex-row"><input type="tel" placeholder="Enter your phone"${attr("value", "")} class="input min-w-0 flex-1"/> <button type="submit" class="whitespace-nowrap rounded-lg bg-white px-4 py-2 text-sm font-medium text-black transition-colors hover:bg-zinc-200">Send verification key</button></form></section> <section class="flex flex-col gap-6 rounded-xl border border-white/10 bg-black/10 p-6"><h1 class="h2 border-b border-white/10 pb-3">Profile Settings</h1> <div class="flex flex-col gap-2"><h3 class="h5 text-surface-300">Change Profile picture</h3> <form method="POST" action="/ChangePfp" enctype="multipart/form-data"><input type="file" accept="image/*" class="input w-full max-w-sm text-xs file:mr-4 file:rounded-lg file:border-0 file:bg-surface-700 file:px-4 file:py-2 file:font-semibold file:text-white hover:file:bg-surface-600"/></form></div> <div class="mt-2 flex max-w-sm flex-col gap-3 rounded-lg border border-white/5 bg-white/[0.03] p-5"><h3 class="h5 text-surface-300">Change username</h3> <form method="POST" action="/ChangeUsername" class="flex flex-col gap-3"><input type="text" placeholder="New Username"${attr("value", "")} class="input"/> <button type="button" class="self-start rounded-lg bg-zinc-800 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-zinc-700">Send verification key</button> <input type="number" placeholder="Enter verification key"${attr("value", "")} class="input"/> <button type="submit" class="mt-1 w-full rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-500">Confirm changes</button></form></div> <div class="mt-2 flex max-w-sm flex-col gap-3 rounded-lg border border-white/5 bg-white/[0.03] p-5"><h3 class="h5 text-surface-300">Change Password</h3> <form method="POST" action="/ChangePassword" class="flex flex-col gap-3"><input type="password" placeholder="New Password"${attr("value", "")} class="input"/> <button type="button" class="self-start rounded-lg bg-zinc-800 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-zinc-700">Send verification key</button> <input type="number" placeholder="Enter verification key"${attr("value", "")} class="input"/> <button type="submit" class="mt-1 w-full rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-500">Confirm changes</button></form></div></section>`);
}
//#endregion
//#region src/routes/[id]/UserProfile/components_Profile/SideCard.svelte
function SideCard($$renderer, $$props) {
	$$renderer.push(`<main class="flex min-w-0 flex-1 flex-col gap-5 rounded-xl border border-white/10 bg-white/5 p-8 text-white backdrop-blur-xl"><!--[-->`);
	slot($$renderer, $$props, "default", {}, null);
	$$renderer.push(`<!--]--></main>`);
}
//#endregion
//#region src/routes/[id]/UserProfile/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { data } = $$props;
		let createPostOpen = false;
		async function handlePostPublished() {
			createPostOpen = false;
			await invalidateAll();
		}
		const navButtonClass = "btn btn-lg w-full justify-start gap-3 !border px-5 py-4 backdrop-blur-md transition duration-200 ease-out hover:-translate-y-0.5 hover:!bg-white/5 hover:shadow-lg active:translate-y-0";
		$$renderer.push(`<div class="flex min-h-screen w-full flex-row items-stretch gap-6 p-6"><aside class="flex w-1/4 flex-col gap-6 rounded-xl border border-white/10 bg-white/5 p-6 text-white backdrop-blur-xl"><nav aria-label="Profile navigation" class="flex w-full flex-col gap-3 text-sm font-medium"><button type="button"${attr("aria-current", void 0)}${attr_class(`${navButtonClass} !border-white/15 !bg-transparent`)}><span aria-hidden="true" class="grid size-5 shrink-0 place-items-center"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="8" r="3.5"></circle><path stroke-linecap="round" d="M5 20c.8-3.3 3.1-5 7-5s6.2 1.7 7 5"></path></svg></span> <span>Profile</span></button> <button type="button"${attr_class(`${navButtonClass} !border-white/15 !bg-transparent`)}><span aria-hidden="true" class="grid size-5 shrink-0 place-items-center"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M8 6h12M8 12h12M8 18h12M3.5 6h.01M3.5 12h.01M3.5 18h.01"></path></svg></span> <span>Ongoing Requests</span></button> <button type="button"${attr_class(`${navButtonClass} !border-white/15 !bg-transparent`)}><span aria-hidden="true" class="grid size-5 shrink-0 place-items-center"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="9" cy="8" r="3"></circle><path stroke-linecap="round" d="M3 19c.6-2.8 2.6-4.3 6-4.3 2.1 0 3.7.6 4.8 1.8M16 11a3 3 0 1 0 0-6M17 15c2.4.5 3.8 1.8 4.2 4"></path></svg></span> <span>Friends</span></button> <button type="button"${attr_class(`${navButtonClass} !border-white/15 !bg-transparent`)}><span aria-hidden="true" class="grid size-5 shrink-0 place-items-center"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M3 10.5 12 4l9 6.5v8a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5zM9 20v-6h6v6"></path></svg></span> <span>Communities</span></button> <button type="button"${attr("aria-current", "page")}${attr_class(`${navButtonClass} !border-primary-400/50 ring-1 ring-primary-400/20 !bg-transparent`)}><span aria-hidden="true" class="grid size-5 shrink-0 place-items-center"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="3"></circle><path stroke-linecap="round" stroke-linejoin="round" d="m19.4 15 .1.1 1.2.9-1.2 2.1-1.4-.5a8 8 0 0 1-1.6.9l-.3 1.5h-2.4l-.3-1.5a8 8 0 0 1-1.6-.9l-1.4.5-1.2-2.1 1.2-.9a7 7 0 0 1 0-1.8l-1.2-.9 1.2-2.1 1.4.5a8 8 0 0 1 1.6-.9l.3-1.5h2.4l.3 1.5a8 8 0 0 1 1.6.9l1.4-.5 1.2 2.1-1.2.9a7 7 0 0 1-.1 1.7Z" transform="translate(-1 -1) scale(1.08)"></path></svg></span> <span>Settings</span></button> <button type="button" class="btn btn-lg mt-4 w-full justify-start gap-3 !border !border-red-400/20 !bg-transparent px-5 py-4 text-red-300 backdrop-blur-md transition duration-200 ease-out hover:-translate-y-0.5 hover:!bg-red-400/5 hover:shadow-lg active:translate-y-0"><span aria-hidden="true" class="grid size-5 shrink-0 place-items-center"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M10 17l5-5-5-5m5 5H3m9-9h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6"></path></svg></span> <span>Log out</span></button></nav></aside> `);
		SideCard($$renderer, {
			children: ($$renderer) => {
				if (data.canCreatePost) $$renderer.push(`<!--[0--><div class="flex justify-end"><button type="button" class="btn bg-blue-500 text-white hover:bg-blue-600">Create post</button></div>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--> `);
				$$renderer.push("<!--[-1-->");
				Settings($$renderer, {});
				$$renderer.push(`<!--]-->`);
			},
			$$slots: { default: true }
		});
		$$renderer.push(`<!----></div> `);
		if (createPostOpen) {
			$$renderer.push(`<!--[0--><div class="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-950/70 p-4 backdrop-blur-sm"><div class="w-full max-w-2xl" role="dialog" aria-modal="true" aria-labelledby="create-post-title" tabindex="-1">`);
			PostComposer($$renderer, {
				action: "?/publish",
				onPublished: handlePostPublished,
				onCancel: () => createPostOpen = false
			});
			$$renderer.push(`<!----></div></div>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]-->`);
	});
}
//#endregion
export { _page as default };
