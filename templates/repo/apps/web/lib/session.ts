import { headers } from "next/headers";
import { getAuth } from "./auth";

export interface Session {
  userId: string;
  name: string;
  email: string;
}

// Resolve the current session from the incoming request cookies. Returns null
// when signed out. better-auth resolves the session inside a request-state
// async scope; a transient failure is retried rather than 500-ing.
const SESSION_ATTEMPTS = 3;

function isTransientSessionError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return (
    message.includes("request state") ||
    message.includes("runWithRequestState") ||
    message.includes("Failed to get session")
  );
}

export async function getSession(): Promise<Session | null> {
  const auth = await getAuth();
  const requestHeaders = new Headers(await headers());

  for (let attempt = 0; attempt < SESSION_ATTEMPTS; attempt++) {
    try {
      const result = await auth.api.getSession({ headers: requestHeaders });
      if (!result?.user) return null;
      return {
        userId: result.user.id,
        name: result.user.name,
        email: result.user.email,
      };
    } catch (error) {
      if (!isTransientSessionError(error)) throw error;
      if (attempt === SESSION_ATTEMPTS - 1) return null;
      await new Promise((resolve) => setTimeout(resolve, 20 * (attempt + 1)));
    }
  }
  return null;
}
