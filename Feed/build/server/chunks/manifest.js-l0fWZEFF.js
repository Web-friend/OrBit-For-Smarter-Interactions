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
		client: {start:"_app/immutable/entry/start.C15F2HlL.js",app:"_app/immutable/entry/app.Dix-3nXT.js",imports:["_app/immutable/entry/start.C15F2HlL.js","_app/immutable/chunks/DmaVaCgk.js","_app/immutable/chunks/DyK4P826.js","_app/immutable/entry/app.Dix-3nXT.js","_app/immutable/chunks/DyK4P826.js","_app/immutable/chunks/xihTtKlq.js"],stylesheets:[],fonts:[],uses_env_dynamic_public:false},
		nodes: [
			__memo(() => import('./nodes/0.js-lNvR_esz.js')),
			__memo(() => import('./nodes/1.js-2Ta8-RPo.js')),
			__memo(() => import('./nodes/2.js-CTujQFc8.js')),
			__memo(() => import('./nodes/3.js-Cu7AfVwg.js')),
			__memo(() => import('./nodes/4.js-B5R3V_Hf.js')),
			__memo(() => import('./nodes/5.js-DstW_FDl.js')),
			__memo(() => import('./nodes/6.js-Dkt-LW-X.js')),
			__memo(() => import('./nodes/7.js-D9vaccj3.js')),
			__memo(() => import('./nodes/8.js-CJwiEYUg.js')),
			__memo(() => import('./nodes/9.js-DB8L3vb1.js')),
			__memo(() => import('./nodes/10.js-DaBJyvgU.js')),
			__memo(() => import('./nodes/11.js-Ep7ErXsI.js')),
			__memo(() => import('./nodes/12.js-CdEpOw4j.js')),
			__memo(() => import('./nodes/13.js-CeUwfoNp.js')),
			__memo(() => import('./nodes/14.js-C7e7dPz0.js'))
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
				page: { layouts: [0,], errors: [1,], leaf: 11 },
				endpoint: null
			},
			{
				id: "/GitIgnoresTheseBitches/PostPlayGround/PostCardTemplate",
				pattern: /^\/GitIgnoresTheseBitches\/PostPlayGround\/PostCardTemplate\/?$/,
				params: [],
				page: { layouts: [0,], errors: [1,], leaf: 12 },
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
				endpoint: __memo(() => import('./entries/endpoints/logout/_server.ts.js-D_ioKmUZ.js'))
			},
			{
				id: "/sign-in",
				pattern: /^\/sign-in\/?$/,
				params: [],
				page: { layouts: [0,], errors: [1,], leaf: 14 },
				endpoint: null
			},
			{
				id: "/sign-up",
				pattern: /^\/sign-up\/?$/,
				params: [],
				page: { layouts: [0,], errors: [1,], leaf: 13 },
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
				page: { layouts: [0,], errors: [1,], leaf: 6 },
				endpoint: null
			},
			{
				id: "/[id]/UserProfile/components_Profile/Communities",
				pattern: /^\/([^/]+?)\/UserProfile\/components_Profile\/Communities\/?$/,
				params: [{"name":"id","optional":false,"rest":false,"chained":false}],
				page: { layouts: [0,], errors: [1,], leaf: 7 },
				endpoint: null
			},
			{
				id: "/[id]/UserProfile/components_Profile/Friends",
				pattern: /^\/([^/]+?)\/UserProfile\/components_Profile\/Friends\/?$/,
				params: [{"name":"id","optional":false,"rest":false,"chained":false}],
				page: { layouts: [0,], errors: [1,], leaf: 9 },
				endpoint: null
			},
			{
				id: "/[id]/UserProfile/components_Profile/Profile",
				pattern: /^\/([^/]+?)\/UserProfile\/components_Profile\/Profile\/?$/,
				params: [{"name":"id","optional":false,"rest":false,"chained":false}],
				page: { layouts: [0,], errors: [1,], leaf: 10 },
				endpoint: null
			},
			{
				id: "/[id]/UserProfile/components_Profile/Requests",
				pattern: /^\/([^/]+?)\/UserProfile\/components_Profile\/Requests\/?$/,
				params: [{"name":"id","optional":false,"rest":false,"chained":false}],
				page: { layouts: [0,], errors: [1,], leaf: 8 },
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
//# sourceMappingURL=manifest.js-l0fWZEFF.js.map
