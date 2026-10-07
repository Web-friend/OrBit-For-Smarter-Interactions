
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
		RouteId(): "/" | "/Auth" | "/log-in" | "/logout" | "/sign-in" | "/sign-up" | "/[id]" | "/[id]/UserProfile" | "/[id]/UserProfile/components_Profile";
		RouteParams(): {
			"/[id]": { id: string };
			"/[id]/UserProfile": { id: string };
			"/[id]/UserProfile/components_Profile": { id: string }
		};
		LayoutParams(): {
			"/": { id?: string | undefined };
			"/Auth": Record<string, never>;
			"/log-in": Record<string, never>;
			"/logout": Record<string, never>;
			"/sign-in": Record<string, never>;
			"/sign-up": Record<string, never>;
			"/[id]": { id: string };
			"/[id]/UserProfile": { id: string };
			"/[id]/UserProfile/components_Profile": { id: string }
		};
		Pathname(): "/" | "/Auth" | "/log-in" | "/logout" | "/sign-in" | "/sign-up" | `/${string}` & {} | `/${string}/UserProfile` & {};
		ResolvedPathname(): `${"" | `/${string}`}${ReturnType<AppTypes['Pathname']>}`;
		Asset(): "/robots.txt" | string & {};
	}
}