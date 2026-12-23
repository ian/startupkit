#!/usr/bin/env node

import { realpathSync } from "node:fs"
import { pathToFileURL } from "node:url"
import { Command } from "commander"
import { agents } from "./commands/agents.js"
import { init } from "./commands/init.js"
import { socialSearch } from "./commands/social.js"

export function createProgram(): Command {
	const program = new Command()
		.name("startupkit")
		.description(
			"Scaffold SaaS apps, install agent guides, and search X locally"
		)

	program
		.command("init")
		.description("Scaffold a SaaS app from the bundled StartupKit template")
		.argument("[name]", "Project name (used for the folder)")
		.option(
			"-r, --repo <source>",
			"Template source override (user/repo[#branch])"
		)
		.option("-d, --dir <path>", "Destination directory override")
		.option("--no-install", "Skip dependency installation")
		.action(async (name, options) => {
			await init({ name, ...options })
		})

	program
		.command("agents")
		.description("Install or refresh AGENTS.md and the StartupKit agent skill")
		.option("-d, --dir <path>", "Target directory (default: current directory)")
		.option("-f, --force", "Overwrite existing files without prompting")
		.option("--stack", "Include the scaffold-specific guide")
		.option("--out", "Print the guide without writing files")
		.option("-p, --providers <list>", "Comma-separated skill targets")
		.option("-s, --scope <scope>", "Skill install scope: project or global")
		.option("--no-skills", "Skip installing the StartupKit skill")
		.action(async (options) => {
			await agents(options)
		})

	program
		.command("social")
		.description("Read-only social research")
		.command("search")
		.description(
			"Search recent public X posts directly with X_BEARER_TOKEN and return JSON"
		)
		.argument("<query>", "X search query")
		.option("--since <id>", "Only posts newer than this X post ID")
		.option(
			"--cursor <cursor>",
			"Continue with nextCursor and the same query, --since and --limit"
		)
		.option("-l, --limit <number>", "Posts per page (10–100, default 25)")
		.action(async (query, options) => {
			await socialSearch({ query, ...options })
		})

	return program
}

if (
	process.argv[1] &&
	pathToFileURL(realpathSync(process.argv[1])).href === import.meta.url
) {
	await createProgram().parseAsync()
}
