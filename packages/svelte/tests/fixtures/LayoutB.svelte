<script lang="ts">
	import type { Snippet } from "svelte";

	const { children, title = "" }: { children?: Snippet; title?: string } = $props();
</script>

<div data-layout="LayoutB" {title}>{@render children?.()}</div>
