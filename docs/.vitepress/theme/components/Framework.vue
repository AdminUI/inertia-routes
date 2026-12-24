<script setup>
import { computed } from "vue";

const props = defineProps({
	/** Space-separated IDs of the frameworks to show this content for */
	only: { type: String, required: true },
	/** Use within a sentence */
	inline: Boolean,
});

// Hidden with CSS instead of `v-if`, so that every framework's content is in the generated HTML
const classes = computed(() => ["framework", ...props.only.split(" ").map((id) => `framework-${id}`)]);
</script>

<template>
	<component :is="inline ? 'span' : 'div'" :class="classes"><slot /></component>
</template>
