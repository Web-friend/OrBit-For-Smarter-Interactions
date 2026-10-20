import { y as attr } from "./server.js";
import { t as invalidateAll } from "./client.js";
import "./forms.js";
import { t as PostComposer } from "./PostComposer.js";
//#region src/lib/components/AddButton.svelte
function AddButton($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let open = false;
		let createPostOpen = false;
		let { publishAction = "/add-post?/publish", onAddPost, onCreateCommunity, onAddCommunityPost } = $$props;
		async function handlePostPublished() {
			createPostOpen = false;
			await invalidateAll();
		}
		$$renderer.push(`<div class="relative inline-block"><button type="button" aria-haspopup="menu"${attr("aria-expanded", open)} aria-controls="add-button-menu" class="inline-flex items-center justify-center gap-2 rounded-lg border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-white/10 focus:ring-4 focus:ring-brand-medium focus:outline-none"><svg class="h-4 w-4" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="none" viewBox="0 0 24 24"><path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 5v14m-7-7h14"></path></svg> Add</button> `);
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (createPostOpen) {
			$$renderer.push(`<!--[0--><div class="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-950/70 p-4 backdrop-blur-sm"><div class="w-full max-w-2xl" role="dialog" aria-modal="true" aria-labelledby="create-post-title" tabindex="-1">`);
			PostComposer($$renderer, {
				action: publishAction,
				onPublished: handlePostPublished,
				onCancel: () => createPostOpen = false
			});
			$$renderer.push(`<!----></div></div>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></div>`);
	});
}
//#endregion
export { AddButton as t };
