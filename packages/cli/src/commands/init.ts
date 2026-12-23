import fs, { existsSync } from "node:fs"
import os from "node:os"
import path from "node:path"
import { fileURLToPath } from "node:url"
import chalk from "chalk"
import degit from "degit"
import inquirer from "inquirer"
import { installSkill, reportSkillInstall } from "../lib/skill-install.js"
import { exec } from "../lib/system.js"

/** Default template source: the blank SaaS starter in this repo. */
export const DEFAULT_TEMPLATE_SOURCE = "ian/startupkit/templates/repo"
const bundledTemplate = fileURLToPath(new URL("./template/", import.meta.url))

/**
 * Normalize a degit source. Accepts "user/repo", "user/repo#branch",
 * "user/repo/templates/repo", or a full "user/repo/templates/repo#branch".
 */
export function buildDegitSource(repoBase: string): string {
	if (repoBase.includes("/templates/repo")) return repoBase
	if (repoBase.includes("#")) {
		const [userRepo, branch] = repoBase.split("#")
		return `${userRepo}/templates/repo#${branch}`
	}
	return `${repoBase}/templates/repo`
}

export function slugify(input: string): string {
	return input
		.toLowerCase()
		.replace(/\s+/g, "-")
		.replace(/_/g, "-")
		.replace(/[^\w-]+/g, "")
		.replace(/-+/g, "-")
		.replace(/^-+|-+$/g, "")
}

export interface ResolveDestDirOptions {
	dir?: string
	name: string
	cwd: string
}

/** --dir wins; otherwise the slugified project name in the current directory. */
export function resolveDestDir(options: ResolveDestDirOptions): string {
	if (options.dir) return path.resolve(options.cwd, options.dir)
	return path.resolve(options.cwd, slugify(options.name))
}

export interface InitOptions {
	name?: string
	repo?: string
	dir?: string
	install?: boolean
}

export async function init(props: InitOptions = {}): Promise<void> {
	const source = props.repo ? buildDegitSource(props.repo) : undefined

	// Project name: flag or prompt.
	let projectName = props.name
	if (!projectName) {
		const answer = await inquirer.prompt<{ name: string }>([
			{
				type: "input",
				name: "name",
				message: "Project name:",
				validate: (input: string) =>
					input.trim().length > 0 || "Please enter a project name"
			}
		])
		projectName = answer.name
	}
	const slug = slugify(projectName)
	if (!slug) {
		console.error(chalk.red("✗ Project name produced an empty folder name."))
		return
	}

	const destDir = resolveDestDir({
		dir: props.dir,
		name: projectName,
		cwd: process.cwd()
	})
	if (existsSync(destDir)) {
		console.error(
			chalk.red(
				`✗ Directory already exists: ${destDir}. Choose another name or --dir.`
			)
		)
		return
	}

	console.log(`\n${chalk.bold(`Creating ${chalk.cyan(slug)}`)}`)
	console.log(
		chalk.gray(
			`  template: ${source ?? `bundled from ${DEFAULT_TEMPLATE_SOURCE}`}\n`
		)
	)

	try {
		if (source) {
			await degit(source).clone(destDir)
		} else {
			await fs.promises.cp(bundledTemplate, destDir, { recursive: true })
			await fs.promises.rename(
				path.join(destDir, "gitignore.template"),
				path.join(destDir, ".gitignore")
			)
		}
		console.log(chalk.green(`✓ Template copied to ${destDir}`))
	} catch (error) {
		console.error(chalk.red("✗ Failed to fetch template."))
		if (source) {
			console.error(chalk.gray(`  Check the template source: ${source}`))
		}
		throw error
	}

	// Init a fresh git history for the new project.
	try {
		await exec(`git init -q`, { cwd: destDir, stdio: "ignore" })
		await exec(`git add -A`, { cwd: destDir, stdio: "ignore" })
		await exec(`git commit -q -m "Initial commit from startupkit template"`, {
			cwd: destDir,
			stdio: "ignore"
		})
		console.log(chalk.green("✓ Git repository initialized"))
	} catch {
		console.log(chalk.yellow("⚠ git not available — skipped git init"))
	}

	// Best-effort dependency install.
	if (props.install !== false) {
		try {
			console.log(chalk.gray("\nInstalling dependencies (bun)…"))
			await exec(`bun install`, { cwd: destDir, stdio: "inherit" })
			console.log(chalk.green("✓ Dependencies installed"))
		} catch {
			console.log(
				chalk.yellow("⚠ bun not available — run `bun install` manually")
			)
		}
	}

	// Agent skill — write the embedded startupkit skill into the universal
	// `.agents/skills/` location (what scaffolded projects ship today). Users
	// fan out to their harnesses later with `startupkit agents`. Offline-safe:
	// the payload ships with the CLI, so there is no fetch and no token needed.
	try {
		console.log(chalk.gray("\nInstalling startupkit agent skill…"))
		const results = await installSkill({
			root: destDir,
			home: os.homedir(),
			scope: "project",
			providers: ["agents"],
			force: true
		})
		reportSkillInstall(results, destDir)
	} catch {
		console.log(
			chalk.yellow(
				"⚠ Could not install the agent skill — run `startupkit agents` in the project later"
			)
		)
	}

	console.log(`\n${chalk.bold("Next steps")}`)
	console.log(`  cd ${path.relative(process.cwd(), destDir) || "."}`)
	console.log(`  cp apps/web/.env.example apps/web/.env.local`)
	console.log(`  cp apps/web/.dev.vars.example apps/web/.dev.vars`)
	console.log(chalk.gray("  # add BETTER_AUTH_SECRET to both (must match)"))
	console.log(`  bun run dev`)
	console.log(chalk.gray("\nFull setup (D1, Stripe, deploy): see README.md\n"))
}
