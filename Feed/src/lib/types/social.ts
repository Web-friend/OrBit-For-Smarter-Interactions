export type SocialUser = {
	id: number;
	username: string | null;
	name: string | null;
};

export type ProfileStats = {
	friends: number;
	followers: number;
	following: number;
	communities: number;
	ownCommunities: number;
};

export type CommunitySummary = {
	id: number;
	name: string;
	description: string | null;
	role: string;
	memberCount: number;
	creatorId: number;
};

export type FriendRequestSummary = {
	id: number;
	user: SocialUser;
	direction: 'incoming' | 'outgoing';
};
