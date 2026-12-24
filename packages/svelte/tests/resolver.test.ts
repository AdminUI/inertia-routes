import { App } from "@inertiajs/svelte";
import { render } from "@testing-library/svelte";
import { createInertiaPageResolver, type PageResolverConfig } from "../src/index.js";
import LayoutA from "./fixtures/LayoutA.svelte";
import LayoutB from "./fixtures/LayoutB.svelte";
import Page from "./fixtures/Page.svelte";
import Wrapper from "./fixtures/Wrapper.svelte";
import { makePage } from "./helpers.js";

/** Render through Inertia's own App component, returning the layouts from outermost to innermost */
const layoutsFor = async (
	page: Record<string, unknown>,
	config: Partial<PageResolverConfig> = {},
	name = "users/index",
	appProps: Record<string, unknown> = {},
) => {
	// Frozen like a real ES module
	const module = Object.freeze({ default: Page, ...page });
	const resolve = createInertiaPageResolver({ [`./pages/${name}.svelte`]: async () => module }, config);
	const props: any = {
		initialPage: { ...makePage("/", { shared: 1 }), component: name },
		initialComponent: await resolve(name),
		resolveComponent: resolve,
		...appProps,
	};
	const { container, unmount } = render(App, { props });
	expect(container.textContent).toContain("page");
	const found = [...container.querySelectorAll<HTMLElement>("[data-layout]")].map(
		(el) => el.dataset.layout + (el.title && `:${el.title}`),
	);
	unmount();
	return found;
};

test("uses the default, wrapper and sublayout", async () => {
	expect(await layoutsFor({})).toEqual([]);
	expect(await layoutsFor({}, { default: LayoutA })).toEqual(["LayoutA"]);
	expect(await layoutsFor({}, { wrapper: Wrapper })).toEqual(["Wrapper"]);
	expect(await layoutsFor({ sublayout: LayoutB }, { default: LayoutA, wrapper: Wrapper })).toEqual([
		"Wrapper",
		"LayoutA",
		"LayoutB",
	]);
	expect(await layoutsFor({ layout: LayoutB }, { default: LayoutA, wrapper: Wrapper })).toEqual([
		"Wrapper",
		"LayoutB",
	]);
	expect(await layoutsFor({ layout: [Wrapper, LayoutB] }, { wrapper: Wrapper })).toEqual(["Wrapper", "LayoutB"]);
});

test.each([
	["string", "users/", "LayoutB"],
	["string", "auth/", "LayoutA"],
	["regex", /^users\/\w+$/g, "LayoutB"],
	["function", (name: string) => name.endsWith("index"), "LayoutB"],
	["boolean", false, "LayoutA"],
])("supports %s conditions", async (_, condition, expected) => {
	const config = { default: LayoutA, layouts: [{ condition, layout: LayoutB }] };
	expect(await layoutsFor({}, config)).toEqual([expected]);
});

const extras = { wrapper: Wrapper, default: LayoutA };
test.each<[string, unknown, string[]]>([
	["tuple", [LayoutB, { title: "x" }], ["Wrapper", "LayoutB:x", "LayoutA"]],
	["object", { component: LayoutB, props: { title: "x" } }, ["Wrapper", "LayoutB:x", "LayoutA"]],
	["named", { main: [LayoutB, { title: "x" }] }, ["Wrapper", "LayoutB:x", "LayoutA"]],
	["props", { title: "x" }, ["Wrapper", "LayoutA:x", "LayoutA"]],
	[
		"callback",
		(() => (props: any) => [LayoutB, { title: `s${props.shared}` }])(),
		["Wrapper", "LayoutB:s1", "LayoutA"],
	],
	["props callback", (() => () => ({ title: "x" }))(), ["Wrapper", "LayoutA:x", "LayoutA"]],
	[
		"render function",
		(
			() => (h: any, page: any) =>
				h(LayoutB, [page])
		)(),
		["Wrapper", "LayoutB", "LayoutA"],
	],
])("combines a %s layout with the wrapper and sublayout", async (_, layout, expected) => {
	expect(await layoutsFor({ layout, sublayout: LayoutA }, extras)).toEqual(expected);
});

test("leaves the app's default layout alone when it has nothing to add", async () => {
	const app = { defaultLayout: () => LayoutB };
	expect(await layoutsFor({}, {}, undefined, app)).toEqual(["LayoutB"]);
	expect(await layoutsFor({ layout: { title: "x" } }, {}, undefined, app)).toEqual(["LayoutB:x"]);
});

test("accepts eager globs and a custom path", async () => {
	const resolve = createInertiaPageResolver(
		{ "./Pages/a.page.svelte": { default: Page } },
		{
			rootPath: "./Pages",
			fileSuffix: ".page.svelte",
		},
	);
	expect((await resolve("a")).default).toBe(Page);
});

test("shows an error for missing pages", async () => {
	const resolve = createInertiaPageResolver({}, { errorClass: "error", errorTextClass: "name" });
	const { container } = render(App, {
		props: {
			initialPage: { ...makePage(), component: "nope" },
			initialComponent: await resolve("nope"),
			resolveComponent: resolve,
		} as any,
	});
	expect(container.querySelector(".error")?.textContent).toBe("Unable to find page: nope");
	expect(container.querySelector(".name")?.textContent).toBe("nope");
});
