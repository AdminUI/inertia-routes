import { usePage } from "@inertiajs/svelte";
import { untrack } from "svelte";
import { routeKey } from "./useRoute.js";
import { route, type Config } from "./ziggy.js";

export interface InertiaRoutesOptions {
	/** The initial Inertia page, as given to `withApp` or found on the `initialPage` prop in `setup` */
	page?: { url: string; props: Record<string, unknown> };
}

/**
 * Add the route function to your app's context
 */
export const inertiaRoutes = (context: Map<any, any>, options: InertiaRoutesOptions = {}): void => {
	const isServer = typeof window === "undefined";
	// Inertia's page is shared by all requests on the server, so only use the one belonging to this app
	const currentPage = () => (isServer ? options.page : usePage());

	// Held per app instead of per module, so that SSR requests can't see each other's routes
	let ziggy: Partial<Config> = { routes: {} };
	let source: unknown;

	const updateZiggy = (next: unknown) => {
		// Routes are only sent with full page loads, they're `null` on navigation
		if (!next || typeof next !== "object" || next === source) return;
		source = next;
		// Copied without tracking, otherwise every caller would depend on every property of every route
		ziggy = untrack(() => ({ ...ziggy, ...JSON.parse(JSON.stringify(next)) }));
	};
	updateZiggy(options.page?.props?.ziggy);

	/**
	 * Follows Inertia's page instead of `window.location`, so that `route().current()` is reactive
	 */
	const getLocation = (pageUrl?: string): Config["location"] => {
		if (!pageUrl) return isServer ? ziggy.location : undefined;
		const base = isServer ? (ziggy.location ?? ziggy.url) : window.location.origin;
		const { host, pathname, search } = new URL(pageUrl, typeof base === "string" ? base : "http://localhost");
		return { host, pathname, search };
	};

	const routeFunction = (name?: string, params?: any, absolute?: boolean, config?: Config) => {
		const page = currentPage();
		updateZiggy(page?.props?.ziggy);

		if (name && !config && !Object.keys(ziggy.routes ?? {}).length) return "";

		return route(
			name as string,
			params ?? undefined,
			absolute ?? true,
			config ?? ({ ...ziggy, location: getLocation(page?.url) } as Config),
		);
	};

	context.set(routeKey, routeFunction);
};

export default function useInertiaRoutes() {
	return inertiaRoutes;
}
