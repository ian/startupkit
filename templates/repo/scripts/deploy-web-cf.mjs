#!/usr/bin/env node

// Deploy apps/web to Cloudflare: build with OpenNext, upload a worker version,
// then shift traffic to it (gradual-rollout style, instant at 100%).

import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const webRoot = fileURLToPath(new URL("../apps/web", import.meta.url));

function run(args, { capture = false } = {}) {
  const result = spawnSync("bunx", args, {
    cwd: webRoot,
    encoding: "utf8",
    stdio: capture ? ["inherit", "pipe", "inherit"] : "inherit",
  });
  if (capture && result.stdout) {
    process.stdout.write(result.stdout);
  }
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
  return result.stdout ?? "";
}

run(["opennextjs-cloudflare", "build"]);
const uploadOut = run(["opennextjs-cloudflare", "upload"], { capture: true });
const match = uploadOut.match(/Worker Version ID:\s*([0-9a-f-]{36})/i);
if (!match) {
  console.error("Could not parse Worker Version ID from opennextjs-cloudflare upload.");
  process.exit(1);
}

run(["wrangler", "versions", "deploy", `${match[1]}@100`, "--yes"]);
