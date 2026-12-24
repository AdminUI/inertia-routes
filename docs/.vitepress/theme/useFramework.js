import { onMounted, readonly, ref } from "vue";
import { frameworks, storageKey } from "../frameworks";

// Pages are rendered with the default, then the saved framework is read once they've hydrated
const framework = ref(frameworks[0].id);
let isListening = false;

const apply = (id) => {
	if (!frameworks.some((item) => item.id === id)) return;
	framework.value = id;
	document.documentElement.dataset.framework = id;
};

const setFramework = (id) => {
	apply(id);
	try {
		localStorage.setItem(storageKey, id);
	} catch {
		// Storage can be blocked, in which case the choice lasts until the page is reloaded
	}
};

export const useFramework = () => {
	onMounted(() => {
		apply(document.documentElement.dataset.framework);
		if (isListening) return;
		isListening = true;
		window.addEventListener("storage", ({ key, newValue }) => key === storageKey && apply(newValue));
	});

	return { framework: readonly(framework), setFramework };
};
