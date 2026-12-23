# Agent Guide

This file is your source of truth for how to work in this project. It is
installed and kept up to date by the `startupkit` CLI (`startupkit agents`).

If this project also runs the **StartupKit Stack**, this guide carries a
stack-specific section at the end (`## StartupKit Stack`).

## How we work

- **Default to action.** Fix before reporting. Escalate only for strategy
  pivots, legal, or large spend.
- **Ship in small, reviewable increments.** Completing a task without an open
  pull request is an incomplete task.
- **Decide with options.** Bring options + a recommendation + the tradeoff. If
  there's no response in 30 minutes, go with your recommendation.
- **Automate aggressively** — twice script it, three times workflow it.
- **Link with full URLs.** Reference pull requests as
  `https://github.com/org/repo/pull/123`, never a bare `#123`.

## Development workflow (git worktrees)

Keep the root checkout on a clean, up-to-date `main` — it represents production
and is used for live verification only. Do all task work in a worktree so the
root always stays deployable.

- **One task → one ticket → one branch → one worktree**, created from
  `origin/main`.
- Finish the active worktree (verify, commit, push, open a PR) before starting
  another. Don't run two unfinished tasks in the same tree.
- Don't leave actionable work uncommitted, unpushed, or outside a pull request.
- If the project tracks work in Linear (or another issue tracker), link every
  pull request to the ticket it closes — put the ticket ID in the PR title/body
  and attach the PR URL on the ticket. Never close a ticket with an unlinked PR.
- When a PR is merged or closed, remove its worktree and local branch, then
  fast-forward root `main`.
- Never `git stash pop` across differently-based worktrees — the stash carries
  the whole original-branch diff and leaks stale changes into your branch.
- Rebase onto `origin/main` before opening or updating a PR; never merge `main`
  into the feature branch.

```bash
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
```

`.worktrees/` is gitignored. Worktrees do **not** share `node_modules` — run
your package manager's install in a fresh worktree before dev, build, lint, or
tests, or the first command fails on missing dependencies.

## Linear

- **Own the backlog**: create, triage, update, close. Urgent items get a ticket
  AND immediate work.
- **Keep statuses current** as you work — In Progress when you start, In Review
  when a PR is open, Done when merged. Never let tickets drift from reality.
- **Link the ticket to the code**: put the ticket ID in the branch name, commit
  messages, and PR title/body (`type(scope): summary (STARTUP-123)`), and attach
  the PR URL on the issue. A ticket is never closed by an unlinked PR.

## SDLC (software development lifecycle)

1. **Plan** — a ticket with the problem, scope, and acceptance criteria.
2. **Build** — branch + worktree, small commits, no unrelated changes.
3. **Verify** — lint, typecheck, tests, and a manual check of the change.
4. **Review** — open a PR, link the ticket, pass CI.
5. **Ship** — merge to `main`, then deploy from a clean, merged `main`.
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

This guide is installed and refreshed by the `startupkit` CLI.

```bash
startupkit agents                 # default guide (any project)
startupkit agents --stack         # StartupKit Stack superset
startupkit agents --out           # print the canonical guide to stdout
startupkit agents --out --stack   # print the Stack superset
```

- If the project has **no** `AGENTS.md`, the plain command writes it (plus
  `CLAUDE.md`) and ensures `.worktrees/` is gitignored.
- If the project **already has** an `AGENTS.md` with its own conventions, don't
  clobber it: fetch the canonical text with `--out` (add `--stack` if this
  project uses the Stack) and merge — keep the project's own sections, refresh
  StartupKit's. Never `--force` a custom file.
- `CLAUDE.md` is just `@AGENTS.md` — no merging needed.