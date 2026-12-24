export type FormMeta = Record<string, string[]>;
export type FieldKind = "text" | "number" | "boolean" | "file";

/** HTML attributes that can be inferred from Laravel's validation rules */
export interface InputAttributes {
	required?: boolean;
	type?: "email" | "number" | "url" | "checkbox" | "file";
	minlength?: number;
	maxlength?: number;
	min?: number;
	max?: number;
	step?: number;
	accept?: string;
	multiple?: boolean;
}

const STRING_RULES = ["string", "email", "url", "uuid", "ulid", "alpha", "alpha_dash", "alpha_num"];
const NUMBER_RULES = ["decimal", "digits", "integer", "numeric"];
const BOOLEAN_RULES = ["boolean", "accepted", "declined"];
const FILE_RULES = ["file", "image", "image:allow_svg"];

const hasAny = (rules: string[], names: string[]) => rules.some((rule) => names.includes(rule));

const isMultipleFiles = (meta: FormMeta, field: string) =>
	hasAny(meta[field], ["array"]) && hasAny(meta[`${field}.*`] ?? [], FILE_RULES);

export const getFieldKind = (meta: FormMeta, field: string): FieldKind => {
	const rules = meta[field];
	if (hasAny(rules, FILE_RULES) || isMultipleFiles(meta, field)) return "file";
	if (hasAny(rules, NUMBER_RULES)) return "number";
	if (hasAny(rules, BOOLEAN_RULES)) return "boolean";
	return "text";
};

export const getInputAttributes = (meta: FormMeta, field: string): InputAttributes => {
	const rules = meta[field];
	const kind = getFieldKind(meta, field);
	const isString = hasAny(rules, STRING_RULES);
	const attributes: InputAttributes = {};

	const findNumber = (name: string): number | undefined => {
		const rule = rules.find((rule) => new RegExp(`^${name}:\\d+$`).test(rule));
		return rule === undefined ? undefined : +rule.slice(name.length + 1);
	};
	const assign = <K extends keyof InputAttributes>(key: K, value: InputAttributes[K] | undefined) => {
		if (value !== undefined) attributes[key] = value;
	};

	if (rules.includes("required")) attributes.required = true;

	if (rules.includes("email")) attributes.type = "email";
	else if (rules.some((rule) => rule.startsWith("url"))) attributes.type = "url";

	if (isString) {
		assign("minlength", findNumber("min"));
		assign("maxlength", findNumber("max"));
	}

	if (kind === "number") {
		attributes.type = "number";
		assign("step", findNumber("multiple_of"));
		assign("min", findNumber("min"));
		assign("max", findNumber("max"));
	} else if (kind === "boolean") {
		attributes.type = "checkbox";
		// `required` only means that the field must be sent, whereas a required checkbox has to be ticked
		if (!rules.includes("accepted")) delete attributes.required;
	} else if (kind === "file") {
		attributes.type = "file";
		const fileRules = [...rules, ...(meta[`${field}.*`] ?? [])];
		assign("accept", fileRules.find((rule) => rule.startsWith("mimetypes:"))?.slice("mimetypes:".length));
		if (isMultipleFiles(meta, field)) attributes.multiple = true;
	}

	return attributes;
};

export const getDefaultValue = (meta: FormMeta, field: string): unknown => {
	const rules = meta[field];
	if (!Array.isArray(rules)) return null;
	if (hasAny(rules, STRING_RULES)) return "";
	if (hasAny(rules, ["array"])) {
		const hasNamedKeys = Object.keys(meta).some(
			(key) => key.startsWith(`${field}.`) && /^[a-z]/i.test(key.slice(field.length + 1)),
		);
		return hasNamedKeys ? {} : [];
	}
	if (hasAny(rules, NUMBER_RULES) && !rules.some((rule) => rule.startsWith("exists"))) return 0;
	if (hasAny(rules, BOOLEAN_RULES)) return false;
	return undefined;
};
