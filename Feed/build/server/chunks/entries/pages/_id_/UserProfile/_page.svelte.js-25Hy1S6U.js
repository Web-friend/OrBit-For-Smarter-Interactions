import '../../../../chunks/internal.js-C1XJL850.js';
import { a0 as run, ai as attr, ak as attr_class, am as clsx$1, P as derived, ao as slot, aj as escape_html, al as ensure_array_like } from '../../../../chunks/server.js-DX6i2g-V.js';
import '../../../../chunks/client.js-B0P5g0xy.js';
import { A as AddButton } from '../../../../chunks/AddButton.js-DKS0ZUg2.js';
import { _ as _page$1 } from '../../../../chunks/_page2.js-CrCICrLg.js';
import { _ as _page$2 } from '../../../../chunks/_page3.js-CXEDJhUY.js';
import { _ as _page$3 } from '../../../../chunks/_page4.js-C_wFGqte.js';
import { _ as _page$4 } from '../../../../chunks/_page5.js-D7kPEsMI.js';
import '../../../../chunks/shared.js-DYB8ZcVp.js';
import '../../../../chunks/exports.js-BV1ypIjJ.js';
import '../../../../chunks/utils.js-Fhngk_D1.js';
import '../../../../chunks/PostCard.js-DpFX6n4_.js';
import '../../../../chunks/ChatButton.js-BBMnckd-.js';

//#region src/routes/[id]/UserProfile/components_Profile/Settings.svelte
function Settings($$renderer) {
	$$renderer.push(`<section class="flex flex-col gap-4 rounded-xl border border-white/10 bg-black/10 p-6"><h2 class="h3">Verify your mail to join communities</h2> <form method="POST" action="/VerifyMail"><button type="submit" class="rounded-lg bg-white px-4 py-2 text-sm font-medium text-black transition-colors hover:bg-zinc-200">Send verification key</button></form></section> <section class="flex flex-col gap-4 rounded-xl border border-white/10 bg-black/10 p-6"><h2 class="h3">2 Steps verification</h2> <form method="POST" action="/VerifyMail" class="flex max-w-md flex-col gap-3 sm:flex-row"><input type="tel" placeholder="Enter your phone"${attr("value", "")} class="input min-w-0 flex-1"/> <button type="submit" class="whitespace-nowrap rounded-lg bg-white px-4 py-2 text-sm font-medium text-black transition-colors hover:bg-zinc-200">Send verification key</button></form></section> <section class="flex flex-col gap-6 rounded-xl border border-white/10 bg-black/10 p-6"><h1 class="h2 border-b border-white/10 pb-3">Profile Settings</h1> <div class="flex flex-col gap-2"><h3 class="h5 text-surface-300">Change Profile picture</h3> <form method="POST" action="/ChangePfp" enctype="multipart/form-data"><input type="file" accept="image/*" class="input w-full max-w-sm text-xs file:mr-4 file:rounded-lg file:border-0 file:bg-surface-700 file:px-4 file:py-2 file:font-semibold file:text-white hover:file:bg-surface-600"/></form></div> <div class="mt-2 flex max-w-sm flex-col gap-3 rounded-lg border border-white/5 bg-white/[0.03] p-5"><h3 class="h5 text-surface-300">Change username</h3> <form method="POST" action="/ChangeUsername" class="flex flex-col gap-3"><input type="text" placeholder="New Username"${attr("value", "")} class="input"/> <button type="button" class="self-start rounded-lg bg-zinc-800 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-zinc-700">Send verification key</button> <input type="number" placeholder="Enter verification key"${attr("value", "")} class="input"/> <button type="submit" class="mt-1 w-full rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-500">Confirm changes</button></form></div> <div class="mt-2 flex max-w-sm flex-col gap-3 rounded-lg border border-white/5 bg-white/[0.03] p-5"><h3 class="h5 text-surface-300">Change Password</h3> <form method="POST" action="/ChangePassword" class="flex flex-col gap-3"><input type="password" placeholder="New Password"${attr("value", "")} class="input"/> <button type="button" class="self-start rounded-lg bg-zinc-800 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-zinc-700">Send verification key</button> <input type="number" placeholder="Enter verification key"${attr("value", "")} class="input"/> <button type="submit" class="mt-1 w-full rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-500">Confirm changes</button></form></div></section>`);
}
//#endregion
//#region src/routes/[id]/UserProfile/components_Profile/SideCard.svelte
function SideCard($$renderer, $$props) {
	$$renderer.push(`<main class="flex min-w-0 flex-1 flex-col gap-5 rounded-xl border border-white/10 bg-white/5 p-8 text-white backdrop-blur-xl"><!--[-->`);
	slot($$renderer, $$props, "default", {});
	$$renderer.push(`<!--]--></main>`);
}
//#endregion
//#region src/routes/[id]/UserProfile/components_Profile/CommunityComposer.svelte
function CommunityComposer($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let submitting = false;
		$$renderer.push(`<div class="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-950/70 p-4 backdrop-blur-sm"><div class="w-full max-w-lg" role="dialog" aria-modal="true" aria-labelledby="create-community-title" tabindex="-1"><form method="POST" action="?/createCommunity" class="flex flex-col gap-6 rounded-3xl border border-white/10 bg-slate-950/95 p-6 shadow-2xl backdrop-blur-xl sm:p-8"><header class="flex items-start justify-between gap-4"><div class="flex flex-col gap-1"><h2 id="create-community-title" class="h3 text-surface-50">Create a community</h2> <p class="text-sm text-surface-300">Give people a place to gather around a topic.</p></div> <button type="button" class="btn btn-sm btn-ghost" aria-label="Close community composer">✕</button></header> <section class="flex flex-col gap-2"><label for="community-name" class="font-semibold text-surface-100">Name <span class="text-red-400">*</span></label> <input id="community-name" name="name" class="input w-full" placeholder="Design systems" maxlength="60" required=""/></section> <section class="flex flex-col gap-2"><label for="community-description" class="font-semibold text-surface-100">Description <span class="font-normal text-surface-400">(optional)</span></label> <textarea id="community-description" name="description" class="textarea min-h-24 w-full resize-y" placeholder="What is this community about?"></textarea></section> `);
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <footer class="flex justify-end gap-3 border-t border-white/10 pt-5"><button type="button" class="btn btn-ghost">Cancel</button> <button type="submit" class="btn bg-blue-500 text-white hover:bg-blue-600"${attr("disabled", submitting, true)}>${escape_html("Create community")}</button></footer></form></div></div>`);
	});
}
//#endregion
//#region src/routes/[id]/UserProfile/components_Profile/CommunityPostComposer.svelte
function CommunityPostComposer($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { communities, ownedCommunities} = $$props;
		const options = derived(() => [...communities, ...ownedCommunities].filter((community, index, all) => all.findIndex((other) => other.id === community.id) === index));
		$$renderer.push(`<div class="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-950/70 p-4 backdrop-blur-sm"><div class="w-full max-w-2xl" role="dialog" aria-modal="true" aria-labelledby="create-community-post-title" tabindex="-1"><form method="POST" action="?/publishCommunityPost" class="flex max-h-[90vh] flex-col gap-6 overflow-y-auto rounded-3xl border border-white/10 bg-slate-950/95 p-6 shadow-2xl backdrop-blur-xl sm:p-8"><header class="flex items-start justify-between gap-4"><div class="flex flex-col gap-1"><h2 id="create-community-post-title" class="h3 text-surface-50">Post to a community</h2> <p class="text-sm text-surface-300">Share something with the members of a community.</p></div> <button type="button" class="btn btn-sm btn-ghost" aria-label="Close community post composer">✕</button></header> `);
		if (options().length) {
			$$renderer.push(`<!--[0--><section class="flex flex-col gap-2"><label for="community-post-community" class="font-semibold text-surface-100">Community <span class="text-red-400">*</span></label> <select id="community-post-community" name="communityId" class="select w-full" required=""><!--[-->`);
			const each_array = ensure_array_like(options());
			for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
				let community = each_array[$$index];
				$$renderer.option({ value: community.id }, ($$renderer) => {
					$$renderer.push(`${escape_html(community.name)}`);
				});
			}
			$$renderer.push(`<!--]--></select></section>`);
		} else $$renderer.push(`<!--[-1--><p class="rounded-xl border border-amber-400/20 bg-amber-400/10 p-3 text-sm text-amber-200">Join or create a community before posting to one.</p>`);
		$$renderer.push(`<!--]--> <section class="flex flex-col gap-2"><label for="community-post-title" class="font-semibold text-surface-100">Title <span class="text-red-400">*</span></label> <input id="community-post-title" name="title" class="input w-full" placeholder="Give your post a clear title" required=""/> <span class="text-xs text-surface-300">Title must contain at least five words.</span></section> <section class="flex flex-col gap-2"><label for="community-post-body" class="font-semibold text-surface-100">Content <span class="font-normal text-surface-400">(optional)</span></label> <textarea id="community-post-body" name="content" class="textarea min-h-32 w-full resize-y" placeholder="Write a little more, if you like..."></textarea></section> `);
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <footer class="flex justify-end gap-3 border-t border-white/10 pt-5"><button type="button" class="btn btn-ghost">Cancel</button> <button type="submit" class="btn bg-blue-500 text-white hover:bg-blue-600"${attr("disabled", !options().length, true)}>${escape_html("Publish")}</button></footer></form></div></div>`);
	});
}
//#endregion
//#region src/routes/[id]/UserProfile/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { data, form } = $$props;
		let activeContent = run(() => data.tab);
		let createCommunityOpen = false;
		let createCommunityPostOpen = false;
		const peopleAction = derived(() => form && "results" in form ? form : void 0);
		const searchResults = derived(() => peopleAction()?.results);
		const searchQuery = derived(() => peopleAction()?.query ?? "");
		const peopleMessage = derived(() => peopleAction()?.message ?? "");
		const peopleSucceeded = derived(() => peopleAction()?.success ?? false);
		const isOwner = derived(() => data.viewerId !== null && data.viewerId === data.profile.id);
		const navButtonClass = "btn btn-lg w-full justify-start gap-3 !border px-5 py-4 backdrop-blur-md transition duration-200 ease-out hover:-translate-y-0.5 hover:!bg-white/5 hover:shadow-lg active:translate-y-0";
		function navClass(section) {
			return `${navButtonClass} ${activeContent === section ? "!border-primary-400/50 ring-1 ring-primary-400/20" : "!border-white/15"} !bg-transparent`;
		}
		$$renderer.push(`<div class="flex min-h-screen w-full flex-row items-stretch gap-6 p-6"><aside class="flex w-1/4 flex-col gap-6 rounded-xl border border-white/10 bg-white/5 p-6 text-white backdrop-blur-xl"><nav aria-label="Profile navigation" class="flex w-full flex-col gap-3 text-sm font-medium"><button type="button"${attr("aria-current", activeContent === "profile" ? "page" : void 0)}${attr_class(clsx$1(navClass("profile")))}><span aria-hidden="true" class="grid size-5 shrink-0 place-items-center"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="8" r="3.5"></circle><path stroke-linecap="round" d="M5 20c.8-3.3 3.1-5 7-5s6.2 1.7 7 5"></path></svg></span> <span>Profile</span></button> <button type="button"${attr("aria-current", activeContent === "friends" ? "page" : void 0)}${attr_class(clsx$1(navClass("friends")))}><span aria-hidden="true" class="grid size-5 shrink-0 place-items-center"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="9" cy="8" r="3"></circle><path stroke-linecap="round" d="M3 19c.6-2.8 2.6-4.3 6-4.3 2.1 0 3.7.6 4.8 1.8M16 11a3 3 0 1 0 0-6M17 15c2.4.5 3.8 1.8 4.2 4"></path></svg></span> <span>Friends</span></button> <button type="button"${attr("aria-current", activeContent === "communities" ? "page" : void 0)}${attr_class(clsx$1(navClass("communities")))}><span aria-hidden="true" class="grid size-5 shrink-0 place-items-center"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M8 6h12M8 12h12M8 18h12M3.5 6h.01M3.5 12h.01M3.5 18h.01"></path></svg></span> <span>Communities</span></button> `);
		if (isOwner()) $$renderer.push(`<!--[0--><button type="button"${attr("aria-current", activeContent === "requests" ? "page" : void 0)}${attr_class(clsx$1(navClass("requests")))}><span aria-hidden="true" class="grid size-5 shrink-0 place-items-center"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M8 6h12M8 12h12M8 18h12M3.5 6h.01M3.5 12h.01M3.5 18h.01"></path></svg></span> <span>Ongoing Requests</span></button>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <button type="button"${attr("aria-current", activeContent === "settings" ? "page" : void 0)}${attr_class(clsx$1(navClass("settings")))}><span aria-hidden="true" class="grid size-5 shrink-0 place-items-center"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="3"></circle><path stroke-linecap="round" stroke-linejoin="round" d="m19.4 15 .1.1 1.2.9-1.2 2.1-1.4-.5a8 8 0 0 1-1.6.9l-.3 1.5h-2.4l-.3-1.5a8 8 0 0 1-1.6-.9l-1.4.5-1.2-2.1 1.2-.9a7 7 0 0 1 0-1.8l-1.2-.9 1.2-2.1 1.4.5a8 8 0 0 1 1.6-.9l.3-1.5h2.4l.3 1.5a8 8 0 0 1 1.6.9l1.4-.5 1.2 2.1-1.2.9a7 7 0 0 1-.1 1.7Z" transform="translate(-1 -1) scale(1.08)"></path></svg></span> <span>Settings</span></button> <form method="POST" action="/logout" class="mt-4"><button type="submit" class="btn btn-lg w-full justify-start gap-3 !border !border-red-400/20 !bg-transparent px-5 py-4 text-red-300 backdrop-blur-md transition duration-200 ease-out hover:-translate-y-0.5 hover:!bg-red-400/5 hover:shadow-lg active:translate-y-0"><span aria-hidden="true" class="grid size-5 shrink-0 place-items-center"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M10 17l5-5-5-5m5 5H3m9-9h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6"></path></svg></span> <span>Log out</span></button></form></nav></aside> `);
		SideCard($$renderer, {
			children: ($$renderer) => {
				if (data.canCreatePost) {
					$$renderer.push(`<!--[0--><div class="flex justify-end">`);
					AddButton($$renderer, {
						publishAction: "?/publish",
						onCreateCommunity: () => createCommunityOpen = true,
						onAddCommunityPost: () => createCommunityPostOpen = true
					});
					$$renderer.push(`<!----></div>`);
				} else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--> `);
				if (activeContent === "profile") {
					$$renderer.push("<!--[0-->");
					_page$1($$renderer, {
						profile: data.profile,
						posts: data.posts,
						stats: data.stats,
						profileId: data.profile.id,
						viewerId: data.viewerId ?? 0,
						isOwner: isOwner(),
						viewerFollowsProfile: data.viewerFollowsProfile,
						canFollow: data.viewerId !== null && !isOwner()
					});
				} else if (activeContent === "friends") {
					$$renderer.push("<!--[1-->");
					_page$2($$renderer, {
						friends: data.friends,
						followers: data.followers,
						following: data.following,
						viewerId: data.viewerId ?? 0,
						isOwner: isOwner(),
						searchResults: searchResults(),
						searchQuery: searchQuery(),
						peopleMessage: peopleMessage(),
						peopleSucceeded: peopleSucceeded()
					});
				} else if (activeContent === "communities") {
					$$renderer.push("<!--[2-->");
					_page$3($$renderer, {
						communities: data.communities,
						ownedCommunities: data.ownedCommunities,
						browseCommunities: data.browseCommunities,
						viewerId: data.viewerId,
						isOwner: isOwner()
					});
				} else if (activeContent === "requests") {
					$$renderer.push("<!--[3-->");
					_page$4($$renderer, { friendRequests: data.friendRequests });
				} else {
					$$renderer.push("<!--[-1-->");
					Settings($$renderer);
				}
				$$renderer.push(`<!--]-->`);
			},
			$$slots: { default: true }
		});
		$$renderer.push(`<!----></div> `);
		if (createCommunityOpen) {
			$$renderer.push("<!--[0-->");
			CommunityComposer($$renderer);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (createCommunityPostOpen) {
			$$renderer.push("<!--[0-->");
			CommunityPostComposer($$renderer, {
				communities: data.communities,
				ownedCommunities: data.ownedCommunities});
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]-->`);
	});
}

export { _page as default };
//# sourceMappingURL=_page.svelte.js-25Hy1S6U.js.map
