import { useForm, type InertiaFormProps } from "@inertiajs/svelte";
import { getDefaultValue, getFieldKind, getInputAttributes, type FormMeta, type InputAttributes } from "./formRules.js";
import { toRouteValue, useResolvedRoute, type RouteProp } from "./useResolvedRoute.svelte.js";

type FormOptions = NonNullable<Parameters<InertiaFormProps<any>["post"]>[1]>;
type Method = "get" | "post" | "put" | "patch" | "delete";
/** Event objects are allowed so that methods can be used directly as handlers, e.g. `onsubmit={form.post}` */
type SubmitMethod = (maybeUrlOrOptions?: string | FormOptions | Event, maybeOptions?: FormOptions) => void;

type SubmitWithMethod = (
	method: Method,
	maybeUrlOrOptions?: string | FormOptions | Event,
	maybeOptions?: FormOptions,
) => void;

/** Spread onto an input, or a component with a bindable `value` (or `checked`, for booleans) */
export interface FormFieldBinding extends InputAttributes {
	name: string;
	value?: any;
	checked?: boolean;
	oninput?: (event: Event) => void;
	onchange?: (event: Event) => void;
}

export type ExtendedForm<TForm extends object> = Omit<InertiaFormProps<TForm>, "submit" | Method> &
	TForm &
	Record<Method, SubmitMethod> & {
		submit: SubmitWithMethod;
		/** Bindings for each field, available once the form's rules have been fetched */
		bind: Record<string, FormFieldBinding>;
		getMeta: () => Promise<void>;
	};

export interface ExtendedFormOptions<TForm extends object> {
	rememberKey?: string;
	data?: Partial<TForm> | (() => Partial<TForm>);
	visitOptions?: FormOptions;
	autoHydrate?: boolean;
	model?: boolean;
	resetOnSuccess?: boolean;
	transform?: ((data: TForm) => object) | null;
	removeNull?: boolean | string[];
	immediateMeta?: boolean;
}

/**
 * Laravel's CSRF token, needed when the form helper endpoint is configured to use the `web` middleware
 */
function getCsrfHeaders(): Record<string, string> {
	const token = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]*)/)?.[1];
	return token ? { "X-XSRF-TOKEN": decodeURIComponent(token) } : {};
}

/** Svelte keeps the original value of an option here when it isn't a string */
const getOptionValue = (option: HTMLOptionElement & { __value?: unknown }) =>
	"__value" in option ? option.__value : option.value;

export function useExtendedForm<TForm extends Record<string, any> = Record<string, any>>(
	routeName: RouteProp,
	options: ExtendedFormOptions<TForm> = {},
): ExtendedForm<TForm> {
	const {
		rememberKey,
		data = {},
		autoHydrate = true,
		model = true,
		visitOptions: userVisitOptions = {},
		transform = null,
		removeNull = false,
		immediateMeta = true,
		resetOnSuccess = false,
	} = options;
	const resolvedRoute = useResolvedRoute(routeName);
	const isDataFunction = typeof data === "function";

	const form: any = rememberKey ? useForm(rememberKey, data as any) : useForm(data as any);
	const originalSubmit = form.submit;
	const originalTransform = form.transform.bind(form);
	let initialFormData: Record<string, unknown> | null = null;

	const createBinding = (meta: FormMeta, field: string): FormFieldBinding => {
		const kind = getFieldKind(meta, field);
		const binding: FormFieldBinding = { name: field, ...getInputAttributes(meta, field) };
		if (!model) return binding;

		if (kind === "file") {
			binding.onchange = (event) => {
				const { files, multiple } = event.currentTarget as HTMLInputElement;
				form[field] = multiple ? [...(files ?? [])] : (files?.[0] ?? null);
			};
			return binding;
		}

		// Accessors are kept when spreading onto a component, which lets it use `bind:` on its own prop
		if (kind === "boolean") {
			Object.defineProperty(binding, "checked", {
				enumerable: true,
				get: () => !!form[field],
				set: (value) => (form[field] = value),
			});
			binding.onchange = (event) => {
				const element = event.currentTarget as HTMLInputElement | HTMLSelectElement;
				form[field] = "checked" in element ? element.checked : getOptionValue(element.selectedOptions[0]);
			};
			return binding;
		}

		// What was typed into a number input, as replacing "1.0" with 1 would interrupt the user
		let typed = "";
		Object.defineProperty(binding, "value", {
			enumerable: true,
			get: () => {
				const value = form[field];
				return typed !== "" && Number(typed) === value ? typed : value;
			},
			set: (value) => (form[field] = value),
		});
		binding.oninput = (event) => {
			const element = event.currentTarget as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
			typed = "";
			if (element instanceof HTMLSelectElement) {
				const values = [...element.selectedOptions].map(getOptionValue);
				form[field] = element.multiple ? values : values[0];
			} else if (element.type === "number" || element.type === "range") {
				// Unfinished input such as "-" has no value yet, and setting one would clear it
				if (element.validity.badInput) return;
				typed = element.value;
				form[field] = typed === "" ? null : Number(typed);
			} else {
				form[field] = element.value;
			}
		};
		return binding;
	};

	const hydrate = (meta: FormMeta, fields: string[]) => {
		const defaults = Object.fromEntries(
			fields.map((field) => [
				field,
				Object.hasOwn(form, field) ? $state.snapshot(form[field]) : getDefaultValue(meta, field),
			]),
		);
		initialFormData = defaults;
		form.defaults(defaults);
		form.reset();
		// Inertia only tracks the fields it knew about when its effects last ran, and doesn't notice new defaults.
		// Replacing the errors (with the same ones) reruns them, otherwise `isDirty` ignores the hydrated fields
		form.setError({});
	};

	async function getMeta(): Promise<void> {
		try {
			const res = await fetch("/inertia-routes/form-helper", {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
					Accept: "application/json",
					...getCsrfHeaders(),
				},
				body: JSON.stringify({ routeName: toRouteValue(routeName) }),
			});
			const json = await res.json();
			// Middleware failures (e.g. 401, 419) have a `message` rather than an `error`
			if (!res.ok) throw new Error(json.error ?? json.message);

			const meta = json as FormMeta;
			const fields = Object.keys(meta).filter((field) => !field.includes("."));
			if (autoHydrate && !isDataFunction) hydrate(meta, fields);
			form.bind = Object.fromEntries(fields.map((field) => [field, createBinding(meta, field)]));
		} catch (err) {
			console.error((err instanceof Error && err.message) || "Unable to get extended form data");
		}
	}

	const resolveRequestOptions = (maybeUrlOrOptions?: string | FormOptions | Event, maybeOptions?: FormOptions) => {
		let visitOptions = maybeOptions;
		if (maybeUrlOrOptions instanceof Event) {
			// Svelte doesn't have event modifiers, so stop the browser from submitting the form as well
			maybeUrlOrOptions.preventDefault();
		} else if (maybeUrlOrOptions && typeof maybeUrlOrOptions === "object") {
			visitOptions = maybeUrlOrOptions;
		}

		const merged: FormOptions = { ...userVisitOptions, ...visitOptions };
		if (resetOnSuccess || visitOptions?.onSuccess) {
			merged.onSuccess = async (page) => {
				await userVisitOptions.onSuccess?.(page);
				await visitOptions?.onSuccess?.(page);
				if (resetOnSuccess) {
					if (initialFormData && !isDataFunction) form.defaults(initialFormData);
					form.reset();
				}
			};
		}
		return {
			url: typeof maybeUrlOrOptions === "string" ? maybeUrlOrOptions : resolvedRoute.current,
			visitOptions: merged,
		};
	};

	const stripNullValues = (payload: object): object => {
		if (removeNull === false) return payload;
		return Object.fromEntries(
			Object.entries(payload).filter(
				([key, value]) => value !== null || (removeNull !== true && !removeNull.includes(key)),
			),
		);
	};

	const submit: SubmitWithMethod = (method, maybeUrlOrOptions, maybeOptions) => {
		const { url, visitOptions } = resolveRequestOptions(maybeUrlOrOptions, maybeOptions);
		originalTransform((payload: TForm) => stripNullValues(transform ? transform(payload) : payload));
		originalSubmit(method, url, visitOptions);
	};

	const createSubmitMethod =
		(method: Method): SubmitMethod =>
		(...args) =>
			submit(method, ...args);

	Object.assign(form, {
		bind: {},
		getMeta,
		submit,
		get: createSubmitMethod("get"),
		post: createSubmitMethod("post"),
		put: createSubmitMethod("put"),
		patch: createSubmitMethod("patch"),
		delete: createSubmitMethod("delete"),
	});

	if (routeName && immediateMeta && typeof window !== "undefined") {
		getMeta();
	}

	return form as ExtendedForm<TForm>;
}
