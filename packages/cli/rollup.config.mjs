import { cpSync, readFileSync, renameSync, rmSync } from "node:fs"
import { basename, dirname, resolve as pathResolve } from "node:path"
import { fileURLToPath } from "node:url"
import commonjs from "@rollup/plugin-commonjs"
import json from "@rollup/plugin-json"
import resolve from "@rollup/plugin-node-resolve"
import commandPlugin from "rollup-plugin-command"
import esbuild from "rollup-plugin-esbuild"

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)
const pkg = JSON.parse(
	readFileSync(pathResolve(__dirname, "package.json"), "utf-8")
)
const external = Object.keys({
	...pkg.dependencies,
	...pkg.devDependencies
})

export default {
	input: ["src/cli.ts"],
	output: [
		{
			dir: "dist/",
			format: "esm"
		}
	],
	external,
	plugins: [
		resolve({
			extensions: [".js", ".ts", ".json"]
		}),
		commonjs(),
		json(),
		esbuild({
			include: /\.[jt]sx?$/, // default, inferred from `loaders` option
			exclude: /node_modules/, // default
			sourceMap: true, // default
			minify: process.env.NODE_ENV === "production",
			target: "esnext", // default, or 'es20XX', 'esnext'
			tsconfig: "tsconfig.json", // default
			loaders: {
				".json": "json"
			},
			define: {
				"process.env.VERSION": JSON.stringify(pkg.version)
			}
		}),
		{
			name: "bundle-template",
			writeBundle() {
				const templateDir = pathResolve(__dirname, "dist/template")
				rmSync(templateDir, { recursive: true, force: true })
				cpSync(pathResolve(__dirname, "../../templates/repo"), templateDir, {
					recursive: true,
					filter(source) {
						const name = basename(source)
						if (name.startsWith(".env") || name.startsWith(".dev.vars")) {
							return name === ".env.example" || name === ".dev.vars.example"
						}
						return ![
							".git",
							".next",
							".open-next",
							".wrangler",
							"node_modules",
							"coverage",
							".worktrees"
						].includes(name)
					}
				})
				// npm pack excludes .gitignore.
				renameSync(
					pathResolve(templateDir, ".gitignore"),
					pathResolve(templateDir, "gitignore.template")
				)
			}
		},
		commandPlugin("chmod +x dist/cli.js")
	]
}
