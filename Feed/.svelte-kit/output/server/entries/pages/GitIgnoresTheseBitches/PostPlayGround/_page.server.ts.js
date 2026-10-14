import { error } from "@sveltejs/kit";
//#region src/routes/GitIgnoresTheseBitches/PostPlayGround/+page.server.ts
var load = async ({ locals: { supabase } }) => {
	const { data: posts, error: dbError } = await supabase.from("UserPosts32").select("id,userId,title,content").order("id", { ascending: true }).overrideTypes();
	if (dbError) {
		console.error("Failed to load posts:", dbError);
		error(500, "Could not load posts");
	}
	return { posts: posts ?? [] };
};
//#endregion
export { load };
