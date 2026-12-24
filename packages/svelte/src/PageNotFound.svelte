<script lang="ts">
	interface Props {
		pageName: string;
		errorClass: string;
		errorTextClass: string;
	}

	const { pageName, errorClass, errorTextClass }: Props = $props();
</script>

<div class={errorClass}>
	<span>Unable to find page:{" "}</span><span class={errorTextClass}>{pageName}</span>
</div>
