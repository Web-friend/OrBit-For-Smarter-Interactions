/**
 * Scores a community post by net votes, discounted as it ages.
 * `now` is injectable so ranking stays deterministic in tests.
 */
export function communityPostTrendScore(
	likes: number,
	dislikes: number,
	createdAt: string,
	now = Date.now()
): number {
	const ageHours = Math.max(0, (now - Date.parse(createdAt)) / 3_600_000);
	return (likes - dislikes) / Math.pow(ageHours + 2, 1.5);
}