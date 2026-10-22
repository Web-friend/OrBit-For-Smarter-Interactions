
// this file is generated — do not edit it


/// <reference types="@sveltejs/kit" />

/**
 * This module provides access to environment variables that are injected _statically_ into your bundle at build time and are limited to _private_ access.
 * 
 * |         | Runtime                                                                    | Build time                                                               |
 * | ------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
 * | Private | [`$env/dynamic/private`](https://svelte.dev/docs/kit/$env-dynamic-private) | [`$env/static/private`](https://svelte.dev/docs/kit/$env-static-private) |
 * | Public  | [`$env/dynamic/public`](https://svelte.dev/docs/kit/$env-dynamic-public)   | [`$env/static/public`](https://svelte.dev/docs/kit/$env-static-public)   |
 * 
 * Static environment variables are [loaded by Vite](https://vitejs.dev/guide/env-and-mode.html#env-files) from `.env` files and `process.env` at build time and then statically injected into your bundle at build time, enabling optimisations like dead code elimination.
 * 
 * **_Private_ access:**
 * 
 * - This module cannot be imported into client-side code
 * - This module only includes variables that _do not_ begin with [`config.kit.env.publicPrefix`](https://svelte.dev/docs/kit/configuration#env) _and do_ start with [`config.kit.env.privatePrefix`](https://svelte.dev/docs/kit/configuration#env) (if configured)
 * 
 * For example, given the following build time environment:
 * 
 * ```env
 * ENVIRONMENT=production
 * PUBLIC_BASE_URL=http://site.com
 * ```
 * 
 * With the default `publicPrefix` and `privatePrefix`:
 * 
 * ```ts
 * import { ENVIRONMENT, PUBLIC_BASE_URL } from '$env/static/private';
 * 
 * console.log(ENVIRONMENT); // => "production"
 * console.log(PUBLIC_BASE_URL); // => throws error during build
 * ```
 * 
 * The above values will be the same _even if_ different values for `ENVIRONMENT` or `PUBLIC_BASE_URL` are set at runtime, as they are statically replaced in your code with their build time values.
 */
declare module '$env/static/private' {
	export const DATABASE_URL: string;
	export const SESSION_PASSWORD: string;
	export const VALKEY_URL: string;
	export const WAYLAND_DISPLAY: string;
	export const KITTY_PID: string;
	export const HYPRLAND_INSTANCE_SIGNATURE: string;
	export const LC_ADDRESS: string;
	export const HYPRLAND_CMD: string;
	export const HL_INITIAL_WORKSPACE_TOKEN: string;
	export const npm_command: string;
	export const MOZ_ENABLE_WAYLAND: string;
	export const HYPRCURSOR_SIZE: string;
	export const VIRTUAL_ENV_DISABLE_PROMPT: string;
	export const SVELTEKIT_FORK: string;
	export const TERM: string;
	export const XDG_RUNTIME_DIR: string;
	export const KITTY_PUBLIC_KEY: string;
	export const HYPRCURSOR_THEME: string;
	export const LC_IDENTIFICATION: string;
	export const USER: string;
	export const KITTY_INSTALLATION_DIR: string;
	export const LANG: string;
	export const LOGNAME: string;
	export const XCURSOR_SIZE: string;
	export const MANAGERPIDFDID: string;
	export const npm_node_execpath: string;
	export const BUN_INSTALL: string;
	export const VSSCRIPT_PATH: string;
	export const LC_TELEPHONE: string;
	export const INVOCATION_ID: string;
	export const ELECTRON_OZONE_PLATFORM_HINT: string;
	export const MANAGERPID: string;
	export const XDG_DATA_DIRS: string;
	export const _JAVA_AWT_WM_NONREPARENTING: string;
	export const HOME: string;
	export const XDG_VTNR: string;
	export const XDG_SEAT: string;
	export const DISPLAY: string;
	export const AI_AGENT: string;
	export const PWD: string;
	export const SHLVL: string;
	export const OPENCODE_TERMINAL: string;
	export const MANROFFOPT: string;
	export const COLORTERM: string;
	export const MAIL: string;
	export const PATH: string;
	export const XDG_BACKEND: string;
	export const MOTD_SHOWN: string;
	export const LC_MEASUREMENT: string;
	export const XDG_STATE_HOME: string;
	export const SYSTEMD_EXEC_PID: string;
	export const npm_config_user_agent: string;
	export const TERMINFO: string;
	export const LC_NUMERIC: string;
	export const npm_lifecycle_event: string;
	export const OLDPWD: string;
	export const XDG_MENU_PREFIX: string;
	export const OPENCODE: string;
	export const MANPAGER: string;
	export const QT_QPA_PLATFORMTHEME: string;
	export const OPENCODE_SESSION_ID: string;
	export const npm_config_local_prefix: string;
	export const npm_package_name: string;
	export const QT_QPA_PLATFORM: string;
	export const KITTY_WINDOW_ID: string;
	export const npm_package_json: string;
	export const XDG_CONFIG_DIRS: string;
	export const LC_MONETARY: string;
	export const XDG_SESSION_DESKTOP: string;
	export const NOTIFY_SOCKET: string;
	export const npm_package_version: string;
	export const LC_TIME: string;
	export const npm_execpath: string;
	export const XCURSOR_THEME: string;
	export const NODE_ENV: string;
	export const JOURNAL_STREAM: string;
	export const XDG_CURRENT_DESKTOP: string;
	export const DBUS_SESSION_BUS_ADDRESS: string;
	export const XDG_CACHE_HOME: string;
	export const LC_NAME: string;
	export const BROWSER: string;
	export const DEBUGINFOD_URLS: string;
	export const MEMORY_PRESSURE_WATCH: string;
	export const XDG_SESSION_ID: string;
	export const UWSM_FINALIZE_VARNAMES: string;
	export const XDG_DATA_HOME: string;
	export const MEMORY_PRESSURE_WRITE: string;
	export const npm_lifecycle_script: string;
	export const NODE: string;
	export const UWSM_WAIT_VARNAMES: string;
	export const XDG_SESSION_TYPE: string;
	export const LC_PAPER: string;
	export const _: string;
	export const SHELL: string;
	export const XDG_CONFIG_HOME: string;
	export const AGENT: string;
}

/**
 * This module provides access to environment variables that are injected _statically_ into your bundle at build time and are _publicly_ accessible.
 * 
 * |         | Runtime                                                                    | Build time                                                               |
 * | ------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
 * | Private | [`$env/dynamic/private`](https://svelte.dev/docs/kit/$env-dynamic-private) | [`$env/static/private`](https://svelte.dev/docs/kit/$env-static-private) |
 * | Public  | [`$env/dynamic/public`](https://svelte.dev/docs/kit/$env-dynamic-public)   | [`$env/static/public`](https://svelte.dev/docs/kit/$env-static-public)   |
 * 
 * Static environment variables are [loaded by Vite](https://vitejs.dev/guide/env-and-mode.html#env-files) from `.env` files and `process.env` at build time and then statically injected into your bundle at build time, enabling optimisations like dead code elimination.
 * 
 * **_Public_ access:**
 * 
 * - This module _can_ be imported into client-side code
 * - **Only** variables that begin with [`config.kit.env.publicPrefix`](https://svelte.dev/docs/kit/configuration#env) (which defaults to `PUBLIC_`) are included
 * 
 * For example, given the following build time environment:
 * 
 * ```env
 * ENVIRONMENT=production
 * PUBLIC_BASE_URL=http://site.com
 * ```
 * 
 * With the default `publicPrefix` and `privatePrefix`:
 * 
 * ```ts
 * import { ENVIRONMENT, PUBLIC_BASE_URL } from '$env/static/public';
 * 
 * console.log(ENVIRONMENT); // => throws error during build
 * console.log(PUBLIC_BASE_URL); // => "http://site.com"
 * ```
 * 
 * The above values will be the same _even if_ different values for `ENVIRONMENT` or `PUBLIC_BASE_URL` are set at runtime, as they are statically replaced in your code with their build time values.
 */
declare module '$env/static/public' {
	export const PUBLIC_SUPABASE_URL: string;
	export const PUBLIC_SUPABASE_PUBLISHABLE_KEY: string;
}

/**
 * This module provides access to environment variables set _dynamically_ at runtime and that are limited to _private_ access.
 * 
 * |         | Runtime                                                                    | Build time                                                               |
 * | ------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
 * | Private | [`$env/dynamic/private`](https://svelte.dev/docs/kit/$env-dynamic-private) | [`$env/static/private`](https://svelte.dev/docs/kit/$env-static-private) |
 * | Public  | [`$env/dynamic/public`](https://svelte.dev/docs/kit/$env-dynamic-public)   | [`$env/static/public`](https://svelte.dev/docs/kit/$env-static-public)   |
 * 
 * Dynamic environment variables are defined by the platform you're running on. For example if you're using [`adapter-node`](https://github.com/sveltejs/kit/tree/main/packages/adapter-node) (or running [`vite preview`](https://svelte.dev/docs/kit/cli)), this is equivalent to `process.env`.
 * 
 * **_Private_ access:**
 * 
 * - This module cannot be imported into client-side code
 * - This module includes variables that _do not_ begin with [`config.kit.env.publicPrefix`](https://svelte.dev/docs/kit/configuration#env) _and do_ start with [`config.kit.env.privatePrefix`](https://svelte.dev/docs/kit/configuration#env) (if configured)
 * 
 * > [!NOTE] In `dev`, `$env/dynamic` includes environment variables from `.env`. In `prod`, this behavior will depend on your adapter.
 * 
 * > [!NOTE] To get correct types, environment variables referenced in your code should be declared (for example in an `.env` file), even if they don't have a value until the app is deployed:
 * >
 * > ```env
 * > MY_FEATURE_FLAG=
 * > ```
 * >
 * > You can override `.env` values from the command line like so:
 * >
 * > ```sh
 * > MY_FEATURE_FLAG="enabled" npm run dev
 * > ```
 * 
 * For example, given the following runtime environment:
 * 
 * ```env
 * ENVIRONMENT=production
 * PUBLIC_BASE_URL=http://site.com
 * ```
 * 
 * With the default `publicPrefix` and `privatePrefix`:
 * 
 * ```ts
 * import { env } from '$env/dynamic/private';
 * 
 * console.log(env.ENVIRONMENT); // => "production"
 * console.log(env.PUBLIC_BASE_URL); // => undefined
 * ```
 */
declare module '$env/dynamic/private' {
	export const env: {
		DATABASE_URL: string;
		SESSION_PASSWORD: string;
		VALKEY_URL: string;
		WAYLAND_DISPLAY: string;
		KITTY_PID: string;
		HYPRLAND_INSTANCE_SIGNATURE: string;
		LC_ADDRESS: string;
		HYPRLAND_CMD: string;
		HL_INITIAL_WORKSPACE_TOKEN: string;
		npm_command: string;
		MOZ_ENABLE_WAYLAND: string;
		HYPRCURSOR_SIZE: string;
		VIRTUAL_ENV_DISABLE_PROMPT: string;
		SVELTEKIT_FORK: string;
		TERM: string;
		XDG_RUNTIME_DIR: string;
		KITTY_PUBLIC_KEY: string;
		HYPRCURSOR_THEME: string;
		LC_IDENTIFICATION: string;
		USER: string;
		KITTY_INSTALLATION_DIR: string;
		LANG: string;
		LOGNAME: string;
		XCURSOR_SIZE: string;
		MANAGERPIDFDID: string;
		npm_node_execpath: string;
		BUN_INSTALL: string;
		VSSCRIPT_PATH: string;
		LC_TELEPHONE: string;
		INVOCATION_ID: string;
		ELECTRON_OZONE_PLATFORM_HINT: string;
		MANAGERPID: string;
		XDG_DATA_DIRS: string;
		_JAVA_AWT_WM_NONREPARENTING: string;
		HOME: string;
		XDG_VTNR: string;
		XDG_SEAT: string;
		DISPLAY: string;
		AI_AGENT: string;
		PWD: string;
		SHLVL: string;
		OPENCODE_TERMINAL: string;
		MANROFFOPT: string;
		COLORTERM: string;
		MAIL: string;
		PATH: string;
		XDG_BACKEND: string;
		MOTD_SHOWN: string;
		LC_MEASUREMENT: string;
		XDG_STATE_HOME: string;
		SYSTEMD_EXEC_PID: string;
		npm_config_user_agent: string;
		TERMINFO: string;
		LC_NUMERIC: string;
		npm_lifecycle_event: string;
		OLDPWD: string;
		XDG_MENU_PREFIX: string;
		OPENCODE: string;
		MANPAGER: string;
		QT_QPA_PLATFORMTHEME: string;
		OPENCODE_SESSION_ID: string;
		npm_config_local_prefix: string;
		npm_package_name: string;
		QT_QPA_PLATFORM: string;
		KITTY_WINDOW_ID: string;
		npm_package_json: string;
		XDG_CONFIG_DIRS: string;
		LC_MONETARY: string;
		XDG_SESSION_DESKTOP: string;
		NOTIFY_SOCKET: string;
		npm_package_version: string;
		LC_TIME: string;
		npm_execpath: string;
		XCURSOR_THEME: string;
		NODE_ENV: string;
		JOURNAL_STREAM: string;
		XDG_CURRENT_DESKTOP: string;
		DBUS_SESSION_BUS_ADDRESS: string;
		XDG_CACHE_HOME: string;
		LC_NAME: string;
		BROWSER: string;
		DEBUGINFOD_URLS: string;
		MEMORY_PRESSURE_WATCH: string;
		XDG_SESSION_ID: string;
		UWSM_FINALIZE_VARNAMES: string;
		XDG_DATA_HOME: string;
		MEMORY_PRESSURE_WRITE: string;
		npm_lifecycle_script: string;
		NODE: string;
		UWSM_WAIT_VARNAMES: string;
		XDG_SESSION_TYPE: string;
		LC_PAPER: string;
		_: string;
		SHELL: string;
		XDG_CONFIG_HOME: string;
		AGENT: string;
		[key: `PUBLIC_${string}`]: undefined;
		[key: `${string}`]: string | undefined;
	}
}

/**
 * This module provides access to environment variables set _dynamically_ at runtime and that are _publicly_ accessible.
 * 
 * |         | Runtime                                                                    | Build time                                                               |
 * | ------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
 * | Private | [`$env/dynamic/private`](https://svelte.dev/docs/kit/$env-dynamic-private) | [`$env/static/private`](https://svelte.dev/docs/kit/$env-static-private) |
 * | Public  | [`$env/dynamic/public`](https://svelte.dev/docs/kit/$env-dynamic-public)   | [`$env/static/public`](https://svelte.dev/docs/kit/$env-static-public)   |
 * 
 * Dynamic environment variables are defined by the platform you're running on. For example if you're using [`adapter-node`](https://github.com/sveltejs/kit/tree/main/packages/adapter-node) (or running [`vite preview`](https://svelte.dev/docs/kit/cli)), this is equivalent to `process.env`.
 * 
 * **_Public_ access:**
 * 
 * - This module _can_ be imported into client-side code
 * - **Only** variables that begin with [`config.kit.env.publicPrefix`](https://svelte.dev/docs/kit/configuration#env) (which defaults to `PUBLIC_`) are included
 * 
 * > [!NOTE] In `dev`, `$env/dynamic` includes environment variables from `.env`. In `prod`, this behavior will depend on your adapter.
 * 
 * > [!NOTE] To get correct types, environment variables referenced in your code should be declared (for example in an `.env` file), even if they don't have a value until the app is deployed:
 * >
 * > ```env
 * > MY_FEATURE_FLAG=
 * > ```
 * >
 * > You can override `.env` values from the command line like so:
 * >
 * > ```sh
 * > MY_FEATURE_FLAG="enabled" npm run dev
 * > ```
 * 
 * For example, given the following runtime environment:
 * 
 * ```env
 * ENVIRONMENT=production
 * PUBLIC_BASE_URL=http://example.com
 * ```
 * 
 * With the default `publicPrefix` and `privatePrefix`:
 * 
 * ```ts
 * import { env } from '$env/dynamic/public';
 * console.log(env.ENVIRONMENT); // => undefined, not public
 * console.log(env.PUBLIC_BASE_URL); // => "http://example.com"
 * ```
 * 
 * ```
 * 
 * ```
 */
declare module '$env/dynamic/public' {
	export const env: {
		PUBLIC_SUPABASE_URL: string;
		PUBLIC_SUPABASE_PUBLISHABLE_KEY: string;
		[key: `PUBLIC_${string}`]: string | undefined;
	}
}
