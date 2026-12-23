#!/usr/bin/env node
// Boots the local stack the browser e2e suite runs against and keeps it up
// until the tester.army e2e runner stops it (see apps/web/e2e.config.ts).
//
// The runner starts one process, but this app needs two steps: apply the local
// D1 migrations, then `next dev`. This mirrors `bun run migrate` + `bun run
// dev:next` on an e2e-only port, so a run never collides with a developer's
// `bun run dev` on :3000.
import { execFileSync, spawn } from "node:child_process";
import { dirname, join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const webDir = join(root, "apps/web");
const PORT = Number(process.env.E2E_PORT ?? 3100);
const ORIGIN = `http://localhost:${PORT}`;
const SECRET =
  process.env.BETTER_AUTH_SECRET ?? "e2e-secret-not-for-production-0123456789ab";
const READY_TIMEOUT_MS = Number(process.env.E2E_READY_TIMEOUT_MS ?? 300_000);

const log = (msg) => console.log(`[e2e-start] ${msg}`);

log("applying local D1 migrations...");
execFileSync(
  "bunx",
  ["wrangler", "d1", "migrations", "apply", "DB", "--local", "--persist-to", ".wrangler/state"],
  { cwd: webDir, stdio: "inherit" },
);

log(`starting next dev on ${PORT}...`);
const server = spawn("bunx", ["next", "dev", "-p", String(PORT)], {
  cwd: webDir,
  detached: true,
  env: {
    ...process.env,
    BETTER_AUTH_URL: ORIGIN,
    BETTER_AUTH_SECRET: SECRET,
  },
  stdio: "inherit",
});

let shuttingDown = false;
function shutdown(why, code = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  log(`shutting down (${why})`);
  try {
    if (server.pid) process.kill(-server.pid, "SIGTERM");
  } catch {
    /* already gone */
  }
  setTimeout(() => process.exit(code), 1_000).unref();
}
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
server.on("exit", (code) => {
  if (!shuttingDown) shutdown(`next dev exited ${code}`, code || 1);
});

// `next dev` compiles routes on first hit, so warm the pages the suite
// navigates to before the runner releases tests. Status is irrelevant (a 404
// or a 307 still proves the module compiled); only a 5xx or a refused
// connection means "not warmed yet".
async function warm(path) {
  const deadline = Date.now() + READY_TIMEOUT_MS;
  for (;;) {
    let status = -1;
    try {
      const res = await fetch(`${ORIGIN}${path}`, { redirect: "manual" });
      await res.arrayBuffer();
      status = res.status;
    } catch {
      /* not listening yet */
    }
    if (status >= 0 && status < 500) {
      log(`warmed ${path} (${status})`);
      return;
    }
    if (Date.now() >= deadline) {
      shutdown(`warm route ${path} never served (last status ${status})`);
      process.exit(1);
    }
    await sleep(1_000);
  }
}
for (const path of ["/", "/signin", "/dashboard", "/brandkit"]) {
  await warm(path);
}

log(`stack ready at ${ORIGIN}`);

// Keep the process alive; the runner owns the lifetime and signals us to stop.
await new Promise(() => {});
