import { ae as head } from '../../../../../chunks/server.js-DjyTMdM4.js';
import { P as PostComposer } from '../../../../../chunks/PostComposer.js-D5jFWGGy.js';
import '../../../../../chunks/shared.js-aOE7U-Iu.js';
import '../../../../../chunks/client.js-BApoaCRD.js';
import '../../../../../chunks/index-server.js-DUyQvDBH.js';
import '../../../../../chunks/exports.js-BihWDFSh.js';
import '../../../../../chunks/internal2.js-cfHIVtG-.js';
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
//# sourceMappingURL=_page.svelte.js-fy-48dGn.js.map
