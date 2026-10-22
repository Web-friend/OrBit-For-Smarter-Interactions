import { b as getViewerId } from '../../../../../../chunks/session.js-Cn_fmsIj.js';
import { j as findChatBetween, k as readNewerMessages } from '../../../../../../chunks/chat.js-DODIyWUM.js';
import { v as error, j as json } from '../../../../../../chunks/utils.js-Fhngk_D1.js';
import '../../../../../../chunks/shared-server.js-9-2j12mp.js';
import 'iron-session';
import '../../../../../../chunks/db.js-D5dFr2LK.js';
import '@prisma/orm-postgres/runtime';
import 'temporal-polyfill/global';
import '@prisma/composer/node';
import '@prisma/composer-prisma-cloud';
import '@prisma/composer-prisma-cloud/orm';
import '../../../../../../chunks/social.js-C7kNrCnr.js';
import '@prisma/orm-postgres/orm-client';
import '../../../../../../chunks/LoadFriends.js-CL2J-xJB.js';
import 'node:crypto';
import 'iovalkey';
import '../../../../../../chunks/shared.js-DYB8ZcVp.js';
import '../../../../../../chunks/server.js-DX6i2g-V.js';

//#region src/routes/[id]/main/[chatId]/messages/+server.ts
/**
* The messages that arrived after a message.
*
* This is the fallback for a browser whose socket could not be opened — an
* ingress that does not forward upgrades, a proxy that strips them, a
* browser that closed the tab. The page asks for whatever it has not seen
* yet, and gets it in one answer.
*/
var GET = async ({ params, url, locals }) => {
	const viewerId = getViewerId(locals);
	if (viewerId === null) throw error(401, "Sign in to continue.");
	if (Number(params.id) !== viewerId) throw error(403, "This conversation is not yours.");
	const partnerId = Number(params.chatId);
	if (!Number.isInteger(partnerId) || partnerId <= 0) throw error(400, "That conversation is not valid.");
	const chat = await findChatBetween(viewerId, partnerId);
	if (!chat) throw error(404, "That conversation is no longer there.");
	const after = Number(url.searchParams.get("after") ?? 0);
	if (!Number.isInteger(after) || after < 0) throw error(400, "That cursor is not valid.");
	const messages = await readNewerMessages(chat, viewerId, after, 500);
	return json({ messages });
};

export { GET };
//# sourceMappingURL=_server.ts.js-Bx16L-NT.js.map
