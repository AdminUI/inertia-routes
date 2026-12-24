<script lang="ts">
	import { useExtendedForm, type ExtendedForm, type ExtendedFormOptions } from "../../src/index.js";
	import TextInput from "./TextInput.svelte";

	interface Props {
		options?: ExtendedFormOptions<any>;
		ready?: (form: ExtendedForm<any>) => void;
	}
	const { options, ready }: Props = $props();
	// svelte-ignore state_referenced_locally
	const form = useExtendedForm("users.store", options);
	// svelte-ignore state_referenced_locally
	ready?.(form);
</script>

<form data-testid="form" onsubmit={form.post}>
	<input data-testid="name" {...form.bind.name} />
	<input data-testid="age" {...form.bind.age} />
	<input data-testid="admin" {...form.bind.admin} />
	<input data-testid="avatar" {...form.bind.avatar} />
	<input data-testid="photos" {...form.bind.photos} />
	<select data-testid="role" {...form.bind.role}>
		<option value="user">User</option>
		<option value="editor">Editor</option>
	</select>
	<textarea data-testid="bio" {...form.bind.bio}></textarea>
	{#if form.bind.name}<TextInput {...form.bind.name} />{/if}
</form>
<span data-testid="dirty">{form.isDirty}</span>
