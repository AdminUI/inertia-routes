#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { copyFileSync, rmSync, watch as fsWatch } from "node:fs";
import esbuild from "esbuild";

const watch = process.argv.slice(2).includes("--watch");
const outDir = "../../dist/svelte";
const ziggy = "../../vendor/tightenco/ziggy/src/js";

/**
 * Svelte libraries ship uncompiled runes and components, so that the consuming app can compile them for either the
 * client or the server. Ziggy comes from Composer rather than NPM, so it's bundled over the top of its re-export.
 */
const bundleZiggy = async () => {
	await esbuild.build({
		entryPoints: ["src/ziggy.ts"],
		outfile: `${outDir}/src/ziggy.js`,
		allowOverwrite: true,
		bundle: true,
		minify: true,
		format: "esm",
		platform: "browser",
		target: "es2022",
		alias: { ziggy },
	});
	copyFileSync(`${ziggy}/index.d.ts`, `${outDir}/types/ziggy.d.ts`);
};

const build = async () => {
	rmSync(outDir, { recursive: true, force: true });
	const args = ["--input", "src", "--output", outDir];
	const { status } = spawnSync("node_modules/.bin/svelte-package", args, { stdio: "inherit" });
	if (status !== 0) return false;
	await bundleZiggy();
	console.log("Built svelte package…");
	return true;
};

const succeeded = await build();

if (watch) {
	let timeout;
	fsWatch("src", { recursive: true }, () => {
		clearTimeout(timeout);
		timeout = setTimeout(build, 100);
	});
	console.log("Watching svelte package…");
} else if (!succeeded) {
	process.exit(1);
}
