import { getContext } from "svelte";
import type { route } from "./ziggy.js";

export const routeKey = Symbol.for("inertia-routes");

/**
 * Must be called while a component is initialising, like any other use of Svelte's context
 */
export const useRoute = (): typeof route => {
	const routeFunction = getContext<typeof route | undefined>(routeKey);
	if (!routeFunction) {
		throw new Error(
			"[Inertia Routes]: Not installed. Call `inertiaRoutes(context, { page })` in your app's `withApp`",
		);
	}
	return routeFunction;
};
