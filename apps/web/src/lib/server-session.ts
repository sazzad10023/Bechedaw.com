import { auth } from "./auth";

/**
 * Session lookup for server layouts that never crashes the page.
 *
 * On Vercel a warm serverless instance can hold a MongoDB connection
 * whose topology was closed while idle; BetterAuth then throws
 * "Failed to get session" and the whole dashboard shows an
 * Application error. Retry once, and if the database is still
 * unreachable report "unknown" so the layout can fall back to the
 * session-cookie check the middleware already performed. API routes
 * still verify the JWT and role for every data request.
 */
export type ServerSessionResult =
  | { state: "signed-in" }
  | { state: "signed-out" }
  | { state: "unknown" };

export async function getServerSessionState(
  requestHeaders: Headers
): Promise<ServerSessionResult> {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const session = await auth.api.getSession({ headers: requestHeaders });
      return session ? { state: "signed-in" } : { state: "signed-out" };
    } catch (error) {
      console.error(
        `getSession failed (attempt ${attempt + 1}):`,
        error instanceof Error ? error.message : error
      );
      if (attempt === 0) {
        await new Promise((resolve) => setTimeout(resolve, 300));
      }
    }
  }
  return { state: "unknown" };
}

export function hasSessionCookie(requestHeaders: Headers): boolean {
  const cookie = requestHeaders.get("cookie") ?? "";
  return (
    cookie.includes("__Secure-better-auth.session_token=") ||
    cookie.includes("better-auth.session_token=")
  );
}
