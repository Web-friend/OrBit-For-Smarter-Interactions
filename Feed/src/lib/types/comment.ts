/** The author fields a comment card can render. */
export type CommentAuthor = {
	id: number;
	name: string | null;
	username: string | null;
};

/** Counts shown in a comment's footer. */
export type CommentStats = {
	likes: number;
	dislikes: number;
	replies: number;
};

/**
 * A comment in the thread tree.
 *
 * The database stores an adjacency list (`parentId`); this type is the
 * assembled tree the UI walks. `replies` is what makes recursion work: a
 * comment owns its children, and they own theirs. A node with `depth === 0`
 * is a main comment, `1` is a subcomment, `2` is a sub-subcomment, and so on.
 */
export type Comment = {
	id: number;
	content: string;
	authorId: number;
	postId: number;
	parentId: number | null;
	/** 0 for a main comment, 1 for a reply, 2 for a reply to a reply, ... */
	depth: number;
	/** Materialised path including this row, e.g. `"1/5/9/"`. */
	path: string | null;
	/** The main comment of this thread; `null` on a main comment itself. */
	rootId: number | null;
	createdAt: string;
	updatedAt: string;
	/** Joined from `User`; absent on a raw row. */
	author?: CommentAuthor;
	/** Reaction and reply counts; absent on a raw row. */
	stats?: CommentStats;
	/** The signed-in viewer's own reaction, if any. */
	userReaction?: 'LIKE' | 'DISLIKE' | null;
	replies: Comment[];
};

// model Comment {
//   id        Int                 @id @default(autoincrement())
//   content   String
//   author    User                @relation("AuthoredComments", fields: [authorId], references: [id])
//   authorId  Int
//   post      Post                @relation("PostComments", fields: [postId], references: [id], onDelete: Cascade)
//   postId    Int
//   parent    Comment?            @relation("CommentReplies", fields: [parentId], references: [id], onDelete: SetNull)
//   parentId  Int?
//   replies   Comment[]           @relation("CommentReplies")
//   createdAt TimestamptzString   @default(now())
//   updatedAt temporal.updatedAtString()

//   @@index([postId])
//   @@index([parentId])
//   @@index([authorId])
// }
