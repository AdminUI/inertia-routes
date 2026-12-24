import { router } from "@inertiajs/svelte";
import { fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import { tick } from "svelte";
import type { ExtendedForm, ExtendedFormOptions } from "../src/index.js";
import Form from "./fixtures/Form.svelte";
import { makeContext } from "./helpers.js";

const rules = {
	name: ["required", "string", "min:2", "max:20"],
	age: ["nullable", "integer", "min:18", "multiple_of:1"],
	admin: ["required", "boolean"],
	avatar: ["image", "mimetypes:image/png"],
	photos: ["array"],
	"photos.*": ["file"],
	role: ["required", "in:user,editor"],
	bio: ["string"],
	address: ["array"],
	"address.city": ["string"],
};
const respond = (body: unknown, status = 200) =>
	vi.spyOn(globalThis, "fetch").mockImplementation(async () => new Response(JSON.stringify(body), { status }));

const el = <T extends HTMLElement = HTMLInputElement>(id: string) => screen.getByTestId<T>(id);
const setup = async (options: ExtendedFormOptions<any> = {}, loaded = true) => {
	let form!: ExtendedForm<any>;
	render(Form, { props: { options, ready: (value: ExtendedForm<any>) => (form = value) }, context: makeContext() });
	if (loaded) await waitFor(() => expect(form.bind.name).toBeDefined());
	await tick();
	return form;
};

let post: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
	document.cookie = "XSRF-TOKEN=a%3Db";
	respond(rules);
	post = vi.spyOn(router, "post").mockImplementation(() => {});
});
afterEach(() => vi.restoreAllMocks());

test("requests the rules and hydrates the form", async () => {
	const form = await setup({ data: { name: "Ann" } });
	const [url, init] = vi.mocked(fetch).mock.calls[0];
	expect(url).toBe("/inertia-routes/form-helper");
	expect(JSON.parse(init!.body as string)).toEqual({ routeName: "users.store" });
	expect((init!.headers as any)["X-XSRF-TOKEN"]).toBe("a=b");
	expect(form.data()).toEqual({
		name: "Ann",
		age: 0,
		admin: false,
		avatar: undefined,
		photos: [],
		role: undefined,
		bio: "",
		address: {},
	});
});

test("adds attributes from the rules", async () => {
	await setup();
	expect(el("name")).toMatchObject({ required: true, minLength: 2, maxLength: 20, value: "" });
	expect(el("age")).toMatchObject({ type: "number", min: "18", step: "1", required: false });
	expect(el("admin")).toMatchObject({ type: "checkbox", required: false });
	expect(el("avatar")).toMatchObject({ type: "file", accept: "image/png", multiple: false });
	expect(el("photos")).toMatchObject({ type: "file", multiple: true });
});

test("binds every kind of input in both directions", async () => {
	const form = await setup();
	await fireEvent.input(el("name"), { target: { value: "Bob" } });
	await fireEvent.input(el("age"), { target: { value: "42" } });
	await fireEvent.click(el("admin"));
	await fireEvent.change(el("role"), { target: { value: "editor" } });
	await fireEvent.input(el("role"));
	await fireEvent.input(el("bio"), { target: { value: "Hi" } });
	const file = new File(["x"], "x.png");
	await fireEvent.change(el("avatar"), { target: { files: [file] } });
	await fireEvent.change(el("photos"), { target: { files: [file, file] } });
	expect(form).toMatchObject({ name: "Bob", age: 42, admin: true, role: "editor", bio: "Hi" });
	expect(form.avatar).toBe(file);
	expect(form.photos).toHaveLength(2);

	Object.assign(form, { name: "Cat", admin: false, role: "user" });
	await tick();
	expect(el("name").value).toBe("Cat");
	expect(el("admin").checked).toBe(false);
	expect(el("role").value).toBe("user");
	expect(el("component").value).toBe("Cat");
	await fireEvent.input(el("component"), { target: { value: "Dan" } });
	expect(form.name).toBe("Dan");
	expect(el("name").value).toBe("Dan");
});

test("doesn't rewrite numbers while they're being typed", async () => {
	const form = await setup();
	await fireEvent.input(el("age"), { target: { value: "1.05" } });
	await fireEvent.input(el("age"), { target: { value: "1.0" } });
	expect(form.age).toBe(1);
	expect(el("age").value).toBe("1.0");
	await fireEvent.input(el("age"), { target: { value: "" } });
	expect(form.age).toBeNull();
	form.age = 7;
	await tick();
	expect(el("age").value).toBe("7");
});

test("tracks whether hydrated fields are dirty", async () => {
	const form = await setup();
	expect(el("dirty").textContent).toBe("false");
	form.name = "Bob";
	await waitFor(() => expect(el("dirty").textContent).toBe("true"));
	form.reset();
	await waitFor(() => expect(el("dirty").textContent).toBe("false"));
});

test("leaves out the model, or the hydration", async () => {
	const form = await setup({ model: false, autoHydrate: false, data: { name: "A" } });
	expect(form.bind.name).toEqual({ name: "name", required: true, minlength: 2, maxlength: 20 });
	expect(form.data()).toEqual({ name: "A" });
});

test("supports a data function", async () => {
	const form = await setup({ data: () => ({ name: "A" }) });
	expect(form.data()).toEqual({ name: "A" });
	expect(form.bind.age.type).toBe("number");
});

test("only fetches when asked if immediateMeta is off", async () => {
	const form = await setup({ immediateMeta: false }, false);
	expect(fetch).not.toHaveBeenCalled();
	await form.getMeta();
	expect(form.bind.name).toBeDefined();
});

test("logs failed requests without changing the form", async () => {
	const error = vi.spyOn(console, "error").mockImplementation(() => {});
	respond({ message: "Unauthenticated." }, 401);
	const form = await setup({}, false);
	await waitFor(() => expect(error).toHaveBeenCalledWith("Unauthenticated."));
	expect(form.data()).toEqual({});
});

test("submits to its route from an event", async () => {
	await setup();
	expect(await fireEvent.submit(el("form"))).toBe(false);
	expect(post.mock.calls[0][0]).toBe("http://localhost:3000/users");
});

test("accepts a url, options or both, along with default visit options", async () => {
	const form = await setup({ visitOptions: { preserveScroll: true, only: ["a"] } });
	form.post("/a");
	form.post({ only: ["b"] });
	form.submit("post", "/c", { only: ["c"] });
	const calls = post.mock.calls as any[];
	expect(calls.map(([url]) => url)).toEqual(["/a", "http://localhost:3000/users", "/c"]);
	expect(calls.map(([, , options]) => options.only)).toEqual([["a"], ["b"], ["c"]]);
	expect(calls.every(([, , options]) => options.preserveScroll)).toBe(true);
});

test("transforms the payload, then removes null values", async () => {
	const data = { name: null, bio: null };
	const transform = (values: any) => ({ ...values, extra: null });
	const form = await setup({ autoHydrate: false, data, transform, removeNull: ["name", "extra"] });
	form.post();
	expect(post.mock.calls[0][1]).toEqual({ bio: null });
});

test("runs both success callbacks, then resets", async () => {
	const order: string[] = [];
	const form = await setup({
		resetOnSuccess: true,
		visitOptions: { onSuccess: () => void order.push("form") },
	});
	form.name = "Bob";
	form.post({ onSuccess: () => void order.push(`visit ${form.name}`) });
	await (post.mock.calls[0][2] as any).onSuccess({});
	expect(order).toEqual(["form", "visit Bob"]);
	expect(form.name).toBe("");
});
