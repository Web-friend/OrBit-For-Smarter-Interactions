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
				"description": {
					"nullable": true,
					"type": {
						"codecId": "pg/text@1",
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
				"password": {
					"nullable": true,
					"type": {
						"codecId": "pg/text@1",
						"kind": "scalar"
					}
				},
				"selectedPlan": {
					"nullable": true,
					"type": {
						"codecId": "pg/text@1",
						"kind": "scalar"
					}
				},
				"skills": {
					"many": true,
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
				},
				"username": {
					"nullable": true,
					"type": {
						"codecId": "pg/text@1",
						"kind": "scalar"
					}
				},
				"workspaceType": {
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
					"description": { "column": "description" },
					"email": { "column": "email" },
					"id": { "column": "id" },
					"name": { "column": "name" },
					"password": { "column": "password" },
					"selectedPlan": { "column": "selectedPlan" },
					"skills": { "column": "skills" },
					"updatedAt": { "column": "updatedAt" },
					"username": { "column": "username" },
					"workspaceType": { "column": "workspaceType" }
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
					"checks": [{
						"expression": "array_position(\"skills\", NULL) IS NULL",
						"name": "User_skills_elem_not_null_79c19a4f",
						"prefix": "User_skills_elem_not_null"
					}],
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
						"description": {
							"codecId": "pg/text@1",
							"nativeType": "text",
							"nullable": true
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
						"password": {
							"codecId": "pg/text@1",
							"nativeType": "text",
							"nullable": true
						},
						"selectedPlan": {
							"codecId": "pg/text@1",
							"nativeType": "text",
							"nullable": true
						},
						"skills": {
							"codecId": "pg/text@1",
							"default": {
								"kind": "literal",
								"value": []
							},
							"many": true,
							"nativeType": "text",
							"nullable": false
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
						},
						"workspaceType": {
							"codecId": "pg/text@1",
							"nativeType": "text",
							"nullable": true
						}
					},
					"foreignKeys": [],
					"indexes": [],
					"primaryKey": { "columns": ["id"] },
					"uniques": [{ "columns": ["email"] }, { "columns": ["username"] }]
				}
			} },
			"id": "public",
			"kind": "postgres-schema"
		} },
		"storageHash": "01c21bffef1f8cb1b5c982032224b05bc5e62506a6f05c5461e4aa5706641acb"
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
//#region prisma/composer.ts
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
var db = composerDatabase ?? (databaseUrl ? postgres({
	contractJson: contract_default,
	url: databaseUrl
}) : postgres({ contractJson: contract_default }));
var connection;
function connectDatabase() {
	connection ??= db.connect().then(() => void 0).catch((error) => {
		connection = void 0;
		throw error;
	});
	return connection;
}

export { connectDatabase as c, db as d };
//# sourceMappingURL=db.js-C33qkQGc.js.map
