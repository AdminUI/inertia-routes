import { page } from "@inertiajs/svelte";
import { render, screen } from "@testing-library/svelte";
import { tick } from "svelte";
import Routes from "./fixtures/Routes.svelte";
import { makeContext, makePage, ziggy } from "./helpers.js";

const text = (id: string) => screen.getByTestId(id).textContent;

test("resolves routes and follows changes to a getter", async () => {
	const { rerender } = render(Routes, { props: { user: 1 }, context: makeContext() });
	expect(screen.getByTestId("link").getAttribute("href")).toBe("http://localhost:3000/users/1");
	expect(text("query")).toBe("http://localhost:3000?a=1&b=c%20d");
	await rerender({ user: 2 });
	expect(screen.getByTestId("link").getAttribute("href")).toBe("http://localhost:3000/users/2");
});

test("current() is reactive, and routes are kept after navigation", async () => {
	render(Routes, { context: makeContext() });
	expect(text("link")).toBe("home");
	expect(text("active")).toBe("false");
	Object.assign(page, makePage("/users/5?tab=a", { ziggy: null }));
	await tick();
	expect(text("link")).toBe("users.show");
	expect(text("active")).toBe("true");
	expect(screen.getByTestId("link").getAttribute("href")).toBe("http://localhost:3000/users/1");
});

test("uses new routes if the server sends them", async () => {
	render(Routes, { context: makeContext() });
	const routes = { ...ziggy.routes, "users.show": { ...ziggy.routes["users.show"], uri: "people/{user}" } };
	Object.assign(page, makePage("/", { ziggy: { ...ziggy, routes } }));
	await tick();
	expect(screen.getByTestId("link").getAttribute("href")).toBe("http://localhost:3000/people/1");
});

test("explains when it isn't installed", () => {
	expect(() => render(Routes)).toThrow("Not installed");
});
