import "../../../../../../chunks/server.js";
import { t as invalidateAll } from "../../../../../../chunks/client.js";
import "../../../../../../chunks/forms.js";
import { t as PostComposer } from "../../../../../../chunks/PostComposer.js";
import { t as AddButton } from "../../../../../../chunks/AddButton.js";
//#region src/routes/[id]/UserProfile/components_Profile/Add-Button/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { data, form } = $$props;
		let createPostOpen = false;
		async function handlePostPublished() {
			createPostOpen = false;
			await invalidateAll();
		}
		AddButton($$renderer, { onAddPost: () => createPostOpen = true });
		$$renderer.push(`<!----> `);
		if (createPostOpen && data.canCreatePost) {
			$$renderer.push(`<!--[0--><div class="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-950/70 p-4 backdrop-blur-sm"><div class="w-full max-w-2xl" role="dialog" aria-modal="true" aria-labelledby="create-post-title" tabindex="-1">`);
			PostComposer($$renderer, {
				action: "?/publish",
				form,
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
