import fs from "node:fs"
import path from "node:path"
import chalk from "chalk"
import inquirer from "inquirer"
import {
	detectProviders,
	getProvider,
	providerSkillDir,
	type Scope
} from "./providers.js"
import { SKILL_FILES } from "./skill.generated.js"

export interface InstallSkillOptions {
	/** Project root (used for project scope). */
	root: string
	/** Home directory (used for global scope). */
	home: string
	scope: Scope
	/** Explicit provider ids; when omitted, detected harnesses are used. */
	providers?: string[]
	/** Overwrite without prompting. */
	force?: boolean
	/** Prompt before overwriting changed files (default true). */
	prompt?: boolean
}

export interface ProviderInstallResult {
	provider: string
	label: string
	dir: string
	status: "installed" | "updated" | "up-to-date" | "skipped"
}

/**
 * Write the embedded startupkit skill into each provider's skill folder.
 * Content ships with the CLI, so this needs no network access.
 */
export async function installSkill(
	options: InstallSkillOptions
): Promise<ProviderInstallResult[]> {
	const { root, home, scope, force = false, prompt = true } = options

	let ids = options.providers
	if (!ids || ids.length === 0) {
		const detected = detectProviders(root, home, scope)
		ids = detected.length > 0 ? detected : ["agents"]
	}

	// Global scope can only target providers that define a global path.
	const selected = ids
		.map((id) => getProvider(id))
		.filter((provider): provider is NonNullable<typeof provider> => {
			if (!provider) return false
			if (scope === "global" && !provider.global) return false
			return true
		})

	const results: ProviderInstallResult[] = []

	for (const provider of selected) {
		const dir = providerSkillDir(provider, scope, root, home)
		const files = Object.entries(SKILL_FILES).map(([rel, content]) => ({
			path: path.join(dir, rel),
			content
		}))

		const exists = fs.existsSync(dir)
		const allSame =
			exists &&
			files.every(
				(file) =>
					fs.existsSync(file.path) &&
					fs.readFileSync(file.path, "utf8") === file.content
			)

		if (allSame) {
			results.push({
				provider: provider.id,
				label: provider.label,
				dir,
				status: "up-to-date"
			})
			continue
		}

		if (exists && !force) {
			let overwrite = false
			if (prompt && process.stdin.isTTY) {
				const answer = await inquirer.prompt<{ overwrite: boolean }>([
					{
						type: "confirm",
						name: "overwrite",
						message: `${provider.label} skill differs (${path.relative(root, dir)}). Overwrite?`,
						default: false
					}
				])
				overwrite = answer.overwrite
			}
			if (!overwrite) {
				results.push({
					provider: provider.id,
					label: provider.label,
					dir,
					status: "skipped"
				})
				continue
			}
		}

		for (const file of files) {
			fs.mkdirSync(path.dirname(file.path), { recursive: true })
			fs.writeFileSync(file.path, file.content)
		}

		results.push({
			provider: provider.id,
			label: provider.label,
			dir,
			status: exists ? "updated" : "installed"
		})
	}

	return results
}

/** Print a compact summary; no-ops when nothing was selected. */
export function reportSkillInstall(
	results: ProviderInstallResult[],
	root: string
): void {
	for (const result of results) {
		const rel = path.relative(root, result.dir) || result.dir
		const where = chalk.gray(rel)
		if (result.status === "up-to-date") {
			console.log(
				chalk.gray(`• ${result.label} skill already up to date ${where}`)
			)
		} else if (result.status === "skipped") {
			console.log(
				chalk.yellow(
					`• ${result.label} skill skipped ${chalk.gray("(pass --force)")}`
				)
			)
		} else {
			console.log(
				chalk.green(`✓ ${result.status} ${result.label} skill ${where}`)
			)
		}
	}
}
