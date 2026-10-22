const manifest = (() => {
function __memo(fn) {
	let value;
	return () => value ??= (value = fn());
}

return {
	appDir: "_app",
	appPath: "_app",
	assets: new Set(["robots.txt"]),
	mimeTypes: {".txt":"text/plain"},
	_: {
		client: {start:"_app/immutable/entry/start.Bw7FdSRS.js",app:"_app/immutable/entry/app.BSsbiju6.js",imports:["_app/immutable/entry/start.Bw7FdSRS.js","_app/immutable/chunks/CiJ61-ae.js","_app/immutable/chunks/D4s2Q_uZ.js","_app/immutable/entry/app.BSsbiju6.js","_app/immutable/chunks/D4s2Q_uZ.js","_app/immutable/chunks/xihTtKlq.js"],stylesheets:[],fonts:[],uses_env_dynamic_public:false},
		nodes: [
			__memo(() => import('./nodes/0.js-COSbPuIx.js')),
			__memo(() => import('./nodes/1.js-CInCf8Q0.js')),
			__memo(() => import('./nodes/2.js-CWqP7MuN.js')),
			__memo(() => import('./nodes/3.js-Cu7AfVwg.js')),
			__memo(() => import('./nodes/4.js-DoJ_u-mP.js')),
			__memo(() => import('./nodes/5.js-Bqm8TEwI.js')),
			__memo(() => import('./nodes/6.js-C1fiSmLj.js')),
			__memo(() => import('./nodes/7.js-BJUzdwzH.js')),
			__memo(() => import('./nodes/8.js-feR5mkLa.js')),
			__memo(() => import('./nodes/9.js-DfkXAZeK.js')),
			__memo(() => import('./nodes/10.js-B9ebrBzj.js')),
			__memo(() => import('./nodes/11.js-CEcOZtQK.js')),
			__memo(() => import('./nodes/12.js-CLRzOQ1e.js')),
			__memo(() => import('./nodes/13.js-1iTkalQ0.js')),
			__memo(() => import('./nodes/14.js-3O8D-gO-.js')),
			__memo(() => import('./nodes/15.js-CzJ8l1z5.js')),
			__memo(() => import('./nodes/16.js-CPkgDTGM.js')),
			__memo(() => import('./nodes/17.js-C6DaU6Ea.js'))
		],
		remotes: {
			
		},
		routes: [
			{
				id: "/",
				pattern: /^\/$/,
				params: [],
				page: { layouts: [0,], errors: [1,], leaf: 2 },
				endpoint: null
			},
			{
				id: "/Auth",
				pattern: /^\/Auth\/?$/,
				params: [],
				page: { layouts: [0,], errors: [1,], leaf: 4 },
				endpoint: null
			},
			{
				id: "/GitIgnoresTheseBitches/PostPlayGround",
				pattern: /^\/GitIgnoresTheseBitches\/PostPlayGround\/?$/,
				params: [],
				page: { layouts: [0,], errors: [1,], leaf: 14 },
				endpoint: null
			},
			{
				id: "/GitIgnoresTheseBitches/PostPlayGround/PostCardTemplate",
				pattern: /^\/GitIgnoresTheseBitches\/PostPlayGround\/PostCardTemplate\/?$/,
				params: [],
				page: { layouts: [0,], errors: [1,], leaf: 15 },
				endpoint: null
			},
			{
				id: "/add-post",
				pattern: /^\/add-post\/?$/,
				params: [],
				page: { layouts: [0,], errors: [1,], leaf: 13 },
				endpoint: null
			},
			{
				id: "/log-in",
				pattern: /^\/log-in\/?$/,
				params: [],
				page: { layouts: [0,], errors: [1,], leaf: 3 },
				endpoint: null
			},
			{
				id: "/logout",
				pattern: /^\/logout\/?$/,
				params: [],
				page: null,
				endpoint: __memo(() => import('./entries/endpoints/logout/_server.ts.js-CjvtMK6M.js'))
			},
			{
				id: "/sign-in",
				pattern: /^\/sign-in\/?$/,
				params: [],
				page: { layouts: [0,], errors: [1,], leaf: 17 },
				endpoint: null
			},
			{
				id: "/sign-up",
				pattern: /^\/sign-up\/?$/,
				params: [],
				page: { layouts: [0,], errors: [1,], leaf: 16 },
				endpoint: null
			},
			{
				id: "/[id]",
				pattern: /^\/([^/]+?)\/?$/,
				params: [{"name":"id","optional":false,"rest":false,"chained":false}],
				page: { layouts: [0,], errors: [1,], leaf: 5 },
				endpoint: null
			},
			{
				id: "/[id]/UserProfile",
				pattern: /^\/([^/]+?)\/UserProfile\/?$/,
				params: [{"name":"id","optional":false,"rest":false,"chained":false}],
				page: { layouts: [0,], errors: [1,], leaf: 8 },
				endpoint: null
			},
			{
				id: "/[id]/UserProfile/components_Profile/Communities",
				pattern: /^\/([^/]+?)\/UserProfile\/components_Profile\/Communities\/?$/,
				params: [{"name":"id","optional":false,"rest":false,"chained":false}],
				page: { layouts: [0,], errors: [1,], leaf: 9 },
				endpoint: null
			},
			{
				id: "/[id]/UserProfile/components_Profile/Friends",
				pattern: /^\/([^/]+?)\/UserProfile\/components_Profile\/Friends\/?$/,
				params: [{"name":"id","optional":false,"rest":false,"chained":false}],
				page: { layouts: [0,], errors: [1,], leaf: 11 },
				endpoint: null
			},
			{
				id: "/[id]/UserProfile/components_Profile/Profile",
				pattern: /^\/([^/]+?)\/UserProfile\/components_Profile\/Profile\/?$/,
				params: [{"name":"id","optional":false,"rest":false,"chained":false}],
				page: { layouts: [0,], errors: [1,], leaf: 12 },
				endpoint: null
			},
			{
				id: "/[id]/UserProfile/components_Profile/Requests",
				pattern: /^\/([^/]+?)\/UserProfile\/components_Profile\/Requests\/?$/,
				params: [{"name":"id","optional":false,"rest":false,"chained":false}],
				page: { layouts: [0,], errors: [1,], leaf: 10 },
				endpoint: null
			},
			{
				id: "/[id]/main",
				pattern: /^\/([^/]+?)\/main\/?$/,
				params: [{"name":"id","optional":false,"rest":false,"chained":false}],
				page: { layouts: [0,], errors: [1,], leaf: 6 },
				endpoint: null
			},
			{
				id: "/[id]/main/[chatId]",
				pattern: /^\/([^/]+?)\/main\/([^/]+?)\/?$/,
				params: [{"name":"id","optional":false,"rest":false,"chained":false},{"name":"chatId","optional":false,"rest":false,"chained":false}],
				page: { layouts: [0,], errors: [1,], leaf: 7 },
				endpoint: null
			},
			{
				id: "/[id]/main/[chatId]/messages",
				pattern: /^\/([^/]+?)\/main\/([^/]+?)\/messages\/?$/,
				params: [{"name":"id","optional":false,"rest":false,"chained":false},{"name":"chatId","optional":false,"rest":false,"chained":false}],
				page: null,
				endpoint: __memo(() => import('./entries/endpoints/_id_/main/_chatId_/messages/_server.ts.js-Bx16L-NT.js'))
			}
		],
		prerendered_routes: new Set([]),
		matchers: async () => {
			
			return {  };
		},
		server_assets: {}
	}
}
})();

export { manifest as m };
//# sourceMappingURL=manifest.js-DiFTKXmE.js.map
