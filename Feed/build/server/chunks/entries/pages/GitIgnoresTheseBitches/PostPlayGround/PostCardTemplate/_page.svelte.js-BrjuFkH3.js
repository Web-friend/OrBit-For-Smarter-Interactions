import { ae as head } from '../../../../../chunks/server.js-N7t7B-A_.js';
import { P as PostComposer } from '../../../../../chunks/PostComposer.js-BVx50a5w.js';
import '../../../../../chunks/shared.js-aOE7U-Iu.js';
import '../../../../../chunks/client.js-DefGXGcw.js';
import '../../../../../chunks/index-server.js-DzyITzc_.js';
import '../../../../../chunks/exports.js-DyEsc5NK.js';
import '../../../../../chunks/internal2.js-Bqx0-pvz.js';
import '../../../../../chunks/utils.js-B1oUlmY1.js';

//#region src/routes/GitIgnoresTheseBitches/PostPlayGround/PostCardTemplate/+page.svelte
function _page($$renderer, $$props) {
	let { form } = $$props;
	head("1kfob0", $$renderer, ($$renderer) => {
		$$renderer.title(($$renderer) => {
			$$renderer.push(`<title>Create a post</title>`);
		});
		$$renderer.push(`<meta name="description" content="Compose a community post."/>`);
	});
	$$renderer.push(`<main class="mx-auto w-full max-w-2xl p-4 sm:p-8">`);
	PostComposer($$renderer, { form });
	$$renderer.push(`<!----></main>`);
}

export { _page as default };
//# sourceMappingURL=_page.svelte.js-BrjuFkH3.js.map
