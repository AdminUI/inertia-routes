import { page } from "@inertiajs/svelte";
import { inertiaRoutes } from "../src/index.js";

export const ziggy = {
	url: "http://localhost:3000",
	port: 3000,
	defaults: {},
	location: "http://localhost:3000/",
	routes: {
		home: { uri: "/", methods: ["GET", "HEAD"] },
		"users.show": { uri: "users/{user}", methods: ["GET", "HEAD"], parameters: ["user"] },
		"users.store": { uri: "users", methods: ["POST"] },
	},
};

export const makePage = (url = "/", props: Record<string, unknown> = { ziggy }) => ({
	component: "test",
	url,
	props,
	version: null,
});

export const makeContext = (initialPage = makePage()) => {
	Object.assign(page, initialPage);
	const context = new Map();
	inertiaRoutes(context, { page: initialPage });
	return context;
};
