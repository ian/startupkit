---
name: startupkit
description: Scaffold a SaaS app, maintain its agent guide, or search public X posts with the local StartupKit CLI.
---

# StartupKit

## Install

One command, any project — installs this skill for every coding agent present:

```bash
npx skills add ian/startupkit --skill startupkit
```

## Choose a workflow

| User request | Start here |
| ------------ | ---------- |
| "Start a new SaaS app" or "refresh the StartupKit agent guide" | Use the CLI from [the public repository](https://github.com/ian/startupkit). |
| "Find public X posts about a product" | Use the local X search command with your own X bearer token. |

## Scaffolding a new app (Stack)

```bash
startupkit init <project-name>
```

Scaffolds a blank SaaS starter into `./<slug>/` from
`ian/startupkit/templates/repo`:

- Next.js 16 App Router on Cloudflare Workers (OpenNext)
- better-auth (email OTP + optional Google OAuth) on Cloudflare D1
- Stripe billing (checkout, customer portal, webhook sync)
- Transactional email (Cloudflare Email binding + React Email)
- shadcn-style UI, Tailwind 4, next-intl, vitest, tester.army e2e, CI
- `/brandkit` brand kit: paste-ready directory copy, brand assets, submission
  tracker (public, noindex). This is scaffold collateral; use the Launch
  workflow below to prepare and track directory submissions.
  `bun run brandkit:assets` regenerates assets.

Options: `-d, --dir <path>` (destination override), `-r, --repo <user/repo[#branch]>`
(template source override), `--no-install` (skip `bun install`).

### Refreshing the agent guide

There are two flavors of the guide, from one source:

- **Default guide** — tool-agnostic defaults for **any** project: how we work,
  Linear workflow + etiquette, the git-worktree workflow, SDLC/ADLC, and
  boundaries. Installed by `startupkit agents`.
- **Stack guide** — the default guide **plus** a `## StartupKit Stack` section
  (commands, environment, layout). It ships in the scaffold and installs with
  `startupkit agents --stack`.

```bash
startupkit agents              # default guide; prompts before overwriting
startupkit agents --force      # overwrite without prompting
startupkit agents --stack      # write the Stack superset instead
startupkit agents --out        # print the guide to stdout; writes nothing
startupkit agents --out --stack # print the Stack superset
```

`agents` also installs the embedded `startupkit` skill into each harness's
skill folder (Claude Code, Cursor, Codex, OpenCode, Gemini CLI, GitHub Copilot,
Hermes). `startupkit init` does the same for new projects. The payload ships
with the CLI, so this needs no network access.

- `-p, --providers <list>` — target specific harnesses instead of auto-detecting
  the ones present: `agents` (Codex / universal), `claude`, `cursor`,
  `opencode`, `gemini`, `github`, `hermes`.
- `-s, --scope <scope>` — `project` (default, into this repo) or `global`
  (into your home directory).
- `--no-skills` — write only the guide.

Writes `AGENTS.md` + `CLAUDE.md` into the project and ensures `.worktrees/` is
gitignored. Content ships with the CLI (offline-safe). Use it to add the guide
to a project that predates it, or to pull in updates. `-d, --dir <path>` targets
a directory other than the current one.

`agents` replaces the whole file. When a project already has an `AGENTS.md` with
its own conventions, don't clobber it. Run `startupkit agents --out` (add
`--stack` if it uses the Stack) to get the canonical guide, then merge it into
the existing file yourself — refresh StartupKit's sections and keep the
project's own. `CLAUDE.md` is just `@AGENTS.md`, so it needs no merging.

### Verify and rebrand the scaffold

The scaffold gets a fresh git history. After scaffolding:

1. `cd <project>`
2. `cp apps/web/.env.example apps/web/.env.local` and
   `cp apps/web/.dev.vars.example apps/web/.dev.vars`
3. Generate a secret: `openssl rand -base64 32` → set `BETTER_AUTH_SECRET`
   to the same value in both files.
4. `bun run dev` (app on :3000, email preview on :3001).
5. For D1, Stripe, and deploy setup, read the project's `README.md`.
6. Rebrand `/brandkit`: edit `apps/web/lib/site.ts` (name, url, one-liner,
   tagline ≤10 words, short ≤60 chars, socials), rewrite the long
   descriptions in `apps/web/app/brandkit/page.tsx`, swap `public/favicon.svg`,
   then `bun run brandkit:assets` (Chrome headless; screenshots need the app
   running — `BRANDKIT_BASE_URL=http://localhost:3000`). It ships describing
   StartupKit itself; nothing StartupKit-specific should remain.

Do not commit `.env.local` or `.dev.vars`; they are gitignored.

## Search X locally

Use `startupkit social search` to find recent public X posts when the user asks.
It calls X directly with an app-only `X_BEARER_TOKEN` in the local environment.
Keep the token out of chat and logs. See the [CLI reference](references/cli.md)
for pagination. Use the [outreach skill](https://github.com/ian/startupkit/tree/main/skills/startupkit-outreach) to
turn relevant results into draft replies for the user to review.
