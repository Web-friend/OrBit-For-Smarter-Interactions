import { ah as head } from '../../../../../chunks/server.js-BAwDMdxv.js';
import { P as PostComposer } from '../../../../../chunks/PostComposer.js-BcsFuaJo.js';
import '../../../../../chunks/client.js-BLHByhHU.js';
import '../../../../../chunks/internal.js-BGGKHB2-.js';
import '../../../../../chunks/shared.js-A7--o266.js';
import '../../../../../chunks/exports.js-DfQipb04.js';
import '../../../../../chunks/utils.js-YM-IlXTq.js';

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
//# sourceMappingURL=_page.svelte.js-CUai4G2N.js.map
