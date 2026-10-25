import { connectDatabase, db } from '$lib/server/db';
import { listVerifiedEmails } from './email-verification';

export async function getUserNotifications(userId: number) {
	await connectDatabase();

	// Check mail verification status and create notification if needed
	await getMailVerificationStatus(userId);

	const notifications = await db.orm.public.Notification.where({ userId })
		.orderBy((n) => n.createdAt.desc())
		.limit(20)
		.all();

	const unreadCount = await db.orm.public.Notification.where({ userId, isRead: false }).aggregate(
		(a) => ({ total: a.count() })
	);

	return { notifications, unreadCount: unreadCount.total };
}

export async function createNotification(userId: number, type: string, message: string) {
	await connectDatabase();

	return await db.orm.public.Notification.create({
		userId,
		type,
		message
	});
}

export async function markNotificationAsRead(userId: number, notificationId: number) {
	await connectDatabase();

	await db.orm.public.Notification.where({ id: notificationId, userId }).update({
		isRead: true
	});
}

export async function getMailVerificationStatus(userId: number) {
	await connectDatabase();

	const verifiedMails = await listVerifiedEmails(userId);
	if (verifiedMails.length === 0) {
		// This runs on every page load, including the reload after a
		// notification is marked read. Look for any existing notification of
		// this type, not just an unread one, or clicking the notification
		// would create another copy on the next load.
		const existing = await db.orm.public.Notification.where({
			userId,
			type: 'no_verified_email'
		})
			.limit(1)
			.first();

		if (!existing) {
			await createNotification(userId, 'no_verified_email', 'You do not have a verified email address.');
		}
		return { verified: false };
	}

	return { verified: true };
}
