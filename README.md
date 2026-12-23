# StartupKit

A SaaS starter, local CLI, and agent skills for building and launching a product.
The scaffold uses Next.js, Cloudflare Workers and D1, Better Auth, and optional
Stripe billing for your own app.

## Run from this repository

Requires Node.js 22, pnpm 10, and Bun if you plan to install or run the scaffold.

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm startupkit init "My SaaS"
```

The CLI uses the template bundled with its build. Add `--no-install` to
scaffold without running Bun. See [the scaffold README](templates/repo/README.md)
to configure D1, authentication, email, and deployment.

## Search X locally

Set `X_BEARER_TOKEN` in your environment to an app-only token with
[X Recent Search](https://docs.x.com/x-api/posts/search-recent-posts) access.
Keep the token out of shell history and committed files.

```sh
pnpm startupkit social search '"team wiki" -is:retweet' --limit 25
```

The CLI calls X directly and returns JSON with `data.posts`, optional
`data.newestId` and `data.nextCursor`, and `source: "live"`. No StartupKit
account, API key, or credits are needed. The command does not post or reply.
Use `--cursor` for the next page and `--since` to resume from a post ID.

## Agent skills and libraries

- [StartupKit](skills/startupkit/SKILL.md) covers the scaffold and the local CLI.
- [StartupKit Outreach](skills/startupkit-outreach/SKILL.md) covers finding
  relevant X posts and preparing replies for human review.
- [Auth](packages/auth), [Analytics](packages/analytics), and [SEO](packages/seo)
  are separate libraries. They do not need a StartupKit service account.

Run `pnpm startupkit agents --dir /path/to/project` to install the base agent
guide and skill into a project. To install either skill from GitHub, run
`npx skills add ian/startupkit --skill startupkit` or use
`--skill startupkit-outreach`.

## Development

```sh
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm test:scaffold
```

After editing the base skill or agent guides, run `pnpm skills:generate` or
`pnpm agents:generate` to update the CLI's embedded copies.
