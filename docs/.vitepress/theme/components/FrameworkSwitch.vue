<script setup>
import { useId } from "vue";
import { frameworks } from "../../frameworks";
import { useFramework } from "../useFramework";

const { framework, setFramework } = useFramework();
const name = useId();
</script>

<template>
	<fieldset class="framework-switch">
		<legend>Framework</legend>
		<div class="options">
			<label v-for="{ id, label } in frameworks" :key="id" :data-option="id">
				<input type="radio" :name="name" :value="id" :checked="framework === id" @change="setFramework(id)" />
				{{ label }}
			</label>
		</div>
	</fieldset>
</template>

<style scoped>
.framework-switch {
	margin: 0;
	padding: 0;
	border: 0;
}

legend {
	padding: 0 0 6px;
	font-size: 12px;
	font-weight: 600;
	line-height: 20px;
	color: var(--vp-c-text-2);
}

.options {
	display: flex;
	max-width: 320px;
	padding: 3px;
	border-radius: 8px;
	background-color: var(--vp-c-default-soft);
}

label {
	position: relative;
	flex: 1;
	padding: 2px 4px;
	border-radius: 6px;
	font-size: 13px;
	font-weight: 500;
	line-height: 24px;
	text-align: center;
	white-space: nowrap;
	color: var(--vp-c-text-2);
	cursor: pointer;
}

label:hover {
	color: var(--vp-c-text-1);
}

label:has(:focus-visible) {
	outline: 2px solid var(--vp-c-brand-1);
}

input {
	position: absolute;
	inset: 0;
	opacity: 0;
	cursor: pointer;
}
</style>
