import postgres$1 from '@prisma/orm-postgres/runtime';
import 'temporal-polyfill/global';
import node from '@prisma/composer/node';
import { compute } from '@prisma/composer-prisma-cloud';
import { dataContract, postgres } from '@prisma/composer-prisma-cloud/orm';

var contract_default = {
	schemaVersion: "1",
	targetFamily: "sql",
	target: "postgres",
	profileHash: "3916f444a8a17ad749191acf9e08dad97d1a327b88c2f1d45d12f240296aa8b2",
	roots: {
		"Chat": {
			"model": "Chat",
			"namespace": "public"
		},
		"ChatParticipant": {
			"model": "ChatParticipant",
			"namespace": "public"
		},
		"Community": {
			"model": "Community",
			"namespace": "public"
		},
		"CommunityMembership": {
			"model": "CommunityMembership",
			"namespace": "public"
		},
		"CommunityPost": {
			"model": "CommunityPost",
			"namespace": "public"
		},
		"Follow": {
			"model": "Follow",
			"namespace": "public"
		},
		"FriendRequest": {
			"model": "FriendRequest",
			"namespace": "public"
		},
		"Message": {
			"model": "Message",
			"namespace": "public"
		},
		"Post": {
			"model": "Post",
			"namespace": "public"
		},
		"User": {
			"model": "User",
			"namespace": "public"
		}
	},
	domain: /* @__PURE__ */ JSON.parse("{\"namespaces\":{\"public\":{\"enum\":{\"CommunityRole\":{\"codecId\":\"pg/text@1\",\"members\":[{\"name\":\"member\",\"value\":\"member\"},{\"name\":\"moderator\",\"value\":\"moderator\"},{\"name\":\"admin\",\"value\":\"admin\"},{\"name\":\"owner\",\"value\":\"owner\"}]}},\"models\":{\"Chat\":{\"fields\":{\"createdAt\":{\"nullable\":false,\"type\":{\"codecId\":\"pg/timestamptz-string@1\",\"kind\":\"scalar\"}},\"id\":{\"nullable\":false,\"type\":{\"codecId\":\"pg/int4@1\",\"kind\":\"scalar\"}},\"requesterId\":{\"nullable\":true,\"type\":{\"codecId\":\"pg/int4@1\",\"kind\":\"scalar\"}},\"status\":{\"nullable\":false,\"type\":{\"codecId\":\"pg/text@1\",\"kind\":\"scalar\"}},\"token\":{\"nullable\":false,\"type\":{\"codecId\":\"pg/text@1\",\"kind\":\"scalar\"}},\"updatedAt\":{\"nullable\":false,\"type\":{\"codecId\":\"pg/timestamptz-string@1\",\"kind\":\"scalar\"}}},\"relations\":{\"messages\":{\"cardinality\":\"1:N\",\"on\":{\"localFields\":[\"id\"],\"targetFields\":[\"chatId\"]},\"to\":{\"model\":\"Message\",\"namespace\":\"public\"}},\"participants\":{\"cardinality\":\"1:N\",\"on\":{\"localFields\":[\"id\"],\"targetFields\":[\"chatId\"]},\"to\":{\"model\":\"ChatParticipant\",\"namespace\":\"public\"}},\"requester\":{\"cardinality\":\"N:1\",\"nullable\":true,\"on\":{\"localFields\":[\"requesterId\"],\"targetFields\":[\"id\"]},\"to\":{\"model\":\"User\",\"namespace\":\"public\"}}},\"storage\":{\"fields\":{\"createdAt\":{\"column\":\"createdAt\"},\"id\":{\"column\":\"id\"},\"requesterId\":{\"column\":\"requesterId\"},\"status\":{\"column\":\"status\"},\"token\":{\"column\":\"token\"},\"updatedAt\":{\"column\":\"updatedAt\"}},\"namespaceId\":\"public\",\"table\":\"Chat\"}},\"ChatParticipant\":{\"fields\":{\"chatId\":{\"nullable\":false,\"type\":{\"codecId\":\"pg/int4@1\",\"kind\":\"scalar\"}},\"createdAt\":{\"nullable\":false,\"type\":{\"codecId\":\"pg/timestamptz-string@1\",\"kind\":\"scalar\"}},\"id\":{\"nullable\":false,\"type\":{\"codecId\":\"pg/int4@1\",\"kind\":\"scalar\"}},\"updatedAt\":{\"nullable\":false,\"type\":{\"codecId\":\"pg/timestamptz-string@1\",\"kind\":\"scalar\"}},\"userId\":{\"nullable\":false,\"type\":{\"codecId\":\"pg/int4@1\",\"kind\":\"scalar\"}}},\"relations\":{\"chat\":{\"cardinality\":\"N:1\",\"nullable\":false,\"on\":{\"localFields\":[\"chatId\"],\"targetFields\":[\"id\"]},\"to\":{\"model\":\"Chat\",\"namespace\":\"public\"}},\"user\":{\"cardinality\":\"N:1\",\"nullable\":false,\"on\":{\"localFields\":[\"userId\"],\"targetFields\":[\"id\"]},\"to\":{\"model\":\"User\",\"namespace\":\"public\"}}},\"storage\":{\"fields\":{\"chatId\":{\"column\":\"chatId\"},\"createdAt\":{\"column\":\"createdAt\"},\"id\":{\"column\":\"id\"},\"updatedAt\":{\"column\":\"updatedAt\"},\"userId\":{\"column\":\"userId\"}},\"namespaceId\":\"public\",\"table\":\"ChatParticipant\"}},\"Community\":{\"fields\":{\"createdAt\":{\"nullable\":false,\"type\":{\"codecId\":\"pg/timestamptz-string@1\",\"kind\":\"scalar\"}},\"creatorId\":{\"nullable\":false,\"type\":{\"codecId\":\"pg/int4@1\",\"kind\":\"scalar\"}},\"description\":{\"nullable\":true,\"type\":{\"codecId\":\"pg/text@1\",\"kind\":\"scalar\"}},\"id\":{\"nullable\":false,\"type\":{\"codecId\":\"pg/int4@1\",\"kind\":\"scalar\"}},\"name\":{\"nullable\":false,\"type\":{\"codecId\":\"pg/text@1\",\"kind\":\"scalar\"}},\"updatedAt\":{\"nullable\":false,\"type\":{\"codecId\":\"pg/timestamptz-string@1\",\"kind\":\"scalar\"}}},\"relations\":{\"creator\":{\"cardinality\":\"N:1\",\"nullable\":false,\"on\":{\"localFields\":[\"creatorId\"],\"targetFields\":[\"id\"]},\"to\":{\"model\":\"User\",\"namespace\":\"public\"}},\"memberships\":{\"cardinality\":\"1:N\",\"on\":{\"localFields\":[\"id\"],\"targetFields\":[\"communityId\"]},\"to\":{\"model\":\"CommunityMembership\",\"namespace\":\"public\"}},\"posts\":{\"cardinality\":\"1:N\",\"on\":{\"localFields\":[\"id\"],\"targetFields\":[\"communityId\"]},\"to\":{\"model\":\"CommunityPost\",\"namespace\":\"public\"}}},\"storage\":{\"fields\":{\"createdAt\":{\"column\":\"createdAt\"},\"creatorId\":{\"column\":\"creatorId\"},\"description\":{\"column\":\"description\"},\"id\":{\"column\":\"id\"},\"name\":{\"column\":\"name\"},\"updatedAt\":{\"column\":\"updatedAt\"}},\"namespaceId\":\"public\",\"table\":\"Community\"}},\"CommunityMembership\":{\"fields\":{\"communityId\":{\"nullable\":false,\"type\":{\"codecId\":\"pg/int4@1\",\"kind\":\"scalar\"}},\"createdAt\":{\"nullable\":false,\"type\":{\"codecId\":\"pg/timestamptz-string@1\",\"kind\":\"scalar\"}},\"id\":{\"nullable\":false,\"type\":{\"codecId\":\"pg/int4@1\",\"kind\":\"scalar\"}},\"role\":{\"nullable\":false,\"type\":{\"codecId\":\"pg/text@1\",\"kind\":\"scalar\"},\"valueSet\":{\"entityKind\":\"enum\",\"entityName\":\"CommunityRole\",\"namespaceId\":\"public\",\"plane\":\"domain\"}},\"updatedAt\":{\"nullable\":false,\"type\":{\"codecId\":\"pg/timestamptz-string@1\",\"kind\":\"scalar\"}},\"userId\":{\"nullable\":false,\"type\":{\"codecId\":\"pg/int4@1\",\"kind\":\"scalar\"}}},\"relations\":{\"community\":{\"cardinality\":\"N:1\",\"nullable\":false,\"on\":{\"localFields\":[\"communityId\"],\"targetFields\":[\"id\"]},\"to\":{\"model\":\"Community\",\"namespace\":\"public\"}},\"user\":{\"cardinality\":\"N:1\",\"nullable\":false,\"on\":{\"localFields\":[\"userId\"],\"targetFields\":[\"id\"]},\"to\":{\"model\":\"User\",\"namespace\":\"public\"}}},\"storage\":{\"fields\":{\"communityId\":{\"column\":\"communityId\"},\"createdAt\":{\"column\":\"createdAt\"},\"id\":{\"column\":\"id\"},\"role\":{\"column\":\"role\"},\"updatedAt\":{\"column\":\"updatedAt\"},\"userId\":{\"column\":\"userId\"}},\"namespaceId\":\"public\",\"table\":\"CommunityMembership\"}},\"CommunityPost\":{\"fields\":{\"authorId\":{\"nullable\":false,\"type\":{\"codecId\":\"pg/int4@1\",\"kind\":\"scalar\"}},\"communityId\":{\"nullable\":false,\"type\":{\"codecId\":\"pg/int4@1\",\"kind\":\"scalar\"}},\"content\":{\"nullable\":true,\"type\":{\"codecId\":\"pg/text@1\",\"kind\":\"scalar\"}},\"createdAt\":{\"nullable\":false,\"type\":{\"codecId\":\"pg/timestamptz-string@1\",\"kind\":\"scalar\"}},\"id\":{\"nullable\":false,\"type\":{\"codecId\":\"pg/int4@1\",\"kind\":\"scalar\"}},\"title\":{\"nullable\":false,\"type\":{\"codecId\":\"pg/text@1\",\"kind\":\"scalar\"}},\"updatedAt\":{\"nullable\":false,\"type\":{\"codecId\":\"pg/timestamptz-string@1\",\"kind\":\"scalar\"}}},\"relations\":{\"author\":{\"cardinality\":\"N:1\",\"nullable\":false,\"on\":{\"localFields\":[\"authorId\"],\"targetFields\":[\"id\"]},\"to\":{\"model\":\"User\",\"namespace\":\"public\"}},\"community\":{\"cardinality\":\"N:1\",\"nullable\":false,\"on\":{\"localFields\":[\"communityId\"],\"targetFields\":[\"id\"]},\"to\":{\"model\":\"Community\",\"namespace\":\"public\"}}},\"storage\":{\"fields\":{\"authorId\":{\"column\":\"authorId\"},\"communityId\":{\"column\":\"communityId\"},\"content\":{\"column\":\"content\"},\"createdAt\":{\"column\":\"createdAt\"},\"id\":{\"column\":\"id\"},\"title\":{\"column\":\"title\"},\"updatedAt\":{\"column\":\"updatedAt\"}},\"namespaceId\":\"public\",\"table\":\"CommunityPost\"}},\"Follow\":{\"fields\":{\"createdAt\":{\"nullable\":false,\"type\":{\"codecId\":\"pg/timestamptz-string@1\",\"kind\":\"scalar\"}},\"followerId\":{\"nullable\":false,\"type\":{\"codecId\":\"pg/int4@1\",\"kind\":\"scalar\"}},\"followingId\":{\"nullable\":false,\"type\":{\"codecId\":\"pg/int4@1\",\"kind\":\"scalar\"}},\"id\":{\"nullable\":false,\"type\":{\"codecId\":\"pg/int4@1\",\"kind\":\"scalar\"}},\"updatedAt\":{\"nullable\":false,\"type\":{\"codecId\":\"pg/timestamptz-string@1\",\"kind\":\"scalar\"}}},\"relations\":{\"follower\":{\"cardinality\":\"N:1\",\"nullable\":false,\"on\":{\"localFields\":[\"followerId\"],\"targetFields\":[\"id\"]},\"to\":{\"model\":\"User\",\"namespace\":\"public\"}},\"following\":{\"cardinality\":\"N:1\",\"nullable\":false,\"on\":{\"localFields\":[\"followingId\"],\"targetFields\":[\"id\"]},\"to\":{\"model\":\"User\",\"namespace\":\"public\"}}},\"storage\":{\"fields\":{\"createdAt\":{\"column\":\"createdAt\"},\"followerId\":{\"column\":\"followerId\"},\"followingId\":{\"column\":\"followingId\"},\"id\":{\"column\":\"id\"},\"updatedAt\":{\"column\":\"updatedAt\"}},\"namespaceId\":\"public\",\"table\":\"Follow\"}},\"FriendRequest\":{\"fields\":{\"createdAt\":{\"nullable\":false,\"type\":{\"codecId\":\"pg/timestamptz-string@1\",\"kind\":\"scalar\"}},\"id\":{\"nullable\":false,\"type\":{\"codecId\":\"pg/int4@1\",\"kind\":\"scalar\"}},\"receiverId\":{\"nullable\":false,\"type\":{\"codecId\":\"pg/int4@1\",\"kind\":\"scalar\"}},\"senderId\":{\"nullable\":false,\"type\":{\"codecId\":\"pg/int4@1\",\"kind\":\"scalar\"}},\"status\":{\"nullable\":false,\"type\":{\"codecId\":\"pg/text@1\",\"kind\":\"scalar\"}},\"updatedAt\":{\"nullable\":false,\"type\":{\"codecId\":\"pg/timestamptz-string@1\",\"kind\":\"scalar\"}}},\"relations\":{\"receiver\":{\"cardinality\":\"N:1\",\"nullable\":false,\"on\":{\"localFields\":[\"receiverId\"],\"targetFields\":[\"id\"]},\"to\":{\"model\":\"User\",\"namespace\":\"public\"}},\"sender\":{\"cardinality\":\"N:1\",\"nullable\":false,\"on\":{\"localFields\":[\"senderId\"],\"targetFields\":[\"id\"]},\"to\":{\"model\":\"User\",\"namespace\":\"public\"}}},\"storage\":{\"fields\":{\"createdAt\":{\"column\":\"createdAt\"},\"id\":{\"column\":\"id\"},\"receiverId\":{\"column\":\"receiverId\"},\"senderId\":{\"column\":\"senderId\"},\"status\":{\"column\":\"status\"},\"updatedAt\":{\"column\":\"updatedAt\"}},\"namespaceId\":\"public\",\"table\":\"FriendRequest\"}},\"Message\":{\"fields\":{\"chatId\":{\"nullable\":false,\"type\":{\"codecId\":\"pg/int4@1\",\"kind\":\"scalar\"}},\"content\":{\"nullable\":false,\"type\":{\"codecId\":\"pg/text@1\",\"kind\":\"scalar\"}},\"createdAt\":{\"nullable\":false,\"type\":{\"codecId\":\"pg/timestamptz-string@1\",\"kind\":\"scalar\"}},\"id\":{\"nullable\":false,\"type\":{\"codecId\":\"pg/int4@1\",\"kind\":\"scalar\"}},\"senderId\":{\"nullable\":false,\"type\":{\"codecId\":\"pg/int4@1\",\"kind\":\"scalar\"}},\"updatedAt\":{\"nullable\":false,\"type\":{\"codecId\":\"pg/timestamptz-string@1\",\"kind\":\"scalar\"}}},\"relations\":{\"chat\":{\"cardinality\":\"N:1\",\"nullable\":false,\"on\":{\"localFields\":[\"chatId\"],\"targetFields\":[\"id\"]},\"to\":{\"model\":\"Chat\",\"namespace\":\"public\"}},\"sender\":{\"cardinality\":\"N:1\",\"nullable\":false,\"on\":{\"localFields\":[\"senderId\"],\"targetFields\":[\"id\"]},\"to\":{\"model\":\"User\",\"namespace\":\"public\"}}},\"storage\":{\"fields\":{\"chatId\":{\"column\":\"chatId\"},\"content\":{\"column\":\"content\"},\"createdAt\":{\"column\":\"createdAt\"},\"id\":{\"column\":\"id\"},\"senderId\":{\"column\":\"senderId\"},\"updatedAt\":{\"column\":\"updatedAt\"}},\"namespaceId\":\"public\",\"table\":\"Message\"}},\"Post\":{\"fields\":{\"authorId\":{\"nullable\":false,\"type\":{\"codecId\":\"pg/int4@1\",\"kind\":\"scalar\"}},\"content\":{\"nullable\":true,\"type\":{\"codecId\":\"pg/text@1\",\"kind\":\"scalar\"}},\"createdAt\":{\"nullable\":false,\"type\":{\"codecId\":\"pg/timestamptz-string@1\",\"kind\":\"scalar\"}},\"id\":{\"nullable\":false,\"type\":{\"codecId\":\"pg/int4@1\",\"kind\":\"scalar\"}},\"title\":{\"nullable\":false,\"type\":{\"codecId\":\"pg/text@1\",\"kind\":\"scalar\"}},\"updatedAt\":{\"nullable\":false,\"type\":{\"codecId\":\"pg/timestamptz-string@1\",\"kind\":\"scalar\"}}},\"relations\":{\"author\":{\"cardinality\":\"N:1\",\"nullable\":false,\"on\":{\"localFields\":[\"authorId\"],\"targetFields\":[\"id\"]},\"to\":{\"model\":\"User\",\"namespace\":\"public\"}}},\"storage\":{\"fields\":{\"authorId\":{\"column\":\"authorId\"},\"content\":{\"column\":\"content\"},\"createdAt\":{\"column\":\"createdAt\"},\"id\":{\"column\":\"id\"},\"title\":{\"column\":\"title\"},\"updatedAt\":{\"column\":\"updatedAt\"}},\"namespaceId\":\"public\",\"table\":\"Post\"}},\"User\":{\"fields\":{\"createdAt\":{\"nullable\":false,\"type\":{\"codecId\":\"pg/timestamptz-string@1\",\"kind\":\"scalar\"}},\"description\":{\"nullable\":true,\"type\":{\"codecId\":\"pg/text@1\",\"kind\":\"scalar\"}},\"email\":{\"nullable\":false,\"type\":{\"codecId\":\"pg/text@1\",\"kind\":\"scalar\"}},\"id\":{\"nullable\":false,\"type\":{\"codecId\":\"pg/int4@1\",\"kind\":\"scalar\"}},\"name\":{\"nullable\":true,\"type\":{\"codecId\":\"pg/text@1\",\"kind\":\"scalar\"}},\"password\":{\"nullable\":true,\"type\":{\"codecId\":\"pg/text@1\",\"kind\":\"scalar\"}},\"selectedPlan\":{\"nullable\":true,\"type\":{\"codecId\":\"pg/text@1\",\"kind\":\"scalar\"}},\"skills\":{\"many\":true,\"nullable\":false,\"type\":{\"codecId\":\"pg/text@1\",\"kind\":\"scalar\"}},\"updatedAt\":{\"nullable\":false,\"type\":{\"codecId\":\"pg/timestamptz-string@1\",\"kind\":\"scalar\"}},\"username\":{\"nullable\":true,\"type\":{\"codecId\":\"pg/text@1\",\"kind\":\"scalar\"}},\"workspaceType\":{\"nullable\":true,\"type\":{\"codecId\":\"pg/text@1\",\"kind\":\"scalar\"}}},\"relations\":{\"authoredCommunityPosts\":{\"cardinality\":\"1:N\",\"on\":{\"localFields\":[\"id\"],\"targetFields\":[\"authorId\"]},\"to\":{\"model\":\"CommunityPost\",\"namespace\":\"public\"}},\"chatParticipants\":{\"cardinality\":\"1:N\",\"on\":{\"localFields\":[\"id\"],\"targetFields\":[\"userId\"]},\"to\":{\"model\":\"ChatParticipant\",\"namespace\":\"public\"}},\"communityMemberships\":{\"cardinality\":\"1:N\",\"on\":{\"localFields\":[\"id\"],\"targetFields\":[\"userId\"]},\"to\":{\"model\":\"CommunityMembership\",\"namespace\":\"public\"}},\"createdCommunities\":{\"cardinality\":\"1:N\",\"on\":{\"localFields\":[\"id\"],\"targetFields\":[\"creatorId\"]},\"to\":{\"model\":\"Community\",\"namespace\":\"public\"}},\"followers\":{\"cardinality\":\"1:N\",\"on\":{\"localFields\":[\"id\"],\"targetFields\":[\"followerId\"]},\"to\":{\"model\":\"Follow\",\"namespace\":\"public\"}},\"following\":{\"cardinality\":\"1:N\",\"on\":{\"localFields\":[\"id\"],\"targetFields\":[\"followingId\"]},\"to\":{\"model\":\"Follow\",\"namespace\":\"public\"}},\"posts\":{\"cardinality\":\"1:N\",\"on\":{\"localFields\":[\"id\"],\"targetFields\":[\"authorId\"]},\"to\":{\"model\":\"Post\",\"namespace\":\"public\"}},\"receivedFriendRequests\":{\"cardinality\":\"1:N\",\"on\":{\"localFields\":[\"id\"],\"targetFields\":[\"receiverId\"]},\"to\":{\"model\":\"FriendRequest\",\"namespace\":\"public\"}},\"requestedChats\":{\"cardinality\":\"1:N\",\"on\":{\"localFields\":[\"id\"],\"targetFields\":[\"requesterId\"]},\"to\":{\"model\":\"Chat\",\"namespace\":\"public\"}},\"sentFriendRequests\":{\"cardinality\":\"1:N\",\"on\":{\"localFields\":[\"id\"],\"targetFields\":[\"senderId\"]},\"to\":{\"model\":\"FriendRequest\",\"namespace\":\"public\"}},\"sentMessages\":{\"cardinality\":\"1:N\",\"on\":{\"localFields\":[\"id\"],\"targetFields\":[\"senderId\"]},\"to\":{\"model\":\"Message\",\"namespace\":\"public\"}}},\"storage\":{\"fields\":{\"createdAt\":{\"column\":\"createdAt\"},\"description\":{\"column\":\"description\"},\"email\":{\"column\":\"email\"},\"id\":{\"column\":\"id\"},\"name\":{\"column\":\"name\"},\"password\":{\"column\":\"password\"},\"selectedPlan\":{\"column\":\"selectedPlan\"},\"skills\":{\"column\":\"skills\"},\"updatedAt\":{\"column\":\"updatedAt\"},\"username\":{\"column\":\"username\"},\"workspaceType\":{\"column\":\"workspaceType\"}},\"namespaceId\":\"public\",\"table\":\"User\"}}}}}}"),
	storage: /* @__PURE__ */ JSON.parse("{\"namespaces\":{\"public\":{\"entries\":{\"table\":{\"Chat\":{\"columns\":{\"createdAt\":{\"codecId\":\"pg/timestamptz-string@1\",\"default\":{\"expression\":\"now()\",\"kind\":\"function\"},\"nativeType\":\"timestamptz\",\"nullable\":false},\"id\":{\"codecId\":\"pg/int4@1\",\"default\":{\"expression\":\"autoincrement()\",\"kind\":\"function\"},\"nativeType\":\"int4\",\"nullable\":false},\"requesterId\":{\"codecId\":\"pg/int4@1\",\"nativeType\":\"int4\",\"nullable\":true},\"status\":{\"codecId\":\"pg/text@1\",\"default\":{\"kind\":\"literal\",\"value\":\"active\"},\"nativeType\":\"text\",\"nullable\":false},\"token\":{\"codecId\":\"pg/text@1\",\"default\":{\"expression\":\"(gen_random_uuid())::text\",\"kind\":\"function\"},\"nativeType\":\"text\",\"nullable\":false},\"updatedAt\":{\"codecId\":\"pg/timestamptz-string@1\",\"nativeType\":\"timestamptz\",\"nullable\":false}},\"foreignKeys\":[{\"source\":{\"columns\":[\"requesterId\"],\"namespaceId\":\"public\",\"tableName\":\"Chat\"},\"target\":{\"columns\":[\"id\"],\"namespaceId\":\"public\",\"tableName\":\"User\"}}],\"indexes\":[{\"columns\":[\"requesterId\"],\"name\":\"Chat_requesterId_idx_a5f4af92\",\"prefix\":\"Chat_requesterId_idx\",\"unique\":false}],\"primaryKey\":{\"columns\":[\"id\"]},\"uniques\":[{\"columns\":[\"token\"]}]},\"ChatParticipant\":{\"columns\":{\"chatId\":{\"codecId\":\"pg/int4@1\",\"nativeType\":\"int4\",\"nullable\":false},\"createdAt\":{\"codecId\":\"pg/timestamptz-string@1\",\"default\":{\"expression\":\"now()\",\"kind\":\"function\"},\"nativeType\":\"timestamptz\",\"nullable\":false},\"id\":{\"codecId\":\"pg/int4@1\",\"default\":{\"expression\":\"autoincrement()\",\"kind\":\"function\"},\"nativeType\":\"int4\",\"nullable\":false},\"updatedAt\":{\"codecId\":\"pg/timestamptz-string@1\",\"nativeType\":\"timestamptz\",\"nullable\":false},\"userId\":{\"codecId\":\"pg/int4@1\",\"nativeType\":\"int4\",\"nullable\":false}},\"foreignKeys\":[{\"source\":{\"columns\":[\"chatId\"],\"namespaceId\":\"public\",\"tableName\":\"ChatParticipant\"},\"target\":{\"columns\":[\"id\"],\"namespaceId\":\"public\",\"tableName\":\"Chat\"}},{\"source\":{\"columns\":[\"userId\"],\"namespaceId\":\"public\",\"tableName\":\"ChatParticipant\"},\"target\":{\"columns\":[\"id\"],\"namespaceId\":\"public\",\"tableName\":\"User\"}}],\"indexes\":[{\"columns\":[\"chatId\"],\"name\":\"ChatParticipant_chatId_idx_53965835\",\"prefix\":\"ChatParticipant_chatId_idx\",\"unique\":false},{\"columns\":[\"userId\"],\"name\":\"ChatParticipant_userId_idx_a489d58a\",\"prefix\":\"ChatParticipant_userId_idx\",\"unique\":false}],\"primaryKey\":{\"columns\":[\"id\"]},\"uniques\":[{\"columns\":[\"chatId\",\"userId\"]}]},\"Community\":{\"columns\":{\"createdAt\":{\"codecId\":\"pg/timestamptz-string@1\",\"default\":{\"expression\":\"now()\",\"kind\":\"function\"},\"nativeType\":\"timestamptz\",\"nullable\":false},\"creatorId\":{\"codecId\":\"pg/int4@1\",\"nativeType\":\"int4\",\"nullable\":false},\"description\":{\"codecId\":\"pg/text@1\",\"nativeType\":\"text\",\"nullable\":true},\"id\":{\"codecId\":\"pg/int4@1\",\"default\":{\"expression\":\"autoincrement()\",\"kind\":\"function\"},\"nativeType\":\"int4\",\"nullable\":false},\"name\":{\"codecId\":\"pg/text@1\",\"nativeType\":\"text\",\"nullable\":false},\"updatedAt\":{\"codecId\":\"pg/timestamptz-string@1\",\"nativeType\":\"timestamptz\",\"nullable\":false}},\"foreignKeys\":[{\"source\":{\"columns\":[\"creatorId\"],\"namespaceId\":\"public\",\"tableName\":\"Community\"},\"target\":{\"columns\":[\"id\"],\"namespaceId\":\"public\",\"tableName\":\"User\"}}],\"indexes\":[{\"columns\":[\"creatorId\"],\"name\":\"Community_creatorId_idx_3a77d800\",\"prefix\":\"Community_creatorId_idx\",\"unique\":false}],\"primaryKey\":{\"columns\":[\"id\"]},\"uniques\":[]},\"CommunityMembership\":{\"checks\":[{\"expression\":\"\\\"role\\\" IN ('member', 'moderator', 'admin', 'owner')\",\"name\":\"CommunityMembership_role_check_f7cb8568\",\"prefix\":\"CommunityMembership_role_check\"}],\"columns\":{\"communityId\":{\"codecId\":\"pg/int4@1\",\"nativeType\":\"int4\",\"nullable\":false},\"createdAt\":{\"codecId\":\"pg/timestamptz-string@1\",\"default\":{\"expression\":\"now()\",\"kind\":\"function\"},\"nativeType\":\"timestamptz\",\"nullable\":false},\"id\":{\"codecId\":\"pg/int4@1\",\"default\":{\"expression\":\"autoincrement()\",\"kind\":\"function\"},\"nativeType\":\"int4\",\"nullable\":false},\"role\":{\"codecId\":\"pg/text@1\",\"default\":{\"kind\":\"literal\",\"value\":\"member\"},\"nativeType\":\"text\",\"nullable\":false,\"valueSet\":{\"entityKind\":\"valueSet\",\"entityName\":\"CommunityRole\",\"namespaceId\":\"public\",\"plane\":\"storage\"}},\"updatedAt\":{\"codecId\":\"pg/timestamptz-string@1\",\"nativeType\":\"timestamptz\",\"nullable\":false},\"userId\":{\"codecId\":\"pg/int4@1\",\"nativeType\":\"int4\",\"nullable\":false}},\"foreignKeys\":[{\"source\":{\"columns\":[\"userId\"],\"namespaceId\":\"public\",\"tableName\":\"CommunityMembership\"},\"target\":{\"columns\":[\"id\"],\"namespaceId\":\"public\",\"tableName\":\"User\"}},{\"source\":{\"columns\":[\"communityId\"],\"namespaceId\":\"public\",\"tableName\":\"CommunityMembership\"},\"target\":{\"columns\":[\"id\"],\"namespaceId\":\"public\",\"tableName\":\"Community\"}}],\"indexes\":[{\"columns\":[\"communityId\"],\"name\":\"CommunityMembership_communityId_idx_e2c72225\",\"prefix\":\"CommunityMembership_communityId_idx\",\"unique\":false},{\"columns\":[\"userId\"],\"name\":\"CommunityMembership_userId_idx_a489d58a\",\"prefix\":\"CommunityMembership_userId_idx\",\"unique\":false}],\"primaryKey\":{\"columns\":[\"id\"]},\"uniques\":[{\"columns\":[\"userId\",\"communityId\"]}]},\"CommunityPost\":{\"columns\":{\"authorId\":{\"codecId\":\"pg/int4@1\",\"nativeType\":\"int4\",\"nullable\":false},\"communityId\":{\"codecId\":\"pg/int4@1\",\"nativeType\":\"int4\",\"nullable\":false},\"content\":{\"codecId\":\"pg/text@1\",\"nativeType\":\"text\",\"nullable\":true},\"createdAt\":{\"codecId\":\"pg/timestamptz-string@1\",\"default\":{\"expression\":\"now()\",\"kind\":\"function\"},\"nativeType\":\"timestamptz\",\"nullable\":false},\"id\":{\"codecId\":\"pg/int4@1\",\"default\":{\"expression\":\"autoincrement()\",\"kind\":\"function\"},\"nativeType\":\"int4\",\"nullable\":false},\"title\":{\"codecId\":\"pg/text@1\",\"nativeType\":\"text\",\"nullable\":false},\"updatedAt\":{\"codecId\":\"pg/timestamptz-string@1\",\"nativeType\":\"timestamptz\",\"nullable\":false}},\"foreignKeys\":[{\"source\":{\"columns\":[\"authorId\"],\"namespaceId\":\"public\",\"tableName\":\"CommunityPost\"},\"target\":{\"columns\":[\"id\"],\"namespaceId\":\"public\",\"tableName\":\"User\"}},{\"source\":{\"columns\":[\"communityId\"],\"namespaceId\":\"public\",\"tableName\":\"CommunityPost\"},\"target\":{\"columns\":[\"id\"],\"namespaceId\":\"public\",\"tableName\":\"Community\"}}],\"indexes\":[{\"columns\":[\"authorId\"],\"name\":\"CommunityPost_authorId_idx_e47547ed\",\"prefix\":\"CommunityPost_authorId_idx\",\"unique\":false},{\"columns\":[\"communityId\"],\"name\":\"CommunityPost_communityId_idx_e2c72225\",\"prefix\":\"CommunityPost_communityId_idx\",\"unique\":false}],\"primaryKey\":{\"columns\":[\"id\"]},\"uniques\":[]},\"Follow\":{\"columns\":{\"createdAt\":{\"codecId\":\"pg/timestamptz-string@1\",\"default\":{\"expression\":\"now()\",\"kind\":\"function\"},\"nativeType\":\"timestamptz\",\"nullable\":false},\"followerId\":{\"codecId\":\"pg/int4@1\",\"nativeType\":\"int4\",\"nullable\":false},\"followingId\":{\"codecId\":\"pg/int4@1\",\"nativeType\":\"int4\",\"nullable\":false},\"id\":{\"codecId\":\"pg/int4@1\",\"default\":{\"expression\":\"autoincrement()\",\"kind\":\"function\"},\"nativeType\":\"int4\",\"nullable\":false},\"updatedAt\":{\"codecId\":\"pg/timestamptz-string@1\",\"nativeType\":\"timestamptz\",\"nullable\":false}},\"foreignKeys\":[{\"source\":{\"columns\":[\"followerId\"],\"namespaceId\":\"public\",\"tableName\":\"Follow\"},\"target\":{\"columns\":[\"id\"],\"namespaceId\":\"public\",\"tableName\":\"User\"}},{\"source\":{\"columns\":[\"followingId\"],\"namespaceId\":\"public\",\"tableName\":\"Follow\"},\"target\":{\"columns\":[\"id\"],\"namespaceId\":\"public\",\"tableName\":\"User\"}}],\"indexes\":[{\"columns\":[\"followerId\"],\"name\":\"Follow_followerId_idx_2aa6c62d\",\"prefix\":\"Follow_followerId_idx\",\"unique\":false},{\"columns\":[\"followingId\"],\"name\":\"Follow_followingId_idx_1cf16645\",\"prefix\":\"Follow_followingId_idx\",\"unique\":false}],\"primaryKey\":{\"columns\":[\"id\"]},\"uniques\":[{\"columns\":[\"followerId\",\"followingId\"]}]},\"FriendRequest\":{\"columns\":{\"createdAt\":{\"codecId\":\"pg/timestamptz-string@1\",\"default\":{\"expression\":\"now()\",\"kind\":\"function\"},\"nativeType\":\"timestamptz\",\"nullable\":false},\"id\":{\"codecId\":\"pg/int4@1\",\"default\":{\"expression\":\"autoincrement()\",\"kind\":\"function\"},\"nativeType\":\"int4\",\"nullable\":false},\"receiverId\":{\"codecId\":\"pg/int4@1\",\"nativeType\":\"int4\",\"nullable\":false},\"senderId\":{\"codecId\":\"pg/int4@1\",\"nativeType\":\"int4\",\"nullable\":false},\"status\":{\"codecId\":\"pg/text@1\",\"default\":{\"kind\":\"literal\",\"value\":\"pending\"},\"nativeType\":\"text\",\"nullable\":false},\"updatedAt\":{\"codecId\":\"pg/timestamptz-string@1\",\"nativeType\":\"timestamptz\",\"nullable\":false}},\"foreignKeys\":[{\"source\":{\"columns\":[\"senderId\"],\"namespaceId\":\"public\",\"tableName\":\"FriendRequest\"},\"target\":{\"columns\":[\"id\"],\"namespaceId\":\"public\",\"tableName\":\"User\"}},{\"source\":{\"columns\":[\"receiverId\"],\"namespaceId\":\"public\",\"tableName\":\"FriendRequest\"},\"target\":{\"columns\":[\"id\"],\"namespaceId\":\"public\",\"tableName\":\"User\"}}],\"indexes\":[{\"columns\":[\"receiverId\"],\"name\":\"FriendRequest_receiverId_idx_fe124f44\",\"prefix\":\"FriendRequest_receiverId_idx\",\"unique\":false},{\"columns\":[\"senderId\"],\"name\":\"FriendRequest_senderId_idx_4689c490\",\"prefix\":\"FriendRequest_senderId_idx\",\"unique\":false}],\"primaryKey\":{\"columns\":[\"id\"]},\"uniques\":[]},\"Message\":{\"columns\":{\"chatId\":{\"codecId\":\"pg/int4@1\",\"nativeType\":\"int4\",\"nullable\":false},\"content\":{\"codecId\":\"pg/text@1\",\"nativeType\":\"text\",\"nullable\":false},\"createdAt\":{\"codecId\":\"pg/timestamptz-string@1\",\"default\":{\"expression\":\"now()\",\"kind\":\"function\"},\"nativeType\":\"timestamptz\",\"nullable\":false},\"id\":{\"codecId\":\"pg/int4@1\",\"default\":{\"expression\":\"autoincrement()\",\"kind\":\"function\"},\"nativeType\":\"int4\",\"nullable\":false},\"senderId\":{\"codecId\":\"pg/int4@1\",\"nativeType\":\"int4\",\"nullable\":false},\"updatedAt\":{\"codecId\":\"pg/timestamptz-string@1\",\"nativeType\":\"timestamptz\",\"nullable\":false}},\"foreignKeys\":[{\"source\":{\"columns\":[\"chatId\"],\"namespaceId\":\"public\",\"tableName\":\"Message\"},\"target\":{\"columns\":[\"id\"],\"namespaceId\":\"public\",\"tableName\":\"Chat\"}},{\"source\":{\"columns\":[\"senderId\"],\"namespaceId\":\"public\",\"tableName\":\"Message\"},\"target\":{\"columns\":[\"id\"],\"namespaceId\":\"public\",\"tableName\":\"User\"}}],\"indexes\":[{\"columns\":[\"chatId\"],\"name\":\"Message_chatId_idx_53965835\",\"prefix\":\"Message_chatId_idx\",\"unique\":false},{\"columns\":[\"senderId\"],\"name\":\"Message_senderId_idx_4689c490\",\"prefix\":\"Message_senderId_idx\",\"unique\":false}],\"primaryKey\":{\"columns\":[\"id\"]},\"uniques\":[]},\"Post\":{\"columns\":{\"authorId\":{\"codecId\":\"pg/int4@1\",\"nativeType\":\"int4\",\"nullable\":false},\"content\":{\"codecId\":\"pg/text@1\",\"nativeType\":\"text\",\"nullable\":true},\"createdAt\":{\"codecId\":\"pg/timestamptz-string@1\",\"default\":{\"expression\":\"now()\",\"kind\":\"function\"},\"nativeType\":\"timestamptz\",\"nullable\":false},\"id\":{\"codecId\":\"pg/int4@1\",\"default\":{\"expression\":\"autoincrement()\",\"kind\":\"function\"},\"nativeType\":\"int4\",\"nullable\":false},\"title\":{\"codecId\":\"pg/text@1\",\"nativeType\":\"text\",\"nullable\":false},\"updatedAt\":{\"codecId\":\"pg/timestamptz-string@1\",\"nativeType\":\"timestamptz\",\"nullable\":false}},\"foreignKeys\":[{\"source\":{\"columns\":[\"authorId\"],\"namespaceId\":\"public\",\"tableName\":\"Post\"},\"target\":{\"columns\":[\"id\"],\"namespaceId\":\"public\",\"tableName\":\"User\"}}],\"indexes\":[{\"columns\":[\"authorId\"],\"name\":\"Post_authorId_idx_e47547ed\",\"prefix\":\"Post_authorId_idx\",\"unique\":false}],\"primaryKey\":{\"columns\":[\"id\"]},\"uniques\":[]},\"User\":{\"checks\":[{\"expression\":\"array_position(\\\"skills\\\", NULL) IS NULL\",\"name\":\"User_skills_elem_not_null_79c19a4f\",\"prefix\":\"User_skills_elem_not_null\"}],\"columns\":{\"createdAt\":{\"codecId\":\"pg/timestamptz-string@1\",\"default\":{\"expression\":\"now()\",\"kind\":\"function\"},\"nativeType\":\"timestamptz\",\"nullable\":false},\"description\":{\"codecId\":\"pg/text@1\",\"nativeType\":\"text\",\"nullable\":true},\"email\":{\"codecId\":\"pg/text@1\",\"nativeType\":\"text\",\"nullable\":false},\"id\":{\"codecId\":\"pg/int4@1\",\"default\":{\"expression\":\"autoincrement()\",\"kind\":\"function\"},\"nativeType\":\"int4\",\"nullable\":false},\"name\":{\"codecId\":\"pg/text@1\",\"nativeType\":\"text\",\"nullable\":true},\"password\":{\"codecId\":\"pg/text@1\",\"nativeType\":\"text\",\"nullable\":true},\"selectedPlan\":{\"codecId\":\"pg/text@1\",\"nativeType\":\"text\",\"nullable\":true},\"skills\":{\"codecId\":\"pg/text@1\",\"default\":{\"kind\":\"literal\",\"value\":[]},\"many\":true,\"nativeType\":\"text\",\"nullable\":false},\"updatedAt\":{\"codecId\":\"pg/timestamptz-string@1\",\"nativeType\":\"timestamptz\",\"nullable\":false},\"username\":{\"codecId\":\"pg/text@1\",\"nativeType\":\"text\",\"nullable\":true},\"workspaceType\":{\"codecId\":\"pg/text@1\",\"nativeType\":\"text\",\"nullable\":true}},\"foreignKeys\":[],\"indexes\":[],\"primaryKey\":{\"columns\":[\"id\"]},\"uniques\":[{\"columns\":[\"email\"]},{\"columns\":[\"username\"]}]}},\"valueSet\":{\"CommunityRole\":{\"kind\":\"valueSet\",\"values\":[\"member\",\"moderator\",\"admin\",\"owner\"]}}},\"id\":\"public\",\"kind\":\"postgres-schema\"}},\"storageHash\":\"0292ca3c66f15da9a2713bd4b5ba4c17eec0bcd39c41ad1e379597400c40b46c\"}"),
	execution: {
		"executionHash": "9b5dbe1c6fae9e8aad2b35b4ce4cdc9ca6b64e6f6c8aad9af0ef3a889c6abd49",
		"mutations": { "defaults": [
			{
				"onCreate": {
					"id": "timestampNow",
					"kind": "generator"
				},
				"onUpdate": {
					"id": "timestampNow",
					"kind": "generator"
				},
				"ref": {
					"column": "updatedAt",
					"namespace": "public",
					"table": "Chat"
				}
			},
			{
				"onCreate": {
					"id": "timestampNow",
					"kind": "generator"
				},
				"onUpdate": {
					"id": "timestampNow",
					"kind": "generator"
				},
				"ref": {
					"column": "updatedAt",
					"namespace": "public",
					"table": "ChatParticipant"
				}
			},
			{
				"onCreate": {
					"id": "timestampNow",
					"kind": "generator"
				},
				"onUpdate": {
					"id": "timestampNow",
					"kind": "generator"
				},
				"ref": {
					"column": "updatedAt",
					"namespace": "public",
					"table": "Community"
				}
			},
			{
				"onCreate": {
					"id": "timestampNow",
					"kind": "generator"
				},
				"onUpdate": {
					"id": "timestampNow",
					"kind": "generator"
				},
				"ref": {
					"column": "updatedAt",
					"namespace": "public",
					"table": "CommunityMembership"
				}
			},
			{
				"onCreate": {
					"id": "timestampNow",
					"kind": "generator"
				},
				"onUpdate": {
					"id": "timestampNow",
					"kind": "generator"
				},
				"ref": {
					"column": "updatedAt",
					"namespace": "public",
					"table": "CommunityPost"
				}
			},
			{
				"onCreate": {
					"id": "timestampNow",
					"kind": "generator"
				},
				"onUpdate": {
					"id": "timestampNow",
					"kind": "generator"
				},
				"ref": {
					"column": "updatedAt",
					"namespace": "public",
					"table": "Follow"
				}
			},
			{
				"onCreate": {
					"id": "timestampNow",
					"kind": "generator"
				},
				"onUpdate": {
					"id": "timestampNow",
					"kind": "generator"
				},
				"ref": {
					"column": "updatedAt",
					"namespace": "public",
					"table": "FriendRequest"
				}
			},
			{
				"onCreate": {
					"id": "timestampNow",
					"kind": "generator"
				},
				"onUpdate": {
					"id": "timestampNow",
					"kind": "generator"
				},
				"ref": {
					"column": "updatedAt",
					"namespace": "public",
					"table": "Message"
				}
			},
			{
				"onCreate": {
					"id": "timestampNow",
					"kind": "generator"
				},
				"onUpdate": {
					"id": "timestampNow",
					"kind": "generator"
				},
				"ref": {
					"column": "updatedAt",
					"namespace": "public",
					"table": "Post"
				}
			},
			{
				"onCreate": {
					"id": "timestampNow",
					"kind": "generator"
				},
				"onUpdate": {
					"id": "timestampNow",
					"kind": "generator"
				},
				"ref": {
					"column": "updatedAt",
					"namespace": "public",
					"table": "User"
				}
			}
		] }
	},
	capabilities: {
		"postgres": {
			"distinctOn": true,
			"jsonAgg": true,
			"lateral": true,
			"limit": true,
			"orderBy": true,
			"returning": true
		},
		"sql": {
			"checkConstraint": true,
			"defaultInInsert": true,
			"enums": true,
			"insertOnConflictSkip": true,
			"insertOnConflictWithoutTarget": true,
			"lateral": true,
			"returning": true,
			"scalarList": true
		}
	},
	extensions: {},
	meta: {},
	_generated: {
		"warning": "⚠️  GENERATED FILE - DO NOT EDIT",
		"message": "This file is automatically generated by \"prisma contract emit\".",
		"regenerate": "To regenerate, run: prisma contract emit"
	}
};
//#endregion
//#region prisma/composer.ts
var appContract = dataContract(contract_default);
//#endregion
//#region service.ts
var service_default = compute({
	name: "app",
	deps: { database: postgres(appContract) },
	build: node({
		module: import.meta.url,
		dir: "./build",
		entry: "index.js"
	})
});
//#endregion
//#region src/lib/server/db.ts
function loadComposerDatabase() {
	try {
		return service_default.load().database.client;
	} catch {
		return;
	}
}
function getDatabaseUrl() {
	const configuredUrl = process.env.DATABASE_URL?.trim();
	if (!configuredUrl) throw new Error("DATABASE_URL is not set. Create Feed/.env with DATABASE_URL=\"postgresql://USER:PASSWORD@HOST:5432/DATABASE?schema=public\".");
	const url = configuredUrl.length >= 2 && configuredUrl[0] === configuredUrl.at(-1) && (configuredUrl[0] === "'" || configuredUrl[0] === "\"") ? configuredUrl.slice(1, -1) : configuredUrl;
	let parsed;
	try {
		parsed = new URL(url);
	} catch {
		throw new Error("Invalid DATABASE_URL. Use a PostgreSQL URL such as postgresql://USER:PASSWORD@HOST:5432/DATABASE?schema=public.");
	}
	if (!["postgres:", "postgresql:"].includes(parsed.protocol) || !parsed.hostname || parsed.pathname.length <= 1) throw new Error("Invalid DATABASE_URL. It must use the postgres:// or postgresql:// scheme and include a host and database name.");
	return parsed.href;
}
var composerDatabase = loadComposerDatabase();
var databaseUrl = composerDatabase ? void 0 : getDatabaseUrl();
var db = composerDatabase ?? (databaseUrl ? postgres$1({
	contractJson: contract_default,
	url: databaseUrl
}) : postgres$1({ contractJson: contract_default }));
var connection;
function connectDatabase() {
	connection ??= db.connect().then(() => void 0).catch((error) => {
		connection = void 0;
		throw error;
	});
	return connection;
}

export { connectDatabase as c, db as d };
//# sourceMappingURL=db.js-D5dFr2LK.js.map
