# Using Inertia Routes

Your main point-of-contact with Inertia Routes is via `useRoute`, which returns a function that can be used to resolve any provided route names.

<Framework only="vue">

::: code-group

```html [Composition API]
<script setup>
  import { useRoute } from "@adminui/inertia-routes";
  const route = useRoute();

  console.log(route("home"));
</script>
```

```js [Options API]
export default {
  data() {
    return {};
  },
  computed: {
    homeUrl() {
      return this.$route("home");
    },
  },
};
```

:::

Alternatively, you can use global helper directly in your template:

```html
<template>
  <inertia-link :href="$route('home')">Home Page</inertia-link>
</template>
```

</Framework>

<Framework only="vue2">

::: code-group

```html [Composition API]
<script setup>
  import { useRoute } from "@adminui/inertia-routes/vue2";
  const route = useRoute();

  console.log(route("home"));
</script>
```

```js [Options API]
export default {
  data() {
    return {};
  },
  computed: {
    homeUrl() {
      return this.$route("home");
    },
  },
};
```

:::

Alternatively, you can use global helper directly in your template:

```html
<template>
  <inertia-link :href="$route('home')">Home Page</inertia-link>
</template>
```

</Framework>

<Framework only="svelte">

Call `useRoute` while your component is initialising, then use the function anywhere, including in event handlers:

```svelte
<script>
  import { Link } from "@inertiajs/svelte";
  import { useRoute } from "@adminui/inertia-routes/svelte";

  const route = useRoute();
</script>

<Link href={route("users.show", { user: 1 })} class={{ active: route().current("users.*") }}>User</Link>
```

`route().current()` is reactive, so it stays up to date in persistent layouts.

</Framework>

## Resolved routes

`useResolvedRoute` accepts a route name or a `[name, params]` tuple, and keeps the URL up to date.

<Framework only="vue">

It returns a computed ref. Pass a ref or getter if the route can change:

```vue
<script setup>
import { useResolvedRoute } from "@adminui/inertia-routes";

const props = defineProps(["to"]);
const url = useResolvedRoute(() => props.to);
</script>

<template>
  <a :href="url">Link</a>
</template>
```

</Framework>

<Framework only="vue2">

It returns a computed ref:

```vue
<script setup>
import { useResolvedRoute } from "@adminui/inertia-routes/vue2";

const url = useResolvedRoute(["users.show", { user: 1 }]);
</script>

<template>
  <a :href="url">Link</a>
</template>
```

</Framework>

<Framework only="svelte">

It returns an object with a reactive `current` property. Pass a getter if the route can change:

```svelte
<script>
  import { useResolvedRoute } from "@adminui/inertia-routes/svelte";

  const { to } = $props();
  const url = useResolvedRoute(() => to);
</script>

<a href={url.current}>Link</a>
```

</Framework>
