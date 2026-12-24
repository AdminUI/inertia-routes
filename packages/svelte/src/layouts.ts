import type { Component } from "svelte";

type Props = Record<string, unknown>;
type LayoutEntry = { component: Component<any>; props?: Props };
type SingleLayout = Component<any> | [Component<any>, Props?] | LayoutEntry;
type RenderNode = { component: Component<any>; props?: Props };
type RenderHelper = (component: Component<any>, props: Props, children: RenderNode[]) => RenderNode;
type RenderFunction = (h: any, page: any) => any;

/** Every form of layout that Inertia v3 supports */
export type PageLayout =
	SingleLayout | SingleLayout[] | Record<string, SingleLayout> | Props | RenderFunction | ((props: any) => any);

interface LayoutSources {
	/** The page's own layout */
	layout?: PageLayout;
	/** The layout to use if the page doesn't have one */
	fallback?: PageLayout;
	/** Always added as the outermost layout */
	wrapper?: Component<any>;
	/** Always added as the innermost layout */
	sublayout?: PageLayout;
}

// Inertia tells components and layout functions apart in the same way
const isComponent = (value: unknown): value is Component<any> => typeof value === "function" && value.name !== "";
const isArrowFunction = (value: unknown): value is (...args: any[]) => any =>
	typeof value === "function" && typeof value.prototype === "undefined";
const isRenderFunction = (value: unknown): value is RenderFunction => isArrowFunction(value) && value.length === 2;
const isCallback = (value: unknown): value is (props: any) => PageLayout => isArrowFunction(value) && value.length <= 1;

const isObject = (value: unknown): value is Props =>
	typeof value === "object" && value !== null && !Array.isArray(value);
const isEntry = (value: unknown): value is LayoutEntry => isObject(value) && isComponent(value.component);
const isSingle = (value: unknown): value is SingleLayout =>
	isComponent(value) || isEntry(value) || (Array.isArray(value) && isComponent(value[0]));
const isTuple = (value: unknown): value is [Component<any>, Props] =>
	Array.isArray(value) && value.length === 2 && isComponent(value[0]) && isObject(value[1]) && !isEntry(value[1]);
const isNamed = (value: unknown): value is Record<string, SingleLayout> =>
	isObject(value) && !isEntry(value) && Object.values(value).every(isSingle);
/** An object without any components only gives props to the fallback layout */
const isProps = (value: unknown): value is Props => isObject(value) && !isEntry(value) && !isNamed(value);

const toEntry = (layout: SingleLayout): LayoutEntry => {
	if (Array.isArray(layout)) return { component: layout[0], props: layout[1] ?? {} };
	if (isComponent(layout)) return { component: layout, props: {} };
	return { component: layout.component, props: layout.props ?? {} };
};

const toEntries = (layout: PageLayout | undefined): LayoutEntry[] => {
	if (!layout) return [];
	if (isTuple(layout)) return [toEntry(layout)];
	if (Array.isArray(layout)) return (layout as SingleLayout[]).map(toEntry);
	if (isNamed(layout)) return Object.values(layout).map(toEntry);
	return [toEntry(layout as SingleLayout)];
};

const addProps = (layout: PageLayout, props: Props): PageLayout => {
	const add = (entry: LayoutEntry) => ({ ...entry, props: { ...entry.props, ...props } });
	if (isNamed(layout)) {
		return Object.fromEntries(Object.entries(layout).map(([name, value]) => [name, add(toEntry(value))]));
	}
	return toEntries(layout).map(add);
};

/** Add the wrapper and sublayouts, keeping the names of named layouts so that `setLayoutProps` can still find them */
const composeStack = (layout: PageLayout, wrapper: Component<any> | undefined, inner: LayoutEntry[]): PageLayout => {
	const entries = toEntries(layout);
	const outer = wrapper && !entries.some(({ component }) => component === wrapper) ? [toEntry(wrapper)] : [];
	if (!outer.length && !inner.length) return layout;
	if (!isNamed(layout)) return [...outer, ...entries, ...inner];

	return Object.fromEntries([
		...outer.map((entry) => ["inertia-routes:wrapper", entry]),
		...Object.entries(layout),
		...inner.map((entry, index) => [`inertia-routes:sublayout:${index}`, entry]),
	]);
};

/**
 * Combine a page's layout with those from the resolver's config
 */
export const composeLayout = ({ layout, fallback, wrapper, sublayout }: LayoutSources): PageLayout | undefined => {
	const inner = toEntries(sublayout);
	const hasExtras = !!wrapper || inner.length > 0;

	if (isRenderFunction(layout)) {
		if (!hasExtras) return layout;
		return (h: RenderHelper, page: RenderNode) => {
			const wrap = ({ component, props }: LayoutEntry, child: RenderNode) =>
				h(component, { ...page.props, ...props }, [child]);
			const content = layout(
				h,
				inner.reduceRight((child, entry) => wrap(entry, child), page),
			);
			return wrapper ? wrap({ component: wrapper }, content) : content;
		};
	}

	if (isCallback(layout)) {
		if (!hasExtras && !fallback) return layout;
		return (props: unknown) => composeLayout({ layout: layout(props), fallback, wrapper, sublayout });
	}

	if (isProps(layout)) {
		// Without a layout of our own, leave Inertia to pass the props to the app's default layout
		if (!hasExtras && !fallback) return layout;
		const base = isCallback(fallback) || isRenderFunction(fallback) ? undefined : fallback;
		return composeLayout({ layout: base && addProps(base, layout), wrapper, sublayout });
	}

	if (!layout) {
		return fallback || hasExtras ? composeLayout({ layout: fallback ?? [], wrapper, sublayout }) : undefined;
	}
	return composeStack(layout, wrapper, inner);
};
