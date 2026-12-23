import fs from "node:fs"
import path from "node:path"

export type Scope = "project" | "global"

export interface Provider {
	/** Stable id used on --providers and in docs. */
	id: string
	/** Human label for prompts and output. */
	label: string
	/** Skill folder relative to the project root. */
	project: string
	/** Skill folder relative to the home directory. Omit when there is no global install. */
	global?: string
	/** Whether auto-detection may select this provider (default true). */
	detect?: boolean
}

/**
 * Where each harness expects skill folders, mirroring impeccable's provider
 * matrix (https://github.com/pbakaus/impeccable) so the same payload lands where
 * every tool discovers it. `.agents` is the Codex / universal location.
 */
export const PROVIDERS: Provider[] = [
	{
		id: "agents",
		label: "Codex / universal",
		project: ".agents/skills",
		global: ".agents/skills"
	},
	{
		id: "claude",
		label: "Claude Code",
		project: ".claude/skills",
		global: ".claude/skills"
	},
	{
		id: "cursor",
		label: "Cursor",
		project: ".cursor/skills",
		global: ".cursor/skills"
	},
	{
		id: "opencode",
		label: "OpenCode",
		project: ".opencode/skills",
		global: ".config/opencode/skills"
	},
	{
		id: "gemini",
		label: "Gemini CLI",
		project: ".gemini/skills",
		global: ".gemini/skills"
	},
	{
		id: "github",
		label: "GitHub Copilot",
		project: ".github/skills",
		// .github/ is present in nearly every repo (Actions, templates), so it
		// cannot signal Copilot. Install explicitly with --providers github.
		detect: false
	},
	{
		id: "hermes",
		label: "Hermes Agent",
		project: ".hermes/skills",
		global: ".hermes/skills"
	}
]

export const PROVIDER_IDS = PROVIDERS.map((provider) => provider.id)

export function getProvider(id: string): Provider | undefined {
	return PROVIDERS.find((provider) => provider.id === id)
}

/**
 * Parse a comma-separated --providers value. Unknown ids throw so a typo fails
 * loudly instead of silently installing nowhere.
 */
export function parseProviders(input?: string): string[] | undefined {
	if (!input) return undefined
	const ids = input
		.split(",")
		.map((id) => id.trim())
		.filter(Boolean)
	const unknown = ids.filter((id) => !getProvider(id))
	if (unknown.length > 0) {
		throw new Error(
			`Unknown provider(s): ${unknown.join(", ")}. Known: ${PROVIDER_IDS.join(", ")}`
		)
	}
	return [...new Set(ids)]
}

/** The harness root (the folder before /skills) for detection. */
function harnessRoot(dir: string): string {
	return dir.replace(/\/skills$/, "")
}

/** Absolute skill folder for a provider in a given scope. */
export function providerSkillDir(
	provider: Provider,
	scope: Scope,
	root: string,
	home: string
): string {
	const base = scope === "global" ? provider.global : provider.project
	if (!base) {
		throw new Error(
			`${provider.label} has no global install; use project scope`
		)
	}
	const home_ = scope === "global" ? home : root
	return path.join(home_, base, "startupkit")
}

/**
 * Providers whose harness is present — the project folder exists, or (for
 * global) the home folder exists. Detection is a heuristic: the harness folder
 * is usually created the first time a tool runs.
 */
export function detectProviders(
	root: string,
	home: string,
	scope: Scope
): string[] {
	const found = new Set<string>()
	for (const provider of PROVIDERS) {
		if (provider.detect === false) continue
		const base = scope === "global" ? provider.global : provider.project
		if (!base) continue
		const harness = path.join(
			scope === "global" ? home : root,
			harnessRoot(base)
		)
		if (fs.existsSync(harness)) found.add(provider.id)
	}
	return [...found]
}
