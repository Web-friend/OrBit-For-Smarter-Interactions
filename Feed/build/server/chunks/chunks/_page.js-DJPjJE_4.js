import { ah as head, aj as escape_html } from './server.js-BAwDMdxv.js';

//#region src/routes/Auth/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { form } = $$props;
		head("vrj9ir", $$renderer, ($$renderer) => {
			$$renderer.title(($$renderer) => {
				$$renderer.push(`<title>Create your account · Webly</title>`);
			});
			$$renderer.push(`<meta name="description" content="Create an account and bring your ideas into focus."/>`);
		});
		$$renderer.push(`<main class="auth-page svelte-vrj9ir"><div class="flicker-grid svelte-vrj9ir" aria-hidden="true"></div> <div class="auth-frame svelte-vrj9ir"><section class="visual-panel svelte-vrj9ir" aria-label="Welcome to Webly"><div class="coastline-art svelte-vrj9ir" aria-hidden="true"><div class="sun svelte-vrj9ir"></div><div class="rocks svelte-vrj9ir"></div></div> <div class="visual-copy svelte-vrj9ir"><h1 class="svelte-vrj9ir">Webly</h1> <p class="eyebrow svelte-vrj9ir">Begin your journey</p> <h2 class="svelte-vrj9ir">Make space for what matters.</h2></div></section> <section class="form-panel svelte-vrj9ir" aria-labelledby="signup-heading"><div class="form-content svelte-vrj9ir"><div class="heading-block svelte-vrj9ir"><p class="welcome svelte-vrj9ir">Welcome back</p> <h2 id="signup-heading" class="svelte-vrj9ir">Log into your <span class="svelte-vrj9ir">account</span></h2> <p class="svelte-vrj9ir">Start a  next chapter in just a few minutes.</p></div> <form class="auth-form svelte-vrj9ir" method="POST" action="?/log-in"><label class="svelte-vrj9ir">Email address<input type="email" name="email" placeholder="you@example.com" autocomplete="email" required="" class="svelte-vrj9ir"/></label> <label class="svelte-vrj9ir">Password<input type="password" name="password" placeholder="At least 8 characters" autocomplete="new-password" minlength="8" required="" class="svelte-vrj9ir"/></label> <button class="bg-cyan-500 hover:bg-cyan-600 text-white font-bold py-2 px-4 rounded svelte-vrj9ir" type="submit">Log in</button></form> `);
		if (form?.message) $$renderer.push(`<!--[0--><p class="error-message svelte-vrj9ir" role="alert">${escape_html(form.message)}</p>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <p class="mode-switch svelte-vrj9ir">New here, create a new account <a href="/sign-up" class="svelte-vrj9ir">Sign up</a></p></div></section></div></main>`);
	});
}

export { _page as _ };
//# sourceMappingURL=_page.js-DJPjJE_4.js.map
