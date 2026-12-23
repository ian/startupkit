# StartupKit CLI reference

Run `startupkit --help` or `startupkit <command> --help` for flags. If you
are using a source checkout, build with `pnpm build` and run `pnpm startupkit`
from it or invoke the built `packages/cli/dist/cli.js` with Node.

| Command | Purpose |
| ------- | ------- |
| `startupkit init <name>` | Scaffold the bundled SaaS starter |
| `startupkit agents --dir <directory>` | Install AGENTS.md and the StartupKit skill |
| `startupkit social search <query> --limit <n>` | Search recent public X posts and print JSON |

## X search

Set an app-only `X_BEARER_TOKEN` with X Recent Search access in the local
environment. No StartupKit account or credits are needed.

Read posts from `data.posts`. For another page, pass `data.nextCursor` as
`--cursor` with the same query, `--since`, and `--limit`. After the last
page, pass the highest `data.newestId` as `--since` on the next run. Post IDs
are decimal strings; never compare them as floating-point numbers.
