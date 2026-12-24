import { createInertiaApp } from "@inertiajs/svelte";
import { render } from "svelte/server";
import { inertiaRoutes } from "../src/index.js";
import Form from "./fixtures/Form.svelte";
import Routes from "./fixtures/Routes.svelte";
import { makePage, ziggy } from "./helpers.js";

const renderPage = async (component: any, page: any) => {
	const app: any = await createInertiaApp({
		resolve: () => ({ default: component }),
		withApp: (context: Map<any, any>, options: any) => inertiaRoutes(context, options),
	} as any);
	return (await app(page, render)).body as string;
};

test("renders each request with its own routes and location", async () => {
	const other = { ...ziggy, url: "https://other.test", port: null, location: "https://other.test/" };
	const [a, b] = await Promise.all([
		renderPage(Routes, makePage("/")),
		renderPage(Routes, makePage("/users/3", { ziggy: other })),
	]);
	expect(a).toContain('href="http://localhost:3000/users/1"');
	expect(a).toMatch(/>home<\/a>/);
	expect(b).toContain('href="https://other.test/users/1"');
	expect(b).toMatch(/>users\.show<\/a>/);
});

test("doesn't fetch form rules on the server", async () => {
	const fetch = vi.spyOn(globalThis, "fetch");
	expect(await renderPage(Form, makePage())).toContain('data-testid="name"');
	expect(fetch).not.toHaveBeenCalled();
});
