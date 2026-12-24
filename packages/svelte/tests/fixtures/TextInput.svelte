<script lang="ts">
	let { value = $bindable() }: { value?: string } = $props();
</script>

<input data-testid="component" bind:value />
