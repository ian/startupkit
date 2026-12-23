import { getCloudflareContext } from "@opennextjs/cloudflare";

export async function getDb(): Promise<D1Database> {
  const { env } = await getCloudflareContext({ async: true });
  return env.DB;
}

export function shortId(): string {
  return crypto.randomUUID().replace(/-/g, "").slice(0, 12);
}
