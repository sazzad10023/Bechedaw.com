import { jwtClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient({
  // Always talk to the origin the page was loaded from. Using a fixed
  // NEXT_PUBLIC_APP_URL breaks the session cookie whenever the site is
  // opened on a different domain (preview/deployment URL): sign-in sets
  // the cookie on that other domain, so get-session sees no session and
  // protected pages bounce back to /login.
  baseURL:
    typeof window !== "undefined"
      ? window.location.origin
      : process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
  plugins: [jwtClient()],
});

export const { signIn, signUp, signOut, useSession } = authClient;
