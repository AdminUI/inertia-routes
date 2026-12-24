<script lang="ts">
	import { useResolvedRoute, useRoute } from "../../src/index.js";

	const { user = 1 }: { user?: number } = $props();
	const route = useRoute();
	const resolved = useResolvedRoute(() => ["users.show", { user }]);
</script>

<a data-testid="link" href={resolved.current}>{route().current()}</a>
<span data-testid="active">{route().current("users.*")}</span>
<span data-testid="query">{route("home", { a: true, b: "c d" })}</span>
