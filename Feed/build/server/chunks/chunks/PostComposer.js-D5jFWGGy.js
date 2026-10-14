import { af as attr, ah as attr_class, ag as escape_html, ai as ensure_array_like, $ as derived } from './server.js-DjyTMdM4.js';
import './client.js-BApoaCRD.js';

//#region src/lib/components/PostComposer.svelte
function PostComposer($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { form, action = "?/publish", onPublished, onCancel } = $$props;
		let title = "";
		let body = "";
		let flair = "";
		let textVideoFiles = [];
		let attachments = [];
		let submitting = false;
		let titleWordCount = derived(() => (0));
		$$renderer.push(`<form method="POST"${attr("action", action)} class="flex max-h-[90vh] flex-col gap-6 overflow-y-auto rounded-3xl border border-white/10 bg-slate-950/95 p-5 shadow-2xl backdrop-blur-xl sm:p-8"><header class="flex items-start justify-between gap-4"><div class="flex flex-col gap-1"><h2 id="create-post-title" class="h3 text-surface-50">Create a post</h2> <p class="text-sm text-surface-300">Share something with the community.</p></div> `);
		if (onCancel) $$renderer.push(`<!--[0--><button type="button" class="btn btn-sm btn-ghost" aria-label="Close post composer">✕</button>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></header> <section class="flex flex-col gap-2" aria-labelledby="post-title-label"><div class="flex items-center justify-between gap-3"><label id="post-title-label" for="post-title" class="font-semibold text-surface-100">Title <span class="text-red-400">*</span></label> <span${attr_class("text-xs text-surface-300", void 0, { "text-red-400": titleWordCount() > 0 && titleWordCount() < 5 })}>${escape_html(titleWordCount())} / 5 words minimum</span></div> <input id="post-title" name="title" class="input w-full"${attr("value", title)} placeholder="Give your post a clear title" aria-describedby="title-word-count" required=""/> <span id="title-word-count" class="sr-only">Title must contain at least five words.</span></section> <section class="flex flex-col gap-4" aria-labelledby="post-content-label"><div class="flex flex-col gap-1"><h3 id="post-content-label" class="font-semibold text-surface-100">Content <span class="font-normal text-surface-400">(optional)</span></h3> <label for="post-body" class="sr-only">Optional post text</label> <textarea id="post-body" name="content" class="textarea min-h-40 w-full resize-y" placeholder="Write a little more, if you like...">`);
		const $$body = escape_html(body);
		if ($$body) $$renderer.push(`${$$body}`);
		$$renderer.push(`</textarea></div> <div class="flex flex-wrap items-center gap-3" aria-label="Add attachments"><span class="mr-1 text-sm text-surface-400">Add to your post</span> <label for="text-video-files" class="inline-flex cursor-pointer items-center gap-2 rounded-full border border-sky-400/20 bg-sky-400/10 px-3 py-2 text-sm text-sky-300 transition hover:bg-sky-400/20">Text</label> <input id="text-video-files" type="file" accept="text/*" multiple="" class="sr-only"/> <label for="video-files" class="inline-flex cursor-pointer items-center gap-2 rounded-full border border-violet-400/20 bg-violet-400/10 px-3 py-2 text-sm text-violet-300 transition hover:bg-violet-400/20">Video</label> <input id="video-files" type="file" accept="video/*" multiple="" class="sr-only"/> <label for="post-files" class="inline-flex cursor-pointer items-center gap-2 rounded-full border border-amber-400/20 bg-amber-400/10 px-3 py-2 text-sm text-amber-300 transition hover:bg-amber-400/20">Files</label> <input id="post-files" type="file" multiple="" class="sr-only"/></div> `);
		if (textVideoFiles.length || attachments.length) {
			$$renderer.push(`<!--[0--><div class="flex flex-wrap gap-2" aria-live="polite"><!--[-->`);
			const each_array = ensure_array_like(textVideoFiles);
			for (let i = 0, $$length = each_array.length; i < $$length; i++) {
				let file = each_array[i];
				$$renderer.push(`<span class="max-w-full truncate rounded-full bg-surface-800 px-3 py-1 text-xs text-surface-200">${escape_html(file.name)}</span>`);
			}
			$$renderer.push(`<!--]--> <!--[-->`);
			const each_array_1 = ensure_array_like(attachments);
			for (let i = 0, $$length = each_array_1.length; i < $$length; i++) {
				let file = each_array_1[i];
				$$renderer.push(`<span class="max-w-full truncate rounded-full bg-surface-800 px-3 py-1 text-xs text-surface-200">${escape_html(file.name)}</span>`);
			}
			$$renderer.push(`<!--]--></div>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></section> <section class="flex flex-col gap-2" aria-labelledby="post-flair-label"><label id="post-flair-label" for="post-flair" class="font-semibold text-surface-100">Flair <span class="font-normal text-surface-400">(optional)</span></label> `);
		$$renderer.select({
			id: "post-flair",
			class: "select w-full",
			value: flair
		}, ($$renderer) => {
			$$renderer.option({ value: "" }, ($$renderer) => {
				$$renderer.push(`Choose a category`);
			});
			$$renderer.option({ value: "discussion" }, ($$renderer) => {
				$$renderer.push(`Discussion`);
			});
			$$renderer.option({ value: "question" }, ($$renderer) => {
				$$renderer.push(`Question`);
			});
			$$renderer.option({ value: "showcase" }, ($$renderer) => {
				$$renderer.push(`Showcase`);
			});
			$$renderer.option({ value: "resource" }, ($$renderer) => {
				$$renderer.push(`Resource`);
			});
			$$renderer.option({ value: "other" }, ($$renderer) => {
				$$renderer.push(`Other`);
			});
		});
		$$renderer.push(`</section> `);
		if (form?.success) $$renderer.push(`<!--[0--><p role="status" class="rounded-xl border border-emerald-400/20 bg-emerald-400/10 p-3 text-sm text-emerald-200">Post cached in Valkey and queued for Supabase publication after 60 seconds.</p>`);
		else if (form && !form.success) $$renderer.push(`<!--[1--><p role="alert" class="rounded-xl border border-red-400/20 bg-red-400/10 p-3 text-sm text-red-200">${escape_html(form?.message)}</p>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <footer class="flex flex-col gap-3 border-t border-white/10 pt-5 sm:flex-row sm:items-center sm:justify-between"><label for="post-privacy" class="text-sm font-medium text-surface-200">Who can see this? <select id="post-privacy" class="select ml-2 px-2 py-0.5">`);
		$$renderer.option({ value: "public" }, ($$renderer) => {
			$$renderer.push(`Everyone`);
		});
		$$renderer.option({ value: "community" }, ($$renderer) => {
			$$renderer.push(`Community members`);
		});
		$$renderer.option({ value: "private" }, ($$renderer) => {
			$$renderer.push(`Only me`);
		});
		$$renderer.push(`</select></label> <div class="flex gap-3">`);
		if (onCancel) $$renderer.push(`<!--[0--><button type="button" class="btn btn-ghost">Cancel</button>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <button type="submit" class="btn bg-blue-500 text-white hover:bg-blue-600"${attr("disabled", submitting, true)}>${escape_html("Publish")}</button></div></footer></form>`);
	});
}

export { PostComposer as P };
//# sourceMappingURL=PostComposer.js-D5jFWGGy.js.map
