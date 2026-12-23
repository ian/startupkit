#!/usr/bin/env node
// Agent guides, two flavors, one canonical source each:
//
//   1. The default guide — `templates/agents/AGENTS.md` — installs into ANY
//      project via `startupkit agents`. Tool-agnostic: how we work, Linear,
//      worktrees, SDLC/ADLC, boundaries.
//   2. The Stack guide — the default guide PLUS the stack addendum
//      `templates/agents/AGENTS.stack.md` — the superset that ships in the
//      scaffold (`templates/repo/AGENTS.md`, copied verbatim by `init`).
//
// This script composes the Stack guide and embeds both flavors into the CLI so
// `startupkit agents` works offline. CI enforces no drift (`pnpm agents:check`).
//
// Run with `pnpm agents:generate`.

import { readFileSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const BASE = "templates/agents/AGENTS.md"
const STACK_ADDENDUM = "templates/agents/AGENTS.stack.md"
const STACK_OUT = "templates/repo/AGENTS.md"
const CLAUDE = "templates/repo/CLAUDE.md"
const OUT = "packages/cli/src/lib/agents-md.generated.ts"

function read(rel) {
	return readFileSync(join(root, rel), "utf8")
}

function escapeTemplate(str) {
	return str.replace(/\\/g, "\\\\").replace(/`/g, "\\`").replace(/\$\{/g, "\\${")
}

// Compose the Stack guide = default guide + stack addendum.
const base = read(BASE).trimEnd()
const addendum = read(STACK_ADDENDUM).trimEnd()
const stackGuide = `${base}\n\n${addendum}\n`

const claude = read(CLAUDE).trimEnd()

const tsFile = `// AUTO-GENERATED from ${BASE}, ${STACK_ADDENDUM}, and ${STACK_OUT} — do not edit by hand.
// Run \`pnpm agents:generate\` after editing the source guides.

export const AGENTS_MD = \`${escapeTemplate(base)}\`

export const STACK_AGENTS_MD = \`${escapeTemplate(stackGuide.trimEnd())}\`

export const CLAUDE_MD = \`${escapeTemplate(claude)}\`
`

const outputs = [
	[STACK_OUT, stackGuide],
	[OUT, tsFile]
]

let changed = false
for (const [rel, contents] of outputs) {
	let existing = null
	try {
		existing = readFileSync(join(root, rel), "utf8")
	} catch {
		existing = null
	}
	if (existing === contents) continue
	writeFileSync(join(root, rel), contents)
	changed = true
	console.log(`updated ${rel}`)
}

if (!changed) console.log("Agent guides already up to date.")