
// this file is generated — do not edit it


declare module "svelte/elements" {
	export interface HTMLAttributes<T> {
		'data-sveltekit-keepfocus'?: true | '' | 'off' | undefined | null;
		'data-sveltekit-noscroll'?: true | '' | 'off' | undefined | null;
		'data-sveltekit-preload-code'?:
			| true
			| ''
			| 'eager'
			| 'viewport'
			| 'hover'
			| 'tap'
			| 'off'
			| undefined
			| null;
		'data-sveltekit-preload-data'?: true | '' | 'hover' | 'tap' | 'off' | undefined | null;
		'data-sveltekit-reload'?: true | '' | 'off' | undefined | null;
		'data-sveltekit-replacestate'?: true | '' | 'off' | undefined | null;
	}
}

export {};


declare module "$app/types" {
	type MatcherParam<M> = M extends (param : string) => param is (infer U extends string) ? U : string;

	export interface AppTypes {
		RouteId(): "/" | "/Auth" | "/GitIgnoresTheseBitches" | "/GitIgnoresTheseBitches/PostPlayGround" | "/GitIgnoresTheseBitches/PostPlayGround/PostCardTemplate" | "/GitIgnoresTheseBitches/ToBeRenamed" | "/add-post" | "/log-in" | "/logout" | "/sign-in" | "/sign-up" | "/ws" | "/ws/health" | "/[id]" | "/[id]/UserProfile" | "/[id]/UserProfile/components_Profile" | "/[id]/UserProfile/components_Profile/Communities" | "/[id]/UserProfile/components_Profile/Friends" | "/[id]/UserProfile/components_Profile/Profile" | "/[id]/UserProfile/components_Profile/Requests" | "/[id]/UserProfile/components_Profile/Requests/RequestCard" | "/[id]/main" | "/[id]/main/components" | "/[id]/main/[chatId]" | "/[id]/main/[chatId]/messages";
		RouteParams(): {
			"/[id]": { id: string };
			"/[id]/UserProfile": { id: string };
			"/[id]/UserProfile/components_Profile": { id: string };
			"/[id]/UserProfile/components_Profile/Communities": { id: string };
			"/[id]/UserProfile/components_Profile/Friends": { id: string };
			"/[id]/UserProfile/components_Profile/Profile": { id: string };
			"/[id]/UserProfile/components_Profile/Requests": { id: string };
			"/[id]/UserProfile/components_Profile/Requests/RequestCard": { id: string };
			"/[id]/main": { id: string };
			"/[id]/main/components": { id: string };
			"/[id]/main/[chatId]": { id: string; chatId: string };
			"/[id]/main/[chatId]/messages": { id: string; chatId: string }
		};
		LayoutParams(): {
			"/": { id?: string | undefined; chatId?: string | undefined };
			"/Auth": Record<string, never>;
			"/GitIgnoresTheseBitches": Record<string, never>;
			"/GitIgnoresTheseBitches/PostPlayGround": Record<string, never>;
			"/GitIgnoresTheseBitches/PostPlayGround/PostCardTemplate": Record<string, never>;
			"/GitIgnoresTheseBitches/ToBeRenamed": Record<string, never>;
			"/add-post": Record<string, never>;
			"/log-in": Record<string, never>;
			"/logout": Record<string, never>;
			"/sign-in": Record<string, never>;
			"/sign-up": Record<string, never>;
			"/ws": Record<string, never>;
			"/ws/health": Record<string, never>;
			"/[id]": { id: string; chatId?: string | undefined };
			"/[id]/UserProfile": { id: string };
			"/[id]/UserProfile/components_Profile": { id: string };
			"/[id]/UserProfile/components_Profile/Communities": { id: string };
			"/[id]/UserProfile/components_Profile/Friends": { id: string };
			"/[id]/UserProfile/components_Profile/Profile": { id: string };
			"/[id]/UserProfile/components_Profile/Requests": { id: string };
			"/[id]/UserProfile/components_Profile/Requests/RequestCard": { id: string };
			"/[id]/main": { id: string; chatId?: string | undefined };
			"/[id]/main/components": { id: string };
			"/[id]/main/[chatId]": { id: string; chatId: string };
			"/[id]/main/[chatId]/messages": { id: string; chatId: string }
		};
		Pathname(): "/" | "/Auth" | "/GitIgnoresTheseBitches/PostPlayGround" | "/GitIgnoresTheseBitches/PostPlayGround/PostCardTemplate" | "/add-post" | "/log-in" | "/logout" | "/sign-in" | "/sign-up" | "/ws/health" | `/${string}` & {} | `/${string}/UserProfile` & {} | `/${string}/UserProfile/components_Profile/Communities` & {} | `/${string}/UserProfile/components_Profile/Friends` & {} | `/${string}/UserProfile/components_Profile/Profile` & {} | `/${string}/UserProfile/components_Profile/Requests` & {} | `/${string}/main` & {} | `/${string}/main/${string}` & {} | `/${string}/main/${string}/messages` & {};
		ResolvedPathname(): `${"" | `/${string}`}${ReturnType<AppTypes['Pathname']>}`;
		Asset(): "/robots.txt" | string & {};
	}
}