import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { existsSync, mkdtempSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { test } from "node:test"
import { fileURLToPath } from "node:url"

test("the built CLI scaffolds a project from its bundled template", () => {
	const cwd = mkdtempSync(join(tmpdir(), "startupkit-smoke-"))
	const cli = fileURLToPath(new URL("../dist/cli.js", import.meta.url))
	try {
		execFileSync(process.execPath, [cli, "init", "My SaaS", "--no-install"], {
			cwd
		})
		for (const file of [
			".gitignore",
			"package.json",
			"AGENTS.md",
			"apps/web/.env.example",
			"apps/web/.dev.vars.example",
			"apps/web/app/brandkit/page.tsx",
			".agents/skills/startupkit/SKILL.md",
			".agents/skills/startupkit/references/cli.md"
		]) {
			assert.ok(existsSync(join(cwd, "my-saas", file)), `missing ${file}`)
		}
	} finally {
		rmSync(cwd, { recursive: true, force: true })
	}
})
