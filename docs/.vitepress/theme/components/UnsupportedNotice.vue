<script setup>
import { computed } from "vue";
import { useData } from "vitepress";
import { frameworks } from "../../frameworks";
import { useFramework } from "../useFramework";
import Framework from "./Framework.vue";

const { page, frontmatter } = useData();
const { setFramework } = useFramework();

const supportedIds = computed(() => frontmatter.value.frameworks?.split(" "));
const supported = computed(() => frameworks.filter(({ id }) => supportedIds.value?.includes(id)));
const unsupported = computed(() =>
	supportedIds.value ? frameworks.filter((item) => !supported.value.includes(item)) : [],
);
</script>

<template>
	<Framework v-for="{ id, label } in unsupported" :key="id" :only="id" class="unsupported">
		<p class="title">{{ page.title }} isn't available for {{ label }}</p>
		<p>
			Switch framework to read this page:
			<button v-for="item in supported" :key="item.id" type="button" @click="setFramework(item.id)">
				{{ item.label }}
			</button>
		</p>
	</Framework>
</template>

<style scoped>
.unsupported {
	padding: 16px 20px;
	border-radius: 8px;
	line-height: 24px;
	background-color: var(--vp-c-default-soft);
}

.title {
	margin-bottom: 8px;
	font-weight: 600;
}

button {
	margin-left: 8px;
	font-weight: 500;
	color: var(--vp-c-brand-1);
	text-decoration: underline;
}
</style>
