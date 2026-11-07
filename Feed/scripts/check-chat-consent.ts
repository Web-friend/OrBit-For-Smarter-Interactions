/**
 * Checks the chat consent rules against the real database.
 *
 * Chat requests start as `pending` when the two accounts are not friends.
 * Only the person who was asked may accept or decline, only a pending request
 * can be answered, and a declined conversation rejects reads and writes from
 * both sides.
 *
 * Every row this script needs is created here and removed in `finally`, so it
 * can run against the development database without touching existing data.
 *
 * Usage:
 *   bun run check:chat
 */
import { randomUUID } from "node:crypto";
import { connectDatabase, db } from "../src/lib/server/db.ts";
import {
  acceptChat,
  canSeeMessages,
  canSendMessages,
  declineChat,
  readMessages,
  writeMessage,
} from "../src/lib/server/chat.ts";
import { addFriend } from "../src/lib/server/LoadFriends.ts";

let failures = 0;

function check(name: string, condition: boolean, detail?: string): void {
  if (condition) {
    console.info(`  ok   ${name}`);
    return;
  }

  failures += 1;
  console.error(`  FAIL ${name}${detail ? `: ${detail}` : ""}`);
}

const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const createdUserIds: number[] = [];
const createdChatIds: number[] = [];
const createdFriendRequestIds: number[] = [];

type TestUser = { id: number; email: string };

async function createUser(label: string): Promise<TestUser> {
  const email = `chat-consent-${label}-${suffix}@example.invalid`;
  const user = await db.orm.public.User.create({
    email,
    username: `consent_${label}_${suffix.replace(/[^a-z0-9]/g, "")}`,
    name: `Consent ${label}`,
    description: "Disposable chat-consent check account.",
    workspaceType: "Personal",
    selectedPlan: "Basic",
    skills: [],
  });
  createdUserIds.push(user.id);
  return { id: user.id, email };
}

async function createPendingChat(requesterId: number, recipientId: number) {
  const chat = await db.orm.public.Chat.create({
    token: randomUUID(),
    status: "pending",
    requesterId,
  });
  createdChatIds.push(chat.id);

  await db.orm.public.ChatParticipant.create({ chatId: chat.id, userId: requesterId });
  await db.orm.public.ChatParticipant.create({ chatId: chat.id, userId: recipientId });

  return chat;
}

async function statusOf(chatId: number): Promise<string | undefined> {
  const row = await db.orm.public.Chat.where({ id: chatId }).first();
  return row?.status;
}

async function isParticipantMessageCount(chatId: number, viewerId: number): Promise<number> {
  const chat = await db.orm.public.Chat.where({ id: chatId }).first();
  if (!chat) return -1;
  const { messages } = await readMessages(chat, viewerId, { limit: 50 });
  return messages.length;
}

async function messageNotificationCounts(userId: number): Promise<{ inbox: number; outbox: number }> {
	const notifications = await db.orm.public.Notification.where({
		userId,
		type: 'unread_message'
	})
		.select('id')
		.all();
	const outboxEvents = await db.orm.public.NotificationOutbox.where({
		aggregateType: 'notification',
		aggregateId: String(userId),
		eventType: 'unread_message'
	})
		.select('id')
		.all();

	return { inbox: notifications.length, outbox: outboxEvents.length };
}

async function hasNotificationEvent(userId: number, type: string): Promise<boolean> {
	const notifications = await db.orm.public.Notification.where({ userId, type }).select('id').all();
	const outboxEvents = await db.orm.public.NotificationOutbox.where({
		aggregateType: 'notification',
		aggregateId: String(userId),
		eventType: type
	}).select('id').all();
	return notifications.length > 0 && outboxEvents.length > 0;
}

async function main(): Promise<void> {
  await connectDatabase();

  const requester = await createUser("requester");
  const recipient = await createUser("recipient");
  const outsider = await createUser("outsider");

  console.info("A new friend request creates a recipient notification");
  {
    const result = await addFriend(requester.id, recipient.id);
    check("friend request is created", result.ok);
    const friendRequest = await db.orm.public.FriendRequest.where({
      senderId: requester.id,
      receiverId: recipient.id,
      status: "pending",
    }).first();
    if (friendRequest) createdFriendRequestIds.push(friendRequest.id);
    check("recipient receives friend-request inbox notification and outbox event", await hasNotificationEvent(recipient.id, "friend_request_no_email"));
  }

  console.info("Requester cannot answer their own request");
  {
    const chat = await createPendingChat(requester.id, recipient.id);
    check("accept returns null", (await acceptChat(chat.id, requester.id)) === null);
    check("decline returns null", (await declineChat(chat.id, requester.id)) === null);
    check("status stays pending", (await statusOf(chat.id)) === "pending");
  }

  console.info("A third party cannot answer the request");
  {
    const chat = await createPendingChat(requester.id, recipient.id);
    check("accept returns null", (await acceptChat(chat.id, outsider.id)) === null);
    check("decline returns null", (await declineChat(chat.id, outsider.id)) === null);
    check("status stays pending", (await statusOf(chat.id)) === "pending");
  }

  console.info("Recipient can accept, and an active chat cannot be declined");
  {
    const chat = await createPendingChat(requester.id, recipient.id);
    const accepted = await acceptChat(chat.id, recipient.id);
    check("accept returns the chat", accepted !== null);
    check("status becomes active", (await statusOf(chat.id)) === "active");
    check("second accept returns null", (await acceptChat(chat.id, recipient.id)) === null);
    check("decline on active returns null", (await declineChat(chat.id, recipient.id)) === null);
    check("status stays active", (await statusOf(chat.id)) === "active");

    const activeChat = await db.orm.public.Chat.where({ id: chat.id }).first();
    if (!activeChat) {
      check("active chat reloads for notification check", false);
    } else {
      const beforeNotifications = await messageNotificationCounts(recipient.id);
      const message = await writeMessage(activeChat, requester.id, "This active message should notify you.");
      const afterNotifications = await messageNotificationCounts(recipient.id);
      check("active chat message is stored", message.id > 0);
      check("active chat message creates recipient inbox notification", afterNotifications.inbox === beforeNotifications.inbox + 1);
      check("active chat message creates CDC outbox event", afterNotifications.outbox === beforeNotifications.outbox + 1);
    }
  }

  console.info("Recipient can decline, and a declined chat rejects reads and writes");
  {
    const chat = await createPendingChat(requester.id, recipient.id);
    const beforeNotifications = await messageNotificationCounts(recipient.id);

    const held = await writeMessage(
      await db.orm.public.Chat.where({ id: chat.id }).first(),
      requester.id,
      "Held until the request is answered.",
    );
    check("pending message is stored", held.id > 0);
    const afterNotifications = await messageNotificationCounts(recipient.id);
    check("pending message creates recipient inbox notification", afterNotifications.inbox === beforeNotifications.inbox + 1);
    check("pending message creates CDC outbox event", afterNotifications.outbox === beforeNotifications.outbox + 1);

    const declined = await declineChat(chat.id, recipient.id);
    check("decline returns the chat", declined !== null);
    check("status becomes declined", (await statusOf(chat.id)) === "declined");

    const after = await db.orm.public.Chat.where({ id: chat.id }).first();
    check("second decline returns null", (await declineChat(chat.id, recipient.id)) === null);
    check("status stays declined", (await statusOf(chat.id)) === "declined");

    if (!after) {
      check("declined chat reloads", false);
      return;
    }

    check("requester cannot read", !canSeeMessages(after, requester.id));
    check("recipient cannot read", !canSeeMessages(after, recipient.id));
    check("requester cannot write", !canSendMessages(after, requester.id));
    check("recipient cannot write", !canSendMessages(after, recipient.id));
    check("read returns no messages", (await isParticipantMessageCount(chat.id, requester.id)) === 0);

    let writeRejected = false;
    try {
      await writeMessage(after, requester.id, "This must not be stored.");
    } catch {
      writeRejected = true;
    }
    check("write is rejected", writeRejected);
  }

  console.info("A pending chat still lets the requester write and read");
  {
    const chat = await createPendingChat(requester.id, recipient.id);
    const beforeNotifications = await messageNotificationCounts(recipient.id);
    const row = await db.orm.public.Chat.where({ id: chat.id }).first();
    if (!row) {
      check("pending chat reloads", false);
      return;
    }
    const message = await writeMessage(row, requester.id, "Can we talk?");
    check("requester can write", message.id > 0);
    const afterNotifications = await messageNotificationCounts(recipient.id);
    check("pending chat request creates recipient inbox notification", afterNotifications.inbox === beforeNotifications.inbox + 1);
    check("pending chat request creates CDC outbox event", afterNotifications.outbox === beforeNotifications.outbox + 1);
    check("requester can read", canSeeMessages(row, requester.id));
    check("recipient cannot read yet", !canSeeMessages(row, recipient.id));
    check("recipient cannot write yet", !canSendMessages(row, recipient.id));
  }

  console.info("A missing conversation is refused");
  check("accept returns null", (await acceptChat(2147483000, recipient.id)) === null);
  check("decline returns null", (await declineChat(2147483000, recipient.id)) === null);
}

try {
  await main();
} catch (error) {
  failures += 1;
  console.error("Chat-consent check failed to run:", error);
} finally {
  await connectDatabase().catch(() => undefined);

  try {
    // `delete()` removes one row, so a conversation with two participants
    // needs both rows removed before the chat itself can go.
    for (const chatId of createdChatIds) {
      const messages = await db.orm.public.Message.where((m) => m.chatId.eq(chatId)).select("id").all();
      for (const message of messages) {
        await db.orm.public.Message.where({ id: message.id }).delete();
      }

      const participants = await db.orm.public.ChatParticipant.where((p) => p.chatId.eq(chatId)).select("id").all();
      for (const participant of participants) {
        await db.orm.public.ChatParticipant.where({ id: participant.id }).delete();
      }

      await db.orm.public.Chat.where({ id: chatId }).delete();
    }
    for (const requestId of createdFriendRequestIds) {
      await db.orm.public.FriendRequest.where({ id: requestId }).delete();
    }
    for (const userId of createdUserIds) {
      const notifications = await db.orm.public.Notification.where({ userId }).select("id").all();
      for (const notification of notifications) {
        await db.orm.public.Notification.where({ id: notification.id }).delete();
      }

      const events = await db.orm.public.NotificationOutbox.where({
        aggregateType: "notification",
        aggregateId: String(userId),
      }).select("id").all();
      for (const event of events) {
        await db.orm.public.NotificationOutbox.where({ id: event.id }).delete();
      }

      await db.orm.public.User.where({ id: userId }).delete();
    }
  } catch (error) {
    failures += 1;
    console.error("Could not remove the disposable chat-consent data:", error);
  }

  await db.close();
}

if (failures > 0) {
  console.error(`Chat-consent check failed: ${failures} assertion(s).`);
  process.exit(1);
}

console.info("Chat-consent check OK.");
process.exit(0);
