import type { E2EConfig } from "e2e";
import { web } from "@e2e-dev/web";

// Browser end-to-end tests — tester.army e2e (https://tester.army/e2e).
//
// The runner boots the full local stack (D1 migrate + `next dev`) through
// scripts/e2e-start.mjs, then drives the real UI in Chromium. The suite is
// deterministic (no agent.* steps), so it needs no model provider. Add
// `agents.default.model` below when you introduce agent steps; read the e2e
// skill (`npx e2e guide`) and the docs before writing them.
//
// Locally, an already-running e2e stack on this port is reused (set
// E2E_REUSE=0 to force the runner to start its own). CI ignores reuseExisting
// and always spawns.
const port = Number(process.env.E2E_PORT ?? 3100);
const url = process.env.APP_URL ?? `http://localhost:${port}`;

export default {
  // First compile of a cold `next dev` can take a while; keep tests generous.
  timeout: 180_000,
  // One worker: a cold dev server compiles routes on demand, and parallel
  // tests racing those compiles is the main source of flake. CI defaults to 1.
  workers: 1,
  targets: [
    {
      engine: web(),
      app: {
        url,
        command: {
          executable: "node",
          args: ["../../scripts/e2e-start.mjs"],
          reuseExisting: process.env.E2E_REUSE !== "0",
          // The runner strips env vars down to PATH, HOME, and the temp dir, so
          // the port has to be forwarded explicitly to reach the boot script.
          env: { E2E_PORT: String(port) },
          startupTimeout: 300_000,
        },
        // A response here means the boot script has applied migrations, started
        // `next dev`, and warmed every route the suite navigates to.
        readyUrl: `${url}/signin`,
      },
    },
  ],
  // agents: {
  //   default: { model: openrouter(process.env.E2E_MODEL ?? "openai/gpt-4o-mini") },
  // },
} satisfies E2EConfig;
