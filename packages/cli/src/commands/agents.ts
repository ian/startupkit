import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import chalk from "chalk"
import inquirer from "inquirer"
import {
	AGENTS_MD,
	CLAUDE_MD,
	STACK_AGENTS_MD
} from "../lib/agents-md.generated.js"
import { parseProviders } from "../lib/providers.js"
import { installSkill, reportSkillInstall } from "../lib/skill-install.js"

export interface AgentsOptions {
	dir?: string
	force?: boolean
	out?: boolean
	stack?: boolean
	providers?: string
	scope?: string
	skills?: boolean
}

function guideFor(stack: boolean): string {
	return stack ? STACK_AGENTS_MD : AGENTS_MD
}

function filesFor(stack: boolean): { name: string; content: string }[] {
	return [
		{ name: "AGENTS.md", content: guideFor(stack) },
		{ name: "CLAUDE.md", content: CLAUDE_MD }
	]
}

/** True when .gitignore already ignores `.worktrees/`. */
export function ignoresWorktrees(gitignore: string): boolean {
	return /^[ \t]*\.worktrees\/?[ \t]*$/m.test(gitignore)
}

/**
 * Install or refresh the agent guide (AGENTS.md + CLAUDE.md) in a project, and
 * make sure `.worktrees/` is gitignored. Content ships with the CLI so it works
 * without network access.
 *
 * The default guide is tool-agnostic and safe for any project. Pass `--stack`
 * to write the StartupKit Stack superset (default guide + scaffold-specific
 * section). With `--out`, print the guide to stdout and write nothing, so a
 * running agent can merge it into an existing, project-specific AGENTS.md
 * instead of overwriting it.
 */
export async function agents(options: AgentsOptions = {}): Promise<void> {
	if (options.out) {
		process.stdout.write(`${guideFor(Boolean(options.stack)).trimEnd()}\n`)
		return
	}

	const targetDir = path.resolve(process.cwd(), options.dir ?? ".")

	if (!fs.existsSync(targetDir)) {
		console.error(chalk.red(`✗ No such directory: ${targetDir}`))
		return
	}

	console.log(
		`\n${chalk.bold("Agent guide")} ${chalk.gray(`→ ${targetDir}`)}\n`
	)

	for (const file of filesFor(Boolean(options.stack))) {
		const filePath = path.join(targetDir, file.name)
		const content = `${file.content.trimEnd()}\n`
		const existing = fs.existsSync(filePath)
			? fs.readFileSync(filePath, "utf8")
			: null

		if (existing === content) {
			console.log(chalk.gray(`• ${file.name} already up to date`))
			continue
		}

		if (existing !== null && !options.force) {
			const { overwrite } = await inquirer.prompt<{ overwrite: boolean }>([
				{
					type: "confirm",
					name: "overwrite",
					message: `${file.name} differs from the current guide. Overwrite?`,
					default: false
				}
			])
			if (!overwrite) {
				console.log(
					chalk.yellow(`• ${file.name} skipped ${chalk.gray("(pass --force)")}`)
				)
				continue
			}
		}

		fs.writeFileSync(filePath, content)
		console.log(
			chalk.green(`✓ ${existing === null ? "created" : "updated"} ${file.name}`)
		)
	}

	const scope = options.scope === "global" ? "global" : "project"

	if (scope === "project") {
		const gitignorePath = path.join(targetDir, ".gitignore")
		if (!fs.existsSync(gitignorePath)) {
			fs.writeFileSync(gitignorePath, ".worktrees/\n")
			console.log(chalk.green("✓ added .worktrees/ to .gitignore"))
		} else {
			const gitignore = fs.readFileSync(gitignorePath, "utf8")
			if (!ignoresWorktrees(gitignore)) {
				const suffix = gitignore.endsWith("\n") ? "" : "\n"
				fs.appendFileSync(
					gitignorePath,
					`${suffix}\n# git worktrees (see AGENTS.md)\n.worktrees/\n`
				)
				console.log(chalk.green("✓ added .worktrees/ to .gitignore"))
			}
		}
	}

	if (options.skills !== false) {
		try {
			const results = await installSkill({
				root: targetDir,
				home: os.homedir(),
				scope,
				providers: parseProviders(options.providers),
				force: options.force
			})
			console.log(chalk.bold("\nAgent skill"))
			reportSkillInstall(results, targetDir)
		} catch (error) {
			console.error(chalk.red(`✗ ${(error as Error).message}`))
		}
	}

	console.log(
		chalk.gray(
			"\nAgents read AGENTS.md automatically. See it for the workflow.\n"
		)
	)
}
