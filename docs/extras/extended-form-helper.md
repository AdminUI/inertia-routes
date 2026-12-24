---
frameworks: vue svelte
---

# Extended Inertia Form Helper

`useExtendedForm` supercharges the standard Inertia form helper by connecting with the Laravel controller, and accessing your FormRequest rules to provide the following features:

## Standard form inputs

- Automatic form hydration, no need to pass a data object
- Resolves your route and uses it for submission methods
- Infers necessary HTML attributes based on Laravel validation rules (required,minlength,maxlength,step,accept,type=email)
- Adds required to inputs when present in the ruleset
- Automatic two-way binding of values

<Framework only="vue">

## Vuetify form components

- Binds your error messages for each field automatically to the error-messages prop
- Passes a label field derived from the field name
- Activates counter for strings with a min:NUM or max:NUM validation

</Framework>

## Usage

<Framework only="vue">

```html
<template>
  <VForm @submit.prevent="form.post()">
    <VTextField v-bind="form.bind.name" />
    <VBtn type="submit">Submit</VBtn>
  </VForm>
</template>

<script setup>
  import { useExtendedForm } from "@adminui/inertia-routes";

  const form = useExtendedForm("user.store", {
    framework: "vuetify",
  });
</script>
```

</Framework>

<Framework only="svelte">

Spread a field's binding onto its input. This adds the attributes from your validation rules, and binds the value in both directions:

```svelte
<script>
  import { useExtendedForm } from "@adminui/inertia-routes/svelte";

  const form = useExtendedForm("users.store");
</script>

<form onsubmit={form.post}>
  <input {...form.bind.name} />
  {#if form.errors.name}<p>{form.errors.name}</p>{/if}
  <button disabled={form.processing}>Save</button>
</form>
```

When a submit method is used directly as an event handler, it also calls `preventDefault()` for you.

### What gets bound

| **Rules**                                 | **Input type** | **Bound to**                                        |
| ----------------------------------------- | -------------- | --------------------------------------------------- |
| `boolean`, `accepted`, `declined`         | `checkbox`     | `checked`                                           |
| `integer`, `numeric`, `decimal`, `digits` | `number`       | `value`, as a number, or `null` when empty          |
| `file`, `image`                           | `file`         | The selected file                                   |
| `array`, with files inside (`photos.*`)   | `file`         | An array of the selected files                      |
| Anything else                             |                | `value`, which also works for selects and textareas |

- To change an attribute, put it after the spread: `<input {...form.bind.password} type="password" />`
- Checkboxes are only `required` if the field has the `accepted` rule, because a required checkbox must be ticked
- Your own components can use the spread too, if they have a [bindable](https://svelte.dev/docs/svelte/$bindable) `value` (or `checked` for booleans)
- For anything else, such as radio buttons, use `bind:group={form.role}` or `bind:value={form.name}`. Pass `model: false` to leave the value out of every binding

> [!NOTE]
> Bindings are empty until your form's rules have been fetched. If you render a component that needs them straight away, wrap it in `{#if form.bind.name}`.

</Framework>

## Props

The following props can be passed to `useExtendedForm`:

| **Arg**                  | **Type**              | **Default** | **Description**                                                               |
| ------------------------ | --------------------- | ----------- | ----------------------------------------------------------------------------- |
| `routeName`              | `RouteProp`           | _required_  | Either a string route name, or a tuple with [routeName, routeParams (object)] |
| `options`                | `object`              |             |                                                                               |
| `options.rememberKey`    | `string`              | None        | Inertia form key to store data/errors in history state                        |
| `options.data`           | `object`              | None        | Any default data needed to pass to `useForm`                                  |
| `options.autoHydrate`    | `boolean`             | true        | Infer form fields and default values from your controller form request        |
| `options.model`          | `boolean`             | true        | Include the value in the automatic bindings for each input                    |
| `options.resetOnSuccess` | `boolean`             | false       | Reset the form to default when it is successfully submitted                   |
| `options.visitOptions`   | `object`              | {}          | Inertia visit options that are passed through to submission methods           |
| `options.transform`      | `(data) => data`      | null        | Transform the form data object before submission                              |
| `options.removeNull`     | `boolean \| string[]` | false       | Strip null values from the form submission payload                            |
| `options.immediateMeta`  | `boolean`             | true        | Immediately fetches form meta data, otherwise call `form.getMeta()`           |

<Framework only="vue">

The Vue version has one more option:

| **Arg**             | **Type**    | **Default** | **Description**                                                     |
| ------------------- | ----------- | ----------- | ------------------------------------------------------------------- |
| `options.framework` | `Framework` | "none"      | Currently "none" or "vuetify", add extra bindings to Vuetify inputs |

</Framework>

## Advanced Example

<Framework only="vue">

```js
import { useExtendedForm } from "@adminui/inertia-routes";

const form = useExtendedForm(
  [
    "users.store",
    {
      account: props.account.id,
    },
  ],
  {
    data: { name: `${props.account.name} user` },
    framework: "vuetify",
    model: false,
  },
);
```

</Framework>

<Framework only="svelte">

```svelte
<script>
  import { useExtendedForm } from "@adminui/inertia-routes/svelte";

  const { account } = $props();

  const form = useExtendedForm(() => ["users.store", { account: account.id }], {
    data: { name: `${account.name} user` },
    model: false,
  });
</script>

<input {...form.bind.name} bind:value={form.name} />
```

</Framework>

## Requirements

All you need on your backend is to bind a FormRequest class into the controller action that your route resolves to.

```php
public function store(CreateUserRequest $request)
{
	//
}
```

> [!WARNING]
> If you usually validate your request input inside the controller, this won't work. You **must** use a FormRequest class

> [!WARNING]
> The endpoint that provides your rules is public by default. See [securing the form helper endpoint](../configuration/publication-configuration.md#securing-the-form-helper-endpoint).

## Submit functions

All of the standard Inertia form-helper methods are available for submitting a form: `submit`, `get`, `post`, `patch`, `put` and `delete`.

By default, you don't need to pass any arguments since the extended helper reuses the route you provided to `useExtendedForm`.

```js
const onSubmit = () => {
  form.post();
};
```

If you need to override the URL, you can pass it as the first argument to the methods:

```js
const onSubmit = () => {
  form.patch("/override-the-url");
};
```

Alternatively, if you need to pass Inertia visit options, you can do that too:

```js
const onSubmit = () => {
  form.put({
    only: ["users"],
  });
};
```

Want to send both, go for it:

```js
const onSubmit = () => {
  form.delete("/override-the-url", {
    preserveState: true,
    preserveScroll: true,
    only: ["users"],
  });
};
```

<Framework only="vue">

## Highlighting Vuetify required fields

If you want your required fields to stand out, try adding

```css
.v-field__field:has(input[required]) .v-field-label::after {
  content: "*";
  color: rgb(var(--v-theme-error));
}
```

to your stylesheet.

</Framework>
