import { ai as attr, aj as escape_html } from './server.js-DX6i2g-V.js';
import './client.js-B0P5g0xy.js';

//#region src/lib/components/FriendsTab.svelte
function FriendsTab($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		/**
		* The account the panel belongs to.
		*
		* With it, every friend links straight to the conversation with them.
		* Without it, the panel falls back to their profile.
		*/
		let { viewerId = null } = $$props;
		$$renderer.push(`<div class="fixed bottom-4 left-4 z-40"><button type="button" class="btn preset-filled-primary-500 shadow-lg"${attr("aria-expanded", false)} aria-controls="friends-panel">${escape_html("Friends")}</button> `);
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></div>`);
	});
}

export { FriendsTab as F };
//# sourceMappingURL=FriendsTab.js-BRdAbhPz.js.map
