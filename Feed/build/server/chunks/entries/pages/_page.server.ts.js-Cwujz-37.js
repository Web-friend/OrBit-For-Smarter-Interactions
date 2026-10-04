import postgres from '@prisma/orm-postgres/runtime';
import 'temporal-polyfill/global';
import node from '@prisma/composer/node';
import { compute } from '@prisma/composer-prisma-cloud';
import { postgres as postgres$1, dataContract } from '@prisma/composer-prisma-cloud/orm';

var contract_default = {
	schemaVersion: "1",
	targetFamily: "sql",
	target: "postgres",
	profileHash: "3916f444a8a17ad749191acf9e08dad97d1a327b88c2f1d45d12f240296aa8b2",
	roots: {
		"Post": {
			"model": "Post",
			"namespace": "public"
		},
		"User": {
			"model": "User",
			"namespace": "public"
		}
	},
	domain: { "namespaces": { "public": { "models": {
		"Post": {
			"fields": {
				"authorId": {
					"nullable": false,
					"type": {
						"codecId": "pg/int4@1",
						"kind": "scalar"
					}
				},
				"content": {
					"nullable": true,
					"type": {
						"codecId": "pg/text@1",
						"kind": "scalar"
					}
				},
				"createdAt": {
					"nullable": false,
					"type": {
						"codecId": "pg/timestamptz-string@1",
						"kind": "scalar"
					}
				},
				"id": {
					"nullable": false,
					"type": {
						"codecId": "pg/int4@1",
						"kind": "scalar"
					}
				},
				"title": {
					"nullable": false,
					"type": {
						"codecId": "pg/text@1",
						"kind": "scalar"
					}
				},
				"updatedAt": {
					"nullable": false,
					"type": {
						"codecId": "pg/timestamptz-string@1",
						"kind": "scalar"
					}
				}
			},
			"relations": { "author": {
				"cardinality": "N:1",
				"nullable": false,
				"on": {
					"localFields": ["authorId"],
					"targetFields": ["id"]
				},
				"to": {
					"model": "User",
					"namespace": "public"
				}
			} },
			"storage": {
				"fields": {
					"authorId": { "column": "authorId" },
					"content": { "column": "content" },
					"createdAt": { "column": "createdAt" },
					"id": { "column": "id" },
					"title": { "column": "title" },
					"updatedAt": { "column": "updatedAt" }
				},
				"namespaceId": "public",
				"table": "Post"
			}
		},
		"User": {
			"fields": {
				"createdAt": {
					"nullable": false,
					"type": {
						"codecId": "pg/timestamptz-string@1",
						"kind": "scalar"
					}
				},
				"email": {
					"nullable": false,
					"type": {
						"codecId": "pg/text@1",
						"kind": "scalar"
					}
				},
				"id": {
					"nullable": false,
					"type": {
						"codecId": "pg/int4@1",
						"kind": "scalar"
					}
				},
				"name": {
					"nullable": true,
					"type": {
						"codecId": "pg/text@1",
						"kind": "scalar"
					}
				},
				"updatedAt": {
					"nullable": false,
					"type": {
						"codecId": "pg/timestamptz-string@1",
						"kind": "scalar"
					}
				},
				"username": {
					"nullable": true,
					"type": {
						"codecId": "pg/text@1",
						"kind": "scalar"
					}
				}
			},
			"relations": { "posts": {
				"cardinality": "1:N",
				"on": {
					"localFields": ["id"],
					"targetFields": ["authorId"]
				},
				"to": {
					"model": "Post",
					"namespace": "public"
				}
			} },
			"storage": {
				"fields": {
					"createdAt": { "column": "createdAt" },
					"email": { "column": "email" },
					"id": { "column": "id" },
					"name": { "column": "name" },
					"updatedAt": { "column": "updatedAt" },
					"username": { "column": "username" }
				},
				"namespaceId": "public",
				"table": "User"
			}
		}
	} } } },
	storage: {
		"namespaces": { "public": {
			"entries": { "table": {
				"Post": {
					"columns": {
						"authorId": {
							"codecId": "pg/int4@1",
							"nativeType": "int4",
							"nullable": false
						},
						"content": {
							"codecId": "pg/text@1",
							"nativeType": "text",
							"nullable": true
						},
						"createdAt": {
							"codecId": "pg/timestamptz-string@1",
							"default": {
								"expression": "now()",
								"kind": "function"
							},
							"nativeType": "timestamptz",
							"nullable": false
						},
						"id": {
							"codecId": "pg/int4@1",
							"default": {
								"expression": "autoincrement()",
								"kind": "function"
							},
							"nativeType": "int4",
							"nullable": false
						},
						"title": {
							"codecId": "pg/text@1",
							"nativeType": "text",
							"nullable": false
						},
						"updatedAt": {
							"codecId": "pg/timestamptz-string@1",
							"nativeType": "timestamptz",
							"nullable": false
						}
					},
					"foreignKeys": [{
						"source": {
							"columns": ["authorId"],
							"namespaceId": "public",
							"tableName": "Post"
						},
						"target": {
							"columns": ["id"],
							"namespaceId": "public",
							"tableName": "User"
						}
					}],
					"indexes": [{
						"columns": ["authorId"],
						"name": "Post_authorId_idx_e47547ed",
						"prefix": "Post_authorId_idx",
						"unique": false
					}],
					"primaryKey": { "columns": ["id"] },
					"uniques": []
				},
				"User": {
					"columns": {
						"createdAt": {
							"codecId": "pg/timestamptz-string@1",
							"default": {
								"expression": "now()",
								"kind": "function"
							},
							"nativeType": "timestamptz",
							"nullable": false
						},
						"email": {
							"codecId": "pg/text@1",
							"nativeType": "text",
							"nullable": false
						},
						"id": {
							"codecId": "pg/int4@1",
							"default": {
								"expression": "autoincrement()",
								"kind": "function"
							},
							"nativeType": "int4",
							"nullable": false
						},
						"name": {
							"codecId": "pg/text@1",
							"nativeType": "text",
							"nullable": true
						},
						"updatedAt": {
							"codecId": "pg/timestamptz-string@1",
							"nativeType": "timestamptz",
							"nullable": false
						},
						"username": {
							"codecId": "pg/text@1",
							"nativeType": "text",
							"nullable": true
						}
					},
					"foreignKeys": [],
					"indexes": [],
					"primaryKey": { "columns": ["id"] },
					"uniques": [{ "columns": ["email"] }]
				}
			} },
			"id": "public",
			"kind": "postgres-schema"
		} },
		"storageHash": "91e7f9f035806fa2789a4d726ef7724cad434fd6b00014d47ebf12d6e6bb784e"
	},
	execution: {
		"executionHash": "796fa270d853489edb1c3e0d332d596412292127a259b856b495a498c752882a",
		"mutations": { "defaults": [{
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
		}, {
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
		}] }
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
//#region src/prisma/composer.ts
var appContract = dataContract(contract_default);
//#endregion
//#region service.ts
var service_default = compute({
	name: "app",
	deps: { database: postgres$1(appContract) },
	build: node({
		module: import.meta.url,
		dir: "./build",
		entry: "index.js"
	})
});
//#endregion
//#region src/prisma/db.ts
function loadComposerDatabase() {
	try {
		return service_default.load().database.client;
	} catch {
		return;
	}
}
var db = loadComposerDatabase() ?? (process.env.DATABASE_URL ? postgres({
	contractJson: contract_default,
	url: process.env.DATABASE_URL
}) : postgres({ contractJson: contract_default }));
var connection;
function connectDatabase() {
	connection ??= db.connect().then(() => void 0).catch((error) => {
		connection = void 0;
		throw error;
	});
	return connection;
}
//#endregion
//#region src/prisma/seed.ts
var users = [
	{
		email: "alice@prisma.io",
		username: "alice",
		name: "Alice"
	},
	{
		email: "bob@prisma.io",
		username: "bob",
		name: "Bob"
	},
	{
		email: "carol@prisma.io",
		username: "carol",
		name: "Carol"
	}
];
var pendingSeed;
async function runSeed() {
	await connectDatabase();
	for (const user of users) await db.orm.public.User.upsert({
		create: user,
		update: {},
		conflictOn: { email: user.email }
	});
}
function seed() {
	pendingSeed ??= runSeed().catch((error) => {
		pendingSeed = void 0;
		throw error;
	});
	return pendingSeed;
}
//#endregion
//#region src/prisma/users.ts
async function listUsers(limit = 10) {
	await seed();
	return (await db.orm.public.User.select("id", "email", "username", "name", "createdAt").limit(limit).all()).map((user) => ({
		id: String(user.id),
		email: user.email,
		username: user.username ?? null,
		name: user.name ?? null,
		createdAt: user.createdAt
	}));
}
//#endregion
//#region src/routes/+page.server.ts
var load = async () => {
	return { users: await listUsers(10).then((rows) => rows.map((user) => ({
		...user,
		createdAt: user.createdAt ?? null
	}))).catch(() => void 0) };
};

var _page_server_ts = /*#__PURE__*/Object.freeze({
	__proto__: null,
	load: load
});

export { _page_server_ts as _ };
//# sourceMappingURL=_page.server.ts.js-Cwujz-37.js.map
