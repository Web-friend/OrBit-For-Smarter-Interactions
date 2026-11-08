/**
 * Notification frames, shared by the server and the browser.
 *
 * The shapes here travel over two transports: the page load, which puts
 * notifications into the server-rendered header, and the notifications
 * socket, which pushes the ones that happen while the page is open. Both
 * carry exactly the same objects, so the component renders one shape.
 */

/**
 * The kinds of notification the app writes.
 *
 * It lives in this shared module rather than in the server's
 * `FetchNotifications`, so the frame types do not depend on a server module.
 */
export type NotificationType =
	| 'no_verified_email'
	| 'friend_request_no_email'
	| 'friend_request'
	| 'unread_message'
	| 'post_reaction';

/**
 * A notification as the header renders it.
 *
 * It matches the rows the pages already load on the server, so a
 * notification that arrives over the socket is drawn by the same code path
 * as one that arrived with the page.
 */
export type NotificationItem = {
	/** The id of the inbox row. It is what "mark as read" acts on. */
	id: number;
	/** The account the notification belongs to. */
	userId: number;
	type: NotificationType;
	/** The human-readable text of the notification. */
	message: string;
	/** Whether the reader has acted on it. */
	isRead: boolean;
	/** When it was created, as an ISO timestamp. */
	createdAt: string;
	/** When it was last changed, as an ISO timestamp. */
	updatedAt: string;
};

/**
 * The frames the server pushes on the notifications socket.
 *
 * The socket is one way: the browser asks nothing except to stay alive, and
 * everything else arrives as a notification the moment it is drained.
 */
export type ServerFrame =
	/** Sent once, right after the handshake. */
	| { type: 'ready'; viewerId: number }
	/** A notification that belongs to the connected account. */
	| { type: 'notification'; notification: NotificationItem }
	/** The answer to a ping. */
	| { type: 'pong' };

/** The frames the browser sends. */
export type ClientFrame =
	/** Keeps the socket through quiet proxies. The server answers with a pong. */
	| { type: 'ping' };
