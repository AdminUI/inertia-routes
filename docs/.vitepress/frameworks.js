/** The frameworks that readers can choose between, the first is the default */
export const frameworks = [
	{ id: "vue", label: "Vue 3" },
	{ id: "vue2", label: "Vue 2" },
	{ id: "svelte", label: "Svelte 5" },
];

export const storageKey = "inertia-routes-framework";

/**
 * Runs in the <head>, so that the saved framework is applied before anything is painted
 */
export const initScript = `(() => {
	const ids = ${JSON.stringify(frameworks.map(({ id }) => id))};
	let saved;
	try { saved = localStorage.getItem(${JSON.stringify(storageKey)}); } catch {}
	document.documentElement.dataset.framework = ids.includes(saved) ? saved : ids[0];
})();`;
