# Installing Inertia Routes

Because it requires features provided to Laravel packages through composer, we distribute Inertia Routes through Packagist (the main Composer repository). So first, go to the root of your Laravel application and run the following:

```sh
composer require adminui/inertia-routes
```

> [!IMPORTANT]
> When requiring this package, you'll be asked to allow the **pixelfear/composer-dist-plugin** Composer plugin. This is used to download the JavaScript assets for the package and **must be accepted**.

## Choosing your framework

<FrameworkSwitch />

The examples in these docs follow the framework you choose here. You can change it at any time from the sidebar.

<Framework only="vue">

Requires `@inertiajs/vue3` v2 or v3. Everything is imported from `@adminui/inertia-routes`.

</Framework>

<Framework only="vue2">

Requires Vue 2.7 and `@inertiajs/vue2`. Everything is imported from `@adminui/inertia-routes/vue2`.

Vue 2 support covers routes only. The form helper, page resolver and Vuetify plugin need Vue 3.

</Framework>

<Framework only="svelte">

Requires Svelte 5 and `@inertiajs/svelte` v3. Everything is imported from `@adminui/inertia-routes/svelte`.

</Framework>

## Installing the JavaScript

Since we're not installing our JavaScript via the NPM repository, we need another way to add the package.

::: code-group

```sh [pnpm]
pnpm add ./vendor/adminui/inertia-routes
```

```sh [yarn]
yarn add ./vendor/adminui/inertia-routes
```

```sh [npm]
npm install ./vendor/adminui/inertia-routes
```

:::

<Framework only="vue">

### Peer dependencies

The Vue 3 package also needs `es-toolkit` in your project:

::: code-group

```sh [pnpm]
pnpm add es-toolkit
```

```sh [yarn]
yarn add es-toolkit
```

```sh [npm]
npm install es-toolkit
```

:::

</Framework>
