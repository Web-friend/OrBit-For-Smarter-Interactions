export type PublicProfile = {
	id: number;
	username: string | null;
	name: string | null;
	description: string | null;
	workspaceType: string | null;
	selectedPlan: string | null;
	skills: string[];
};
