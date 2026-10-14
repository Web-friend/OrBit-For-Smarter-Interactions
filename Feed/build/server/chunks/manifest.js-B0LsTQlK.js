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
		client: {start:"_app/immutable/entry/start.C_KJt5Cr.js",app:"_app/immutable/entry/app.BXJNmSyw.js",imports:["_app/immutable/entry/start.C_KJt5Cr.js","_app/immutable/chunks/BBe9E1oW.js","_app/immutable/chunks/BDmCLBm4.js","_app/immutable/entry/app.BXJNmSyw.js","_app/immutable/chunks/BDmCLBm4.js","_app/immutable/chunks/xihTtKlq.js"],stylesheets:[],fonts:[],uses_env_dynamic_public:false},
		nodes: [
			__memo(() => import('./nodes/0.js-tJF5UDcw.js')),
			__memo(() => import('./nodes/1.js-1Er_8UUa.js')),
			__memo(() => import('./nodes/2.js-Bxn22dP5.js')),
			__memo(() => import('./nodes/3.js-Cu7AfVwg.js')),
			__memo(() => import('./nodes/4.js-DgfsYDBN.js')),
			__memo(() => import('./nodes/5.js-CadSLNhN.js')),
			__memo(() => import('./nodes/6.js-Ct341znm.js')),
			__memo(() => import('./nodes/7.js-hnkmfgaG.js')),
			__memo(() => import('./nodes/8.js-DdF1fDNu.js')),
			__memo(() => import('./nodes/9.js-BeYDyzC6.js')),
			__memo(() => import('./nodes/10.js-ndCojuw1.js')),
			__memo(() => import('./nodes/11.js-BH017SYc.js')),
			__memo(() => import('./nodes/12.js-BIJ6GXFd.js')),
			__memo(() => import('./nodes/13.js-CChFUy63.js')),
			__memo(() => import('./nodes/14.js-M5dx7B2j.js')),
			__memo(() => import('./nodes/15.js-BteFb9U8.js')),
			__memo(() => import('./nodes/16.js-D36Jd3qt.js'))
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
				page: { layouts: [0,], errors: [1,], leaf: 13 },
				endpoint: null
			},
			{
				id: "/GitIgnoresTheseBitches/PostPlayGround/PostCardTemplate",
				pattern: /^\/GitIgnoresTheseBitches\/PostPlayGround\/PostCardTemplate\/?$/,
				params: [],
				page: { layouts: [0,], errors: [1,], leaf: 14 },
				endpoint: null
			},
			{
				id: "/add-post",
				pattern: /^\/add-post\/?$/,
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
				page: { layouts: [0,], errors: [1,], leaf: 16 },
				endpoint: null
			},
			{
				id: "/sign-up",
				pattern: /^\/sign-up\/?$/,
				params: [],
				page: { layouts: [0,], errors: [1,], leaf: 15 },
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
				id: "/[id]/UserProfile/components_Profile/Add-Button",
				pattern: /^\/([^/]+?)\/UserProfile\/components_Profile\/Add-Button\/?$/,
				params: [{"name":"id","optional":false,"rest":false,"chained":false}],
				page: { layouts: [0,], errors: [1,], leaf: 11 },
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
//# sourceMappingURL=manifest.js-B0LsTQlK.js.map
