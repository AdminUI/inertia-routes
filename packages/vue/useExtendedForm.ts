import { type FormDataType, type Method, type VisitOptions } from "@inertiajs/core";
import { useForm, type InertiaForm } from "@inertiajs/vue3";
import { cloneDeep, intersection, last, memoize, noop, startCase } from "es-toolkit";
import { computed, ref, toValue, watch, type ComputedRef, type MaybeRefOrGetter } from "vue";
import { useResolvedRoute, type RouteProp } from "./useResolvedRoute";

type Framework = "vuetify" | "none";

type FormOptions = Omit<VisitOptions, "data">;

type ExtendedForm<TForm extends FormDataType<TForm>> = Omit<
	InertiaForm<TForm>,
	"submit" | "get" | "post" | "patch" | "put" | "delete"
> & {
	bind: Record<string, ComputedRef<FormFieldBinding>>;
	get: (maybeUrlOrOptions?: string | FormOptions, maybeOptions?: FormOptions) => void;
	post: (maybeUrlOrOptions?: string | FormOptions, maybeOptions?: FormOptions) => void;
	patch: (maybeUrlOrOptions?: string | FormOptions, maybeOptions?: FormOptions) => void;
	put: (maybeUrlOrOptions?: string | FormOptions, maybeOptions?: FormOptions) => void;
	delete: (maybeUrlOrOptions?: string | FormOptions, maybeOptions?: FormOptions) => void;
	submit: (method: Method, maybeUrlOrOptions?: string | FormOptions, maybeOptions?: FormOptions) => void;
	getMeta: () => void;
};

interface FormFieldBinding {
	name?: string;
	label?: string;
	required?: boolean;
	type?: "email" | "text" | "password" | "number" | "url";
	minlength?: number;
	maxlength?: number;
	min?: number;
	max?: number;
	counter?: boolean;
	items?: { title: string; value: unknown }[];
	step?: number;
	accept?: string;
	loading?: MaybeRefOrGetter<boolean>;
	"error-messages"?: Record<string, string[]>;
	modelValue?: unknown;
	"onUpdate:modelValue"?: (newValue: unknown) => void;
}

const STRING_RULES = ["string", "email", "url", "uuid", "ulid", "alpha", "alpha_dash", "alpha_num"];
const NUMBER_RULES = ["decimal", "digits", "integer", "numeric"];
const BOOLEAN_RULES = ["boolean", "accepted", "declined"];
const FILE_RULES = ["file", "image", "image:allow_svg"];

/**
 * Laravel's CSRF token, needed when the form helper endpoint is configured to use the `web` middleware
 */
function getCsrfHeaders(): Record<string, string> {
	if (typeof document === "undefined") return {};
	const token = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]*)/)?.[1];
	return token ? { "X-XSRF-TOKEN": decodeURIComponent(token) } : {};
}

function addInputBindings(value: string[], framework: Framework = "none"): FormFieldBinding {
	const obj = {} as Partial<FormFieldBinding>;
	const isString = intersection(value, STRING_RULES)?.length > 0;
	const isNumber = intersection(value, NUMBER_RULES)?.length > 0;
	const isFile = intersection(value, FILE_RULES)?.length > 0;

	if (value.includes("required")) {
		obj.required = true;
	}
	if (value.includes("email")) {
		obj.type = "email";
	} else if (value.some((v) => v.startsWith("url"))) {
		obj.type = "url";
	}
	let min: string;
	let max: string;
	let step: string;
	let accept: string;
	let options: string;
	if (isString && (min = value.find((rule) => /^min:\d+$/.test(rule)))) {
		obj.minlength = +last(min.split(":"));
		if (framework === "vuetify") {
			obj.counter = true;
		}
	}
	if (isString && (max = value.find((rule) => /^max:\d+$/.test(rule)))) {
		obj.maxlength = +last(max.split(":"));
		if (framework === "vuetify") {
			obj.counter = true;
		}
	}
	if (isNumber) {
		obj.type = "number";
	}
	if (isNumber && (step = value.find((rule) => /^multiple_of:\d+$/.test(rule)))) {
		obj.step = +last(step.split(":"));
	}
	let minNum: string;
	let maxNum: string;
	if (isNumber && (minNum = value.find((rule) => /^min:\d+$/.test(rule)))) {
		obj.min = +last(minNum.split(":"));
	}
	if (isNumber && (maxNum = value.find((rule) => /^max:\d+$/.test(rule)))) {
		obj.max = +last(maxNum.split(":"));
	}
	if (isFile && (accept = value.find((rule) => /^mimetypes:/.test(rule)))) {
		obj.accept = last(accept.split(":"));
	}
	if (framework === "vuetify" && (options = value.find((rule) => /^in:/.test(rule)))) {
		const [_, values] = options.split(":");
		const selectValues = values.split(",");
		obj.items = selectValues.map((v) => ({
			value: v,
			title: startCase(v),
		}));
	}
	return obj;
}

interface ExtendedFormOptions<TForm> {
	rememberKey?: string;
	data?: Partial<TForm> | (() => Partial<TForm>);
	visitOptions?: Omit<VisitOptions, "method" | "data">;
	framework?: Framework;
	autoHydrate?: boolean;
	model?: boolean;
	resetOnSuccess?: boolean;
	transform?: (data: TForm) => TForm;
	updating?: MaybeRefOrGetter<string[]>;
	removeNull?: boolean | string[];
	immediateMeta?: boolean;
}

export function useExtendedForm<TForm extends FormDataType<TForm>>(
	routeName: RouteProp,
	options: ExtendedFormOptions<TForm> = {},
): ExtendedForm<TForm> {
	const {
		rememberKey,
		data = {},
		framework = "none",
		autoHydrate = true,
		model = true,
		visitOptions: userVisitOptions = {},
		transform = null,
		updating = [],
		removeNull = false,
		immediateMeta = true,
	} = options;
	const resolvedRoute = useResolvedRoute(routeName);
	const isDataFunction = typeof data === "function";

	const _form = rememberKey
		? useForm<TForm>(rememberKey, data as TForm | (() => TForm))
		: useForm<TForm>(data as TForm | (() => TForm));

	const original = {
		submit: _form.submit.bind(_form),
		get: _form.get.bind(_form),
		post: _form.post.bind(_form),
		patch: _form.patch.bind(_form),
		put: _form.put.bind(_form),
		delete: _form.delete.bind(_form),
		transform: _form.transform.bind(_form),
	};
	const extendedForm = Object.assign(_form, {
		bind: {} as Record<string, ComputedRef<FormFieldBinding>>,
		getMeta: fetchFormMeta,
	}) as ExtendedForm<TForm>;

	const _formMeta = ref<Record<string, string[]>>({});
	const _initialFormData = ref(null);

	const getFormArrayDefaults = (name) => {
		const keys = Object.keys(_formMeta.value);
		const regex = new RegExp(`^${name}\\.[a-z]+`, "i");
		const found = keys.some((key) => regex.test(key));
		return found ? {} : [];
	};

	const getDefault = (rules, curr) => {
		let defaultValue: unknown;
		// NOTE: Make sure to do condition on the 'length' property, not the array itself
		if (!rules || !Array.isArray(rules)) {
			defaultValue = null;
		} else if (intersection(rules, STRING_RULES).length) {
			defaultValue = "";
		} else if (intersection(rules, ["array"]).length) {
			defaultValue = getFormArrayDefaults(curr);
		} else if (
			intersection(rules, NUMBER_RULES).length &&
			rules.every((rule) => rule.startsWith("exists") === false)
		) {
			defaultValue = 0;
		} else if (intersection(rules, BOOLEAN_RULES).length) {
			defaultValue = false;
		}
		return defaultValue;
	};

	const getFormDefaults = () => {
		const defaults = Object.keys(_formMeta.value).reduce((acc, curr) => {
			if (/\./.test(curr)) return acc;

			const rules = _formMeta.value[curr];
			acc[curr] = Object.hasOwn(_form, curr) ? _form[curr] : getDefault(rules, curr);
			return acc;
		}, {});
		_initialFormData.value = cloneDeep(defaults);
		return defaults;
	};

	function fetchFormMeta() {
		fetch("/inertia-routes/form-helper", {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				Accept: "application/json",
				...getCsrfHeaders(),
			},
			body: JSON.stringify({ routeName }),
		})
			.then(async (res) => {
				const json = await res.json();
				// Middleware failures (e.g. 401, 419) have a `message` rather than an `error`
				if (!res.ok) {
					throw new Error(json.error ?? json.message);
				}
				_formMeta.value = json;
				if (autoHydrate && !isDataFunction) {
					_form.defaults(getFormDefaults());
					_form.reset();
				}
			})
			.catch((err) => {
				const message =
					err?.message && typeof err.message === "string" ? err.message : "Unable to get extended form data";
				console.error(message);
			});
	}

	if (routeName && immediateMeta) {
		fetchFormMeta();
	}

	/**
	 * Prevent event objects from being used as visit options if users pass a bare callback to `@submit`
	 */
	const filterEvents = (maybeEvent: VisitOptions | SubmitEvent): VisitOptions => {
		return maybeEvent instanceof SubmitEvent || !maybeEvent ? {} : maybeEvent;
	};

	const resolveRequestOptions = (maybeUrlOrOptions?: string | VisitOptions, maybeOptions?: VisitOptions) => {
		const url = typeof maybeUrlOrOptions === "string" ? maybeUrlOrOptions : toValue(resolvedRoute);
		const visitOptions = {
			...(typeof maybeUrlOrOptions === "object" ? filterEvents(maybeUrlOrOptions) : maybeOptions),
		};
		if (options.resetOnSuccess || visitOptions.onSuccess) {
			const _originalUserCallback = userVisitOptions.onSuccess ? userVisitOptions.onSuccess.bind(_form) : noop;
			const _originalCallback = visitOptions.onSuccess ? visitOptions.onSuccess.bind(_form) : noop;
			visitOptions.onSuccess = async (page) => {
				await _originalUserCallback(page);
				await _originalCallback(page);
				if (options.resetOnSuccess) {
					if (_initialFormData.value) _form.defaults(_initialFormData.value);
					_form.reset();
				}
			};
		}
		return {
			url,
			visitOptions: {...userVisitOptions, ...visitOptions },
		};
	};

	const stripNullValues = (data: TForm): TForm => {
		if (removeNull === false) {
			return data;
		}
		return Object.fromEntries(
			Object.entries(data).filter(([key, value]) => {
				if (value !== null) {
					return true;
				}

				return removeNull === true || removeNull.includes(key) ? false : true;
			}),
		) as TForm;
	};

	extendedForm.submit = (method: Method, maybeUrlOrOptions?: string | FormOptions, maybeOptions?: FormOptions) => {
		const { url, visitOptions } = resolveRequestOptions(maybeUrlOrOptions, maybeOptions);
		if (transform && typeof transform === "function") {
			original.transform((data: TForm) => stripNullValues(transform(data)));
		} else {
			original.transform(stripNullValues);
		}
		original.submit(method, url, visitOptions);
	};

	(["get", "post", "put", "patch", "delete"] as const).forEach((method) => {
		extendedForm[method] = (maybeUrlOrOptions?: string | FormOptions, maybeOptions?: FormOptions) => {
			const { url, visitOptions } = resolveRequestOptions(maybeUrlOrOptions, maybeOptions);
			if (transform && typeof transform === "function") {
				original.transform((data: TForm) => stripNullValues(transform(data)));
			} else {
				original.transform(stripNullValues);
			}
			original[method](url, visitOptions);
		};
	});

	const memoisedAddInputBindings = memoize(
		({ value, framework }) => {
			return addInputBindings(value, framework);
		},
		{
			getCacheKey: ({ value, framework }) => JSON.stringify([value, framework]),
		},
	);

	function fieldBindFactory(field) {
		return computed(() => {
			const metaValue = _formMeta.value[field];
			if (Array.isArray(metaValue) === false) {
				return {
					loading: toValue(updating).includes(field),
				};
			}
			const bind = {
				name: field,
			} as Partial<FormFieldBinding>;
			const inputBindings = memoisedAddInputBindings({ value: metaValue, framework });
			for (const inputBinding in inputBindings) {
				bind[inputBinding] = inputBindings[inputBinding];
			}

			if (framework === "vuetify") {
				bind.label = startCase(field);
				bind.loading = toValue(updating).includes(field);
				bind["error-messages"] = _form.errors[field];
			}

			if (model) {
				bind.modelValue = _form[field];
				bind["onUpdate:modelValue"] = ($event) => (_form[field] = $event);
			}
			return bind;
		});
	}

	extendedForm.bind = {} as Record<string, ComputedRef<FormFieldBinding>>;
	watch(_formMeta, (meta: Record<string, unknown>) => {
		for (const field in meta) {
			if (/\./.test(field)) {
				continue;
			}
			if (Object.prototype.hasOwnProperty.call(meta, field)) {
				extendedForm.bind[field] = fieldBindFactory(field);
			}
		}
	});

	return extendedForm;
}
