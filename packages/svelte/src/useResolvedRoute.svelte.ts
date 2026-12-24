import { useRoute } from "./useRoute.js";

type RouteValue = string | [name: string, params?: Record<string, unknown>];

/** A route name, a `[name, params]` tuple, or a getter for either when it can change */
export type RouteProp = RouteValue | (() => RouteValue);

export interface ResolvedRoute {
	readonly current: string;
}

export const toRouteValue = (routeProp: RouteProp): RouteValue =>
	typeof routeProp === "function" ? routeProp() : routeProp;

export const useResolvedRoute = (routeProp: RouteProp): ResolvedRoute => {
	const route = useRoute();

	const current = $derived.by((): string => {
		const value = toRouteValue(routeProp);
		if (!value) {
			console.warn("[Inertia Routes] You must pass a route string or tuple to useResolvedRoute");
			return "#";
		}
		if (Array.isArray(value)) {
			const [name, params] = value;
			if (!name) return "#";
			return typeof params === "object" ? route(name, params) : route(name);
		}
		return /^https?:/.test(value) ? value : route(value);
	});

	return {
		get current() {
			return current;
		},
	};
};
