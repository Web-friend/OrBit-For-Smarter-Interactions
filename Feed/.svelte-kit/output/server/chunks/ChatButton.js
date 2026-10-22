import { b as clsx, n as derived, t as attr_class, x as escape_html, y as attr } from "./server.js";
//#region src/lib/components/ChatButton.svelte
function ChatButton($$renderer, $$props) {
	/**
	* The button that opens a conversation.
	*
	* It is a link rather than a script, so the conversation is opened by
	* the server when the page loads: the conversation row is created if it
	* is not there yet, and its token goes into the session. Nothing about
	* the conversation is decided in the browser.
	*/
	/** The account the conversation would be with. */
	/** The account opening the conversation. */
	/** The text on the button. */
	/** The size of the button. */
	let { userId, viewerId, label = "Chat", size = "sm" } = $$props;
	const href = derived(() => `/${viewerId}/main/${userId}`);
	const classes = derived(() => `btn ${size === "sm" ? "btn-sm" : ""} preset-tonal whitespace-nowrap`);
	$$renderer.push(`<a${attr("href", href())}${attr_class(clsx(classes()))}><svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path stroke-linecap="round" d="M20 11.5a7.5 7.5 0 0 1-10.9 6.7L4 20l1.8-4.6A7.5 7.5 0 1 1 20 11.5Z"></path></svg> <span>${escape_html(label)}</span></a>`);
}
//#endregion
export { ChatButton as t };
