import { fileURLToPath } from "node:url";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { defineConfig } from "vitest/config";

const alias = { ziggy: fileURLToPath(new URL("../../vendor/tightenco/ziggy/src/js/index.js", import.meta.url)) };
const server = { deps: { inline: [/@inertiajs\/svelte/] } };

export default defineConfig({
	test: {
		projects: [
			{
				plugins: [svelte()],
				resolve: { alias, conditions: ["browser", "svelte"] },
				test: {
					name: "client",
					environment: "jsdom",
					globals: true,
					include: ["tests/*.test.ts"],
					exclude: ["tests/*.ssr.test.ts"],
					server,
				},
			},
			{
				plugins: [svelte()],
				resolve: { alias },
				test: {
					name: "ssr",
					environment: "node",
					globals: true,
					include: ["tests/*.ssr.test.ts"],
					server,
				},
			},
		],
	},
});
