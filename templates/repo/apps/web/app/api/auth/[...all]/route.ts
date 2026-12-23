import { getAuth } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const GET = handle;
export const POST = handle;

async function handle(request: Request) {
  const auth = await getAuth();
  return auth.handler(request);
}
