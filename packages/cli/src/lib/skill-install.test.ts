import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { afterEach, beforeEach, describe, expect, it } from "vitest"
import { detectProviders, parseProviders, providerSkillDir } from "./providers"
import { SKILL_FILES } from "./skill.generated"
import { installSkill } from "./skill-install"

let root: string
let home: string

beforeEach(() => {
	root = fs.mkdtempSync(path.join(os.tmpdir(), "startupkit-skill-root-"))
	home = fs.mkdtempSync(path.join(os.tmpdir(), "startupkit-skill-home-"))
})

afterEach(() => {
	fs.rmSync(root, { recursive: true, force: true })
	fs.rmSync(home, { recursive: true, force: true })
})

describe("parseProviders", () => {
	it("parses a comma-separated list", () => {
		expect(parseProviders("claude, cursor")).toEqual(["claude", "cursor"])
	})

	it("dedupes", () => {
		expect(parseProviders("claude,claude")).toEqual(["claude"])
	})

	it("returns undefined when omitted", () => {
		expect(parseProviders(undefined)).toBeUndefined()
	})

	it("throws on unknown ids", () => {
		expect(() => parseProviders("claude,nope")).toThrow(/Unknown provider/)
	})
})

describe("detectProviders", () => {
	it("detects a harness folder in the project", () => {
		fs.mkdirSync(path.join(root, ".claude"), { recursive: true })
		expect(detectProviders(root, home, "project")).toContain("claude")
	})

	it("detects a global harness folder in home", () => {
		fs.mkdirSync(path.join(home, ".cursor"), { recursive: true })
		expect(detectProviders(root, home, "global")).toContain("cursor")
	})

	it("does not detect opencode just because ~/.config exists", () => {
		fs.mkdirSync(path.join(home, ".config"), { recursive: true })
		expect(detectProviders(root, home, "global")).not.toContain("opencode")
	})

	it("does not treat .github as a Copilot harness", () => {
		fs.mkdirSync(path.join(root, ".github"), { recursive: true })
		expect(detectProviders(root, home, "project")).not.toContain("github")
	})
})

describe("providerSkillDir", () => {
	it("resolves project and global paths", () => {
		const claude = {
			id: "claude",
			label: "Claude",
			project: ".claude/skills",
			global: ".claude/skills"
		}
		expect(providerSkillDir(claude, "project", root, home)).toBe(
			path.join(root, ".claude/skills/startupkit")
		)
		expect(providerSkillDir(claude, "global", root, home)).toBe(
			path.join(home, ".claude/skills/startupkit")
		)
	})
})

describe("installSkill", () => {
	it("writes the embedded skill into each provider folder", async () => {
		const results = await installSkill({
			root,
			home,
			scope: "project",
			providers: ["agents", "claude"]
		})

		expect(results.map((r) => r.status)).toEqual(["installed", "installed"])
		for (const dir of [
			path.join(root, ".agents/skills/startupkit"),
			path.join(root, ".claude/skills/startupkit")
		]) {
			for (const [rel, content] of Object.entries(SKILL_FILES)) {
				expect(fs.readFileSync(path.join(dir, rel), "utf8")).toBe(content)
			}
		}
	})

	it("is idempotent", async () => {
		await installSkill({ root, home, scope: "project", providers: ["agents"] })
		const results = await installSkill({
			root,
			home,
			scope: "project",
			providers: ["agents"]
		})
		expect(results[0].status).toBe("up-to-date")
	})

	it("defaults to the universal .agents location when nothing is detected", async () => {
		const results = await installSkill({ root, home, scope: "project" })
		expect(results).toHaveLength(1)
		expect(results[0].provider).toBe("agents")
		expect(
			fs.existsSync(path.join(root, ".agents/skills/startupkit/SKILL.md"))
		).toBe(true)
	})

	it("uses detected harnesses when providers are omitted", async () => {
		fs.mkdirSync(path.join(root, ".cursor"), { recursive: true })
		const results = await installSkill({ root, home, scope: "project" })
		expect(results.map((r) => r.provider)).toEqual(["cursor"])
	})

	it("installs into home for global scope", async () => {
		await installSkill({
			root,
			home,
			scope: "global",
			providers: ["claude"]
		})
		expect(
			fs.existsSync(path.join(home, ".claude/skills/startupkit/SKILL.md"))
		).toBe(true)
	})

	it("drops providers without a global path", async () => {
		const results = await installSkill({
			root,
			home,
			scope: "global",
			providers: ["github", "claude"]
		})
		expect(results.map((r) => r.provider)).toEqual(["claude"])
	})

	it("does not overwrite changed files without force", async () => {
		const dir = path.join(root, ".agents/skills/startupkit")
		fs.mkdirSync(dir, { recursive: true })
		fs.writeFileSync(path.join(dir, "SKILL.md"), "edited by hand\n")

		const results = await installSkill({
			root,
			home,
			scope: "project",
			providers: ["agents"]
		})
		expect(results[0].status).toBe("skipped")
		expect(fs.readFileSync(path.join(dir, "SKILL.md"), "utf8")).toBe(
			"edited by hand\n"
		)
	})

	it("overwrites with force", async () => {
		const dir = path.join(root, ".agents/skills/startupkit")
		fs.mkdirSync(dir, { recursive: true })
		fs.writeFileSync(path.join(dir, "SKILL.md"), "edited by hand\n")

		const results = await installSkill({
			root,
			home,
			scope: "project",
			providers: ["agents"],
			force: true
		})
		expect(results[0].status).toBe("updated")
		expect(fs.readFileSync(path.join(dir, "SKILL.md"), "utf8")).toBe(
			SKILL_FILES["SKILL.md"]
		)
	})
})
