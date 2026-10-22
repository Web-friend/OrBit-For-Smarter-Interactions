import { v as error } from '../../../../chunks/utils.js-Fhngk_D1.js';

//#region src/routes/GitIgnoresTheseBitches/PostPlayGround/+page.server.ts
var load = async ({ locals: { supabase } }) => {
	const { data: posts, error: dbError } = await supabase.from("UserPosts32").select("id,userId,title,content").order("id", { ascending: true }).overrideTypes();
	if (dbError) {
		console.error("Failed to load posts:", dbError);
		error(500, "Could not load posts");
	}
	return { posts: posts ?? [] };
};

var _page_server_ts = /*#__PURE__*/Object.freeze({
	__proto__: null,
	load: load
});

export { _page_server_ts as _ };
//# sourceMappingURL=_page.server.ts.js-DMgwfVjv.js.map
