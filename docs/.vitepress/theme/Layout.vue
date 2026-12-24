<script setup>
import { nextTick, ref, watch } from "vue";
import { onContentUpdated } from "vitepress";
import DefaultTheme from "vitepress/theme";
import FrameworkSwitch from "./components/FrameworkSwitch.vue";
import UnsupportedNotice from "./components/UnsupportedNotice.vue";
import { useFramework } from "./useFramework";

const { framework } = useFramework();

/**
 * "On this page" lists every heading, so hide links to those in another framework's content
 */
const outlineStyles = ref("");
const updateOutline = () => {
	const hidden = [...document.querySelectorAll(".vp-doc .framework :is(h2, h3, h4, h5, h6)[id]")].filter(
		(heading) => !heading.closest(".framework").classList.contains(`framework-${framework.value}`),
	);
	outlineStyles.value = hidden
		.map(({ id }) => `.outline-link[href=${JSON.stringify(`#${id}`)}] { display: none; }`)
		.join("\n");
};
onContentUpdated(updateOutline);
watch(framework, () => nextTick(updateOutline));
</script>

<template>
	<DefaultTheme.Layout>
		<template #sidebar-nav-before>
			<div class="sidebar-framework-switch"><FrameworkSwitch /></div>
		</template>
		<template #doc-before>
			<UnsupportedNotice />
		</template>
	</DefaultTheme.Layout>
	<component :is="'style'">{{ outlineStyles }}</component>
</template>

<style scoped>
.sidebar-framework-switch {
	padding: 16px 0;
}
</style>
