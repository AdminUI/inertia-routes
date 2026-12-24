import type { ResolvedComponent } from "@inertiajs/svelte";
import type { Component } from "svelte";
import EmptyPage from "./EmptyPage.svelte";
import { composeLayout, type PageLayout } from "./layouts.js";
import PageNotFound from "./PageNotFound.svelte";

interface ConditionalLayout {
	condition: ((name: string) => boolean) | string | RegExp | boolean;
	layout: PageLayout;
}

export interface PageResolverConfig {
	wrapper?: Component<any>;
	default?: PageLayout;
	layouts: ConditionalLayout[];
	errorClass: string;
	errorTextClass: string;
	rootPath: string;
	fileSuffix: string;
}

type PageModule = {
	default: Component<any>;
	layout?: PageLayout;
	sublayout?: PageLayout;
};
type PagesGlob = Record<string, unknown>;

const resolveConfig = (config: Partial<PageResolverConfig>): PageResolverConfig => {
	const resolvedConfig = {
		default: config.default,
		wrapper: config.wrapper,
		layouts: [...(config.layouts ?? []), ...(config.default ? [{ condition: true, layout: config.default }] : [])],
		errorClass: config.errorClass ?? "inertia-page-resolver--error",
		errorTextClass: config.errorTextClass ?? "inertia-page-resolver--error-text",
		fileSuffix: config.fileSuffix ?? ".svelte",
		rootPath: config.rootPath ?? "./pages",
	};
	if (!resolvedConfig.rootPath.endsWith("/")) {
		resolvedConfig.rootPath += "/";
	}
	if (!resolvedConfig.rootPath.startsWith("./")) {
		console.error("resolveInertiaPage: rootPath should start with ./");
	}
	return resolvedConfig;
};

const matches = (condition: ConditionalLayout["condition"], name: string): boolean => {
	if (typeof condition === "function") return condition(name);
	if (typeof condition === "boolean") return condition;
	// `search` ignores `lastIndex`, which would make global expressions alternate between results
	if (condition instanceof RegExp) return name.search(condition) !== -1;
	return name.startsWith(condition);
};

export function createInertiaPageResolver(
	pagesGlob: PagesGlob,
	config: Partial<PageResolverConfig> = {},
): (name: string) => Promise<ResolvedComponent> {
	if (!pagesGlob) {
		throw new Error("[Inertia Routes]: No pages passed to `createInertiaPageResolver`");
	}

	const { wrapper, layouts, rootPath, fileSuffix, errorClass, errorTextClass } = resolveConfig(config);

	return async (name) => {
		const resolved = pagesGlob[`${rootPath}${name}${fileSuffix}`];
		const page = (typeof resolved === "function" ? await resolved() : resolved) as PageModule | undefined;

		if (!page) {
			// Pages only receive the props sent by Laravel, but layouts can be given their own
			const layout = { component: PageNotFound, props: { pageName: name, errorClass, errorTextClass } };
			return { default: EmptyPage, layout } as unknown as ResolvedComponent;
		}

		const layout = composeLayout({
			layout: page.layout,
			fallback: layouts.find(({ condition }) => matches(condition, name))?.layout,
			wrapper,
			sublayout: page.sublayout,
		});

		// ES modules are read-only, so the layout can't be assigned to the page itself
		return { default: page.default, layout } as ResolvedComponent;
	};
}
