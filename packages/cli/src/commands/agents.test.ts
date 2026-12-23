import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { agents, ignoresWorktrees } from "./agents"

describe("ignoresWorktrees", () => {
	it("matches a bare .worktrees/ entry", () => {
		expect(ignoresWorktrees("node_modules\n.worktrees/\n")).toBe(true)
	})

	it("matches .worktrees without a trailing slash", () => {
		expect(ignoresWorktrees(".worktrees\n")).toBe(true)
	})

	it("matches with leading whitespace", () => {
		expect(ignoresWorktrees("  .worktrees/\n")).toBe(true)
	})

	it("ignores nested or commented paths", () => {
		expect(ignoresWorktrees("# .worktrees/\n")).toBe(false)
		expect(ignoresWorktrees("some/.worktrees/\n")).toBe(false)
	})

	it("is false when absent", () => {
		expect(ignoresWorktrees("node_modules\n.next/\n")).toBe(false)
	})
})

describe("agents", () => {
	let dir: string

	beforeEach(() => {
		dir = fs.mkdtempSync(path.join(os.tmpdir(), "startupkit-agents-"))
	})

	afterEach(() => {
		fs.rmSync(dir, { recursive: true, force: true })
	})

	it("writes AGENTS.md and CLAUDE.md", async () => {
		await agents({ dir, force: true })

		const agentsMd = fs.readFileSync(path.join(dir, "AGENTS.md"), "utf8")
		expect(agentsMd).toContain("Development workflow (git worktrees)")
		expect(agentsMd).toContain("## Linear")
		expect(agentsMd).not.toContain("### Commands")
		expect(agentsMd).not.toContain("### Where things live")
		expect(agentsMd.endsWith("\n")).toBe(true)

		expect(fs.readFileSync(path.join(dir, "CLAUDE.md"), "utf8")).toBe(
			"@AGENTS.md\n"
		)
	})

	it("adds .worktrees/ to an existing .gitignore only once", async () => {
		fs.writeFileSync(path.join(dir, ".gitignore"), "node_modules\n")

		await agents({ dir, force: true })
		await agents({ dir, force: true })

		const gitignore = fs.readFileSync(path.join(dir, ".gitignore"), "utf8")
		expect(gitignore.match(/^\.worktrees\/$/gm)).toHaveLength(1)
	})

	it("creates a missing .gitignore with .worktrees/", async () => {
		await agents({ dir, skills: false })

		expect(fs.readFileSync(path.join(dir, ".gitignore"), "utf8")).toBe(
			".worktrees/\n"
		)
	})

	it("--out prints the guide to stdout and writes nothing", async () => {
		const spy = vi.spyOn(process.stdout, "write").mockReturnValue(true)
		let printed = ""

		try {
			await agents({ dir, out: true })
			printed = spy.mock.calls.map((call) => String(call[0])).join("")
		} finally {
			spy.mockRestore()
		}

		expect(printed).toContain("Development workflow (git worktrees)")
		expect(printed.endsWith("\n")).toBe(true)

		expect(fs.existsSync(path.join(dir, "AGENTS.md"))).toBe(false)
		expect(fs.existsSync(path.join(dir, "CLAUDE.md"))).toBe(false)
		expect(fs.existsSync(path.join(dir, ".gitignore"))).toBe(false)
	})

	it("--stack writes the superset (default guide + scaffold section)", async () => {
		await agents({ dir, force: true, stack: true })

		const agentsMd = fs.readFileSync(path.join(dir, "AGENTS.md"), "utf8")
		expect(agentsMd).toContain("## Linear")
		expect(agentsMd).toContain("## StartupKit Stack")
		expect(agentsMd).toContain("### Commands")
	})

	it("--out --stack prints the superset", async () => {
		const spy = vi.spyOn(process.stdout, "write").mockReturnValue(true)
		let printed = ""

		try {
			await agents({ dir, out: true, stack: true })
			printed = spy.mock.calls.map((call) => String(call[0])).join("")
		} finally {
			spy.mockRestore()
		}

		expect(printed).toContain("## StartupKit Stack")
		expect(fs.existsSync(path.join(dir, "AGENTS.md"))).toBe(false)
	})

	it("installs the startupkit skill into the given providers", async () => {
		await agents({ dir, force: true, providers: "agents" })

		expect(
			fs.existsSync(path.join(dir, ".agents/skills/startupkit/SKILL.md"))
		).toBe(true)
	})

	it("--no-skills leaves the skill untouched", async () => {
		await agents({ dir, force: true, providers: "agents", skills: false })

		expect(fs.existsSync(path.join(dir, ".agents/skills"))).toBe(false)
	})
})
