import { ah as head } from '../../../../../chunks/server.js-DX6i2g-V.js';
import { P as PostComposer } from '../../../../../chunks/PostComposer.js-DZjY8tsA.js';
import '../../../../../chunks/client.js-B0P5g0xy.js';
import '../../../../../chunks/internal.js-C1XJL850.js';
import '../../../../../chunks/shared.js-DYB8ZcVp.js';
import '../../../../../chunks/exports.js-BV1ypIjJ.js';
import '../../../../../chunks/utils.js-Fhngk_D1.js';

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
//# sourceMappingURL=_page.svelte.js-C2ZiaHxd.js.map
