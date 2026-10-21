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
		client: {start:"_app/immutable/entry/start.BSSuH1MS.js",app:"_app/immutable/entry/app.BtstE4JA.js",imports:["_app/immutable/entry/start.BSSuH1MS.js","_app/immutable/chunks/X_LyYIr-.js","_app/immutable/chunks/D4s2Q_uZ.js","_app/immutable/entry/app.BtstE4JA.js","_app/immutable/chunks/D4s2Q_uZ.js","_app/immutable/chunks/xihTtKlq.js"],stylesheets:[],fonts:[],uses_env_dynamic_public:false},
		nodes: [
			__memo(() => import('./nodes/0.js-BrhTE27s.js')),
			__memo(() => import('./nodes/1.js-CBvTYimb.js')),
			__memo(() => import('./nodes/2.js-Co-K2Yoz.js')),
			__memo(() => import('./nodes/3.js-Cu7AfVwg.js')),
			__memo(() => import('./nodes/4.js-CZ5Il_Qs.js')),
			__memo(() => import('./nodes/5.js-BW6-yC6G.js')),
			__memo(() => import('./nodes/6.js-CqAALwgd.js')),
			__memo(() => import('./nodes/7.js-BRmnP6oZ.js')),
			__memo(() => import('./nodes/8.js-CvlOtMJg.js')),
			__memo(() => import('./nodes/9.js-B4njYAiD.js')),
			__memo(() => import('./nodes/10.js-DFr9_CC9.js')),
			__memo(() => import('./nodes/11.js-CGNR7WsQ.js')),
			__memo(() => import('./nodes/12.js-D43P8I6s.js')),
			__memo(() => import('./nodes/13.js-DTIzUR1y.js')),
			__memo(() => import('./nodes/14.js-CoB6WzaZ.js')),
			__memo(() => import('./nodes/15.js-C8sa1ldu.js')),
			__memo(() => import('./nodes/16.js-CA3iOkXe.js')),
			__memo(() => import('./nodes/17.js-CNaI1Xsf.js'))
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
				endpoint: __memo(() => import('./entries/endpoints/logout/_server.ts.js-D5AXtE9d.js'))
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
//# sourceMappingURL=manifest.js-C-gfXlyh.js.map
