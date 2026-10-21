import { ai as attr } from './server.js-BAwDMdxv.js';
import './client.js-OzFB2GKm.js';

//#region src/lib/components/AddButton.svelte
function AddButton($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let open = false;
		let { publishAction = "/add-post?/publish", onAddPost, onCreateCommunity, onAddCommunityPost } = $$props;
		$$renderer.push(`<div class="relative inline-block"><button type="button" aria-haspopup="menu"${attr("aria-expanded", open)} aria-controls="add-button-menu" class="inline-flex items-center justify-center gap-2 rounded-lg border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-white/10 focus:ring-4 focus:ring-brand-medium focus:outline-none"><svg class="h-4 w-4" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="none" viewBox="0 0 24 24"><path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 5v14m-7-7h14"></path></svg> Add</button> `);
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></div>`);
	});
}

export { AddButton as A };
//# sourceMappingURL=AddButton.js-CPxUOy9G.js.map
