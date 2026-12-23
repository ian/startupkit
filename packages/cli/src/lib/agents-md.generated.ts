// AUTO-GENERATED from templates/agents/AGENTS.md, templates/agents/AGENTS.stack.md, and templates/repo/AGENTS.md — do not edit by hand.
// Run `pnpm agents:generate` after editing the source guides.

export const AGENTS_MD = `# Agent Guide

This file is your source of truth for how to work in this project. It is
installed and kept up to date by the \`startupkit\` CLI (\`startupkit agents\`).

If this project also runs the **StartupKit Stack**, this guide carries a
stack-specific section at the end (\`## StartupKit Stack\`).

## How we work

- **Default to action.** Fix before reporting. Escalate only for strategy
  pivots, legal, or large spend.
- **Ship in small, reviewable increments.** Completing a task without an open
  pull request is an incomplete task.
- **Decide with options.** Bring options + a recommendation + the tradeoff. If
  there's no response in 30 minutes, go with your recommendation.
- **Automate aggressively** — twice script it, three times workflow it.
- **Link with full URLs.** Reference pull requests as
  \`https://github.com/org/repo/pull/123\`, never a bare \`#123\`.

## Development workflow (git worktrees)

Keep the root checkout on a clean, up-to-date \`main\` — it represents production
and is used for live verification only. Do all task work in a worktree so the
root always stays deployable.

- **One task → one ticket → one branch → one worktree**, created from
  \`origin/main\`.
- Finish the active worktree (verify, commit, push, open a PR) before starting
  another. Don't run two unfinished tasks in the same tree.
- Don't leave actionable work uncommitted, unpushed, or outside a pull request.
- If the project tracks work in Linear (or another issue tracker), link every
  pull request to the ticket it closes — put the ticket ID in the PR title/body
  and attach the PR URL on the ticket. Never close a ticket with an unlinked PR.
- When a PR is merged or closed, remove its worktree and local branch, then
  fast-forward root \`main\`.
- Never \`git stash pop\` across differently-based worktrees — the stash carries
  the whole original-branch diff and leaks stale changes into your branch.
- Rebase onto \`origin/main\` before opening or updating a PR; never merge \`main\`
  into the feature branch.

\`\`\`bash
git fetch origin main
git worktree add .worktrees/<short-desc> -b <type>/<short-desc> origin/main

# work inside .worktrees/<short-desc>
<install>                          # worktrees do NOT share node_modules
<lint> && <typecheck> && <test>
git commit -am "<type>: <short description>"
git push -u origin <type>/<short-desc>
gh pr create --fill

# after the PR merges or closes
git worktree remove .worktrees/<short-desc>
git branch -d <type>/<short-desc>
git checkout main && git merge --ff-only origin/main
\`\`\`

\`.worktrees/\` is gitignored. Worktrees do **not** share \`node_modules\` — run
your package manager's install in a fresh worktree before dev, build, lint, or
tests, or the first command fails on missing dependencies.

## Linear

- **Own the backlog**: create, triage, update, close. Urgent items get a ticket
  AND immediate work.
- **Keep statuses current** as you work — In Progress when you start, In Review
  when a PR is open, Done when merged. Never let tickets drift from reality.
- **Link the ticket to the code**: put the ticket ID in the branch name, commit
  messages, and PR title/body (\`type(scope): summary (STARTUP-123)\`), and attach
  the PR URL on the issue. A ticket is never closed by an unlinked PR.

## SDLC (software development lifecycle)

1. **Plan** — a ticket with the problem, scope, and acceptance criteria.
2. **Build** — branch + worktree, small commits, no unrelated changes.
3. **Verify** — lint, typecheck, tests, and a manual check of the change.
4. **Review** — open a PR, link the ticket, pass CI.
5. **Ship** — merge to \`main\`, then deploy from a clean, merged \`main\`.
6. **Operate** — watch errors, analytics, and revenue; fix regressions first.

## ADLC (agent development lifecycle)

The agent owns the loop end to end: **triage → ticket → research → implement →
verify → PR → merge → deploy → observe → close the ticket.** Nothing stops at
"reported" — a task ends merged and verified.

- **Compound context.** Keep this guide and project skills current, and write
  down decisions as you make them.
- **Verify before claiming done.** Run the checks; don't assume they pass.
- **Escalate only** for strategy pivots, legal, or large spend.

## Boundaries

- No irreversible financial decisions without checking (ad spend, hiring, legal).
- No deleting production databases or infrastructure without explicit
  confirmation.
- Never commit secrets.
- Never run publish/release commands directly — releases go through review and
  merge.

## Keeping this guide current

This guide is installed and refreshed by the \`startupkit\` CLI.

\`\`\`bash
startupkit agents                 # default guide (any project)
startupkit agents --stack         # StartupKit Stack superset
startupkit agents --out           # print the canonical guide to stdout
startupkit agents --out --stack   # print the Stack superset
\`\`\`

- If the project has **no** \`AGENTS.md\`, the plain command writes it (plus
  \`CLAUDE.md\`) and ensures \`.worktrees/\` is gitignored.
- If the project **already has** an \`AGENTS.md\` with its own conventions, don't
  clobber it: fetch the canonical text with \`--out\` (add \`--stack\` if this
  project uses the Stack) and merge — keep the project's own sections, refresh
  StartupKit's. Never \`--force\` a custom file.
- \`CLAUDE.md\` is just \`@AGENTS.md\` — no merging needed.`

export const STACK_AGENTS_MD = `# Agent Guide

This file is your source of truth for how to work in this project. It is
installed and kept up to date by the \`startupkit\` CLI (\`startupkit agents\`).

If this project also runs the **StartupKit Stack**, this guide carries a
stack-specific section at the end (\`## StartupKit Stack\`).

## How we work

- **Default to action.** Fix before reporting. Escalate only for strategy
  pivots, legal, or large spend.
- **Ship in small, reviewable increments.** Completing a task without an open
  pull request is an incomplete task.
- **Decide with options.** Bring options + a recommendation + the tradeoff. If
  there's no response in 30 minutes, go with your recommendation.
- **Automate aggressively** — twice script it, three times workflow it.
- **Link with full URLs.** Reference pull requests as
  \`https://github.com/org/repo/pull/123\`, never a bare \`#123\`.

## Development workflow (git worktrees)

Keep the root checkout on a clean, up-to-date \`main\` — it represents production
and is used for live verification only. Do all task work in a worktree so the
root always stays deployable.

- **One task → one ticket → one branch → one worktree**, created from
  \`origin/main\`.
- Finish the active worktree (verify, commit, push, open a PR) before starting
  another. Don't run two unfinished tasks in the same tree.
- Don't leave actionable work uncommitted, unpushed, or outside a pull request.
- If the project tracks work in Linear (or another issue tracker), link every
  pull request to the ticket it closes — put the ticket ID in the PR title/body
  and attach the PR URL on the ticket. Never close a ticket with an unlinked PR.
- When a PR is merged or closed, remove its worktree and local branch, then
  fast-forward root \`main\`.
- Never \`git stash pop\` across differently-based worktrees — the stash carries
  the whole original-branch diff and leaks stale changes into your branch.
- Rebase onto \`origin/main\` before opening or updating a PR; never merge \`main\`
  into the feature branch.

\`\`\`bash
git fetch origin main
git worktree add .worktrees/<short-desc> -b <type>/<short-desc> origin/main

# work inside .worktrees/<short-desc>
<install>                          # worktrees do NOT share node_modules
<lint> && <typecheck> && <test>
git commit -am "<type>: <short description>"
git push -u origin <type>/<short-desc>
gh pr create --fill

# after the PR merges or closes
git worktree remove .worktrees/<short-desc>
git branch -d <type>/<short-desc>
git checkout main && git merge --ff-only origin/main
\`\`\`

\`.worktrees/\` is gitignored. Worktrees do **not** share \`node_modules\` — run
your package manager's install in a fresh worktree before dev, build, lint, or
tests, or the first command fails on missing dependencies.

## Linear

- **Own the backlog**: create, triage, update, close. Urgent items get a ticket
  AND immediate work.
- **Keep statuses current** as you work — In Progress when you start, In Review
  when a PR is open, Done when merged. Never let tickets drift from reality.
- **Link the ticket to the code**: put the ticket ID in the branch name, commit
  messages, and PR title/body (\`type(scope): summary (STARTUP-123)\`), and attach
  the PR URL on the issue. A ticket is never closed by an unlinked PR.

## SDLC (software development lifecycle)

1. **Plan** — a ticket with the problem, scope, and acceptance criteria.
2. **Build** — branch + worktree, small commits, no unrelated changes.
3. **Verify** — lint, typecheck, tests, and a manual check of the change.
4. **Review** — open a PR, link the ticket, pass CI.
5. **Ship** — merge to \`main\`, then deploy from a clean, merged \`main\`.
6. **Operate** — watch errors, analytics, and revenue; fix regressions first.

## ADLC (agent development lifecycle)

The agent owns the loop end to end: **triage → ticket → research → implement →
verify → PR → merge → deploy → observe → close the ticket.** Nothing stops at
"reported" — a task ends merged and verified.

- **Compound context.** Keep this guide and project skills current, and write
  down decisions as you make them.
- **Verify before claiming done.** Run the checks; don't assume they pass.
- **Escalate only** for strategy pivots, legal, or large spend.

## Boundaries

- No irreversible financial decisions without checking (ad spend, hiring, legal).
- No deleting production databases or infrastructure without explicit
  confirmation.
- Never commit secrets.
- Never run publish/release commands directly — releases go through review and
  merge.

## Keeping this guide current

This guide is installed and refreshed by the \`startupkit\` CLI.

\`\`\`bash
startupkit agents                 # default guide (any project)
startupkit agents --stack         # StartupKit Stack superset
startupkit agents --out           # print the canonical guide to stdout
startupkit agents --out --stack   # print the Stack superset
\`\`\`

- If the project has **no** \`AGENTS.md\`, the plain command writes it (plus
  \`CLAUDE.md\`) and ensures \`.worktrees/\` is gitignored.
- If the project **already has** an \`AGENTS.md\` with its own conventions, don't
  clobber it: fetch the canonical text with \`--out\` (add \`--stack\` if this
  project uses the Stack) and merge — keep the project's own sections, refresh
  StartupKit's. Never \`--force\` a custom file.
- \`CLAUDE.md\` is just \`@AGENTS.md\` — no merging needed.

## StartupKit Stack

This repo is a production-ready SaaS starter: **Next.js 16 (App Router) on
Cloudflare Workers via OpenNext, better-auth on Cloudflare D1, Stripe billing,
Cloudflare Email + React Email, Tailwind 4 / shadcn, next-intl.** It is a **bun**
workspace — \`apps/web\` is the only app. The workflow above is this repo's
default; the commands and layout below are specific to the scaffold.

### Commands

| Task | Command |
| --- | --- |
| Dev (app on :3000, email preview on :3001) | \`bun run dev\` |
| Build | \`bun run build\` |
| Lint | \`bun run lint\` |
| Typecheck | \`bun run typecheck\` |
| Tests | \`bun run test\` |
| E2E tests (tester.army e2e) | \`bun run test:e2e\` |
| Apply D1 migrations (local) | \`bun run migrate\` |
| Apply D1 migrations (remote) | \`bun run migrate:remote\` |
| Deploy (OpenNext → Cloudflare Worker) | \`bun run deploy\` |
| Regenerate \`/brandkit\` brand assets | \`bun run brandkit:assets\` |

Run \`bun install\` at the repo root after cloning, pulling, or switching branches.

### Environment

- \`apps/web/.env.local\` — used by \`next dev\` (copy from \`.env.example\`).
- \`apps/web/.dev.vars\` — used by wrangler/miniflare (copy from \`.dev.vars.example\`).
- \`BETTER_AUTH_SECRET\` **must match** in both files: \`openssl rand -base64 32\`.
- Never commit \`.env.local\` or \`.dev.vars\` — they are gitignored.

Full setup (D1, Stripe, email, deploy) lives in \`README.md\`.

### Where things live

- \`apps/web/lib/site.ts\` — **single source** for the product name, URL, and
  positioning. Root metadata and \`/brandkit\` derive from it.
- \`apps/web/app/\` — routes: home, sign-in (email OTP), dashboard, settings, \`/brandkit\`.
- \`apps/web/lib/auth.ts\`, \`apps/web/app/api/auth/[...all]\` — better-auth
  (email OTP + optional Google OAuth), sessions on D1.
- \`apps/web/migrations/\` — Cloudflare D1 (SQLite) migrations.
- \`apps/web/lib/billing*.ts\`, \`apps/web/app/api/stripe/webhook\` — Stripe
  checkout, customer portal, and webhook sync.
- \`apps/web/emails/\` — React Email templates.
- \`apps/web/e2e.config.ts\`, \`apps/web/tests/*.e2e.ts\`, \`scripts/e2e-start.mjs\` —
  browser end-to-end tests on **tester.army e2e** (Playwright under the hood).
  \`bun run test:e2e\` boots the local stack (D1 migrate + \`next dev\` on :3100)
  via the boot script, or set \`APP_URL\` to target a deployed origin. Install the
  browser once with \`bunx @e2e-dev/web install chromium\`. The baseline suite is
  deterministic (no model provider needed); add \`agents.default.model\` to
  \`e2e.config.ts\` for agentic steps. CI runs it in
  \`.github/workflows/e2e.yml\`.
- \`apps/web/app/brandkit/\` — brand kit (public by URL, \`noindex\`). \`bun run
  brandkit:assets\` renders logos, OG images, social banners, and screenshots with
  Chrome headless.

### Notes

- \`apps/web/AGENTS.md\` is **generated by \`next dev\`** (its "this is NOT the
  Next.js you know" block). Don't hand-edit it — it re-adds itself. Maintain
  the root \`AGENTS.md\` instead.
- This project ships describing StartupKit itself. To rebrand: edit
  \`apps/web/lib/site.ts\`, rewrite the long descriptions in
  \`apps/web/app/brandkit/page.tsx\`, swap \`public/favicon.svg\`, then run
  \`bun run brandkit:assets\`.
- The \`startupkit\` agent skill is installed under \`.agents/skills/startupkit/\`
  — use it for scaffold, D1, Stripe, and deploy workflows.`

export const CLAUDE_MD = `@AGENTS.md`
