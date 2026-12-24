# Setting Inertia Routes up in Your App

In your InertiaJS app's entry file, you should install Inertia Routes like so:

<Framework only="vue">

::: code-group

```js [Inertia v3]
import { inertiaRoutes } from "@adminui/inertia-routes";

createInertiaApp({
  layout: () => DefaultLayout,
  withApp(app) {
    app
      .use(vuetify) //
      .use(inertiaRoutes, { global: false })
      .use(vuetifyRoutesPlugin);
  },
});
```

```js [Inertia v2]
// app.js
import { useInertiaRoutes } from "@adminui/inertia-routes";

createInertiaApp({
  setup({ el, App, props, plugin }) {
    const inertiaRoutesPlugin = useInertiaRoutes(props);

    createApp({ render: () => h(App, props) })
      .use(plugin)
      .use(inertiaRoutesPlugin)
      .mount(el);
  },
});
```

:::

</Framework>

<Framework only="vue2">

```js
// app.js
import Vue from "vue";
import { createInertiaApp } from "@inertiajs/vue2";
import { useInertiaRoutes } from "@adminui/inertia-routes/vue2";

createInertiaApp({
  resolve: (name) => require(`./Pages/${name}`),
  setup({ el, App, props, plugin }) {
    Vue.use(plugin);
    Vue.use(useInertiaRoutes(props));

    new Vue({
      render: (h) => h(App, props),
    }).$mount(el);
  },
});
```

This adds `$route` to every component. To add a `route` method as well, pass `{ mixin: true }` as the second argument to `Vue.use`.

</Framework>

<Framework only="svelte">

```js
// app.js
import { createInertiaApp } from "@inertiajs/svelte";
import { inertiaRoutes } from "@adminui/inertia-routes/svelte";

createInertiaApp({
  withApp(context, { page }) {
    inertiaRoutes(context, { page });
  },
});
```

If you use the `setup` option instead, create the context yourself:

```js
import { mount } from "svelte";

createInertiaApp({
  setup({ el, App, props }) {
    const context = new Map();
    inertiaRoutes(context, { page: props.initialPage });
    mount(App, { target: el, props, context });
  },
});
```

</Framework>

<Framework only="vue svelte">

## With Server-Side Rendering

<Framework only="vue">

From Inertia v3 onwards, SSR should work out-of-the-box when using the Inertia Vite plugin, there is no longer a need for a separate `ssr.js` file.

However, if you do have an SSR entry file, the installation method is exactly the same:

```js
// ssr.js
import { inertiaRoutes } from "@adminui/inertia-routes";

createServer((page) =>
  createInertiaApp({
    page,
    render: renderToString,
    resolve: (name) => resolvePageComponent(`./pages/${name}.vue`, import.meta.glob("./pages/**/*.vue")),
    setup({ app, props, plugin }) {
      return createSSRApp({
        render: () => h(app, props),
      })
        .use(plugin)
        .use(inertiaRoutes);
    },
  }),
);
```

</Framework>

<Framework only="svelte">

The setup above works for server-side rendering too, there's nothing else to add.

</Framework>

</Framework>
