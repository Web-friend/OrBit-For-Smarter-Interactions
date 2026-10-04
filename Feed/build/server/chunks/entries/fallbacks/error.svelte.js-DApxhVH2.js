import { aj as escape_html } from '../../chunks/server.js-D9eB2LC1.js';
import { p as page } from '../../chunks/state.js-CFP1OziQ.js';
import '../../chunks/internal.js-1x81oFSc.js';
import '../../chunks/shared.js-SoCnoB-k.js';
import '../../chunks/exports.js-D1ZnZxsF.js';
import '../../chunks/utils.js-DyerjzfJ.js';

//#region node_modules/@sveltejs/kit/src/runtime/components/svelte-5/error.svelte
function Error($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		$$renderer.push(`<h1>${escape_html(page.status)}</h1> <p>${escape_html(page.error?.message)}</p>`);
	});
}

export { Error as default };
//# sourceMappingURL=error.svelte.js-DApxhVH2.js.map
