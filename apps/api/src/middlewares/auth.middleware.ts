import type { NextFunction, Request, Response } from "express";
import type { SellerStatus, UserRole } from "@bechedaw/contracts";
import env from "../config/env";
import { HTTP_STATUS } from "../constants/httpStatus";
import { User } from "../modules/user/user.model";
import { AppError } from "../utils/AppError";

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  sellerStatus?: SellerStatus;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

type JoseModule = typeof import("jose", { with: { "resolution-mode": "import" } });
let josePromise: Promise<JoseModule> | null = null;
const jwksCache = new Map<string, ReturnType<JoseModule["createRemoteJWKSet"]>>();

const getJose = (): Promise<JoseModule> => {
  if (!josePromise) {
    const dynamicImport = new Function('return import("jose")') as () => Promise<JoseModule>;
    josePromise = dynamicImport();
  }
  return josePromise;
};

const getJWKS = async (url: string) => {
  const { createRemoteJWKSet } = await getJose();
  let keySet = jwksCache.get(url);
  if (!keySet) {
    keySet = createRemoteJWKSet(new URL(url));
    jwksCache.set(url, keySet);
  }
  return keySet;
};

/**
 * JWKS locations to try, in order. The configured URL comes first; the
 * token issuer's own JWKS endpoint is the fallback so a misconfigured
 * BETTER_AUTH_JWKS_URL / WEB_URL in production cannot reject every
 * valid token. Only https issuers (or localhost in development) count.
 */
const jwksCandidates = (token: string): string[] => {
  const candidates = [env.BETTER_AUTH_JWKS_URL, `${env.WEB_URL}/api/auth/jwks`];
  try {
    const payloadPart = token.split(".")[1];
    const payload = JSON.parse(
      Buffer.from(payloadPart, "base64url").toString("utf8")
    ) as { iss?: string };
    if (payload.iss) {
      const issuer = new URL(payload.iss);
      const trusted =
        issuer.protocol === "https:" ||
        (env.NODE_ENV !== "production" && issuer.hostname === "localhost");
      if (trusted) {
        candidates.push(`${issuer.origin}/api/auth/jwks`);
      }
    }
  } catch {
    // Malformed token: verification below will reject it.
  }
  return [...new Set(candidates)];
};

export const verifyAuth = async (
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      throw new AppError(HTTP_STATUS.UNAUTHORIZED, "Authentication token is required");
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new AppError(HTTP_STATUS.UNAUTHORIZED, "Authentication token is empty");
    }

    const { jwtVerify } = await getJose();
    let payload: { sub?: string } | null = null;
    let lastError: unknown = null;
    for (const jwksUrl of jwksCandidates(token)) {
      try {
        const keySet = await getJWKS(jwksUrl);
        payload = (await jwtVerify(token, keySet)).payload;
        break;
      } catch (error) {
        lastError = error;
      }
    }
    if (!payload) {
      console.error(
        "JWT verification failed:",
        lastError instanceof Error ? lastError.message : lastError,
        "| JWKS URL:",
        env.BETTER_AUTH_JWKS_URL
      );
      throw new AppError(
        HTTP_STATUS.UNAUTHORIZED,
        "Invalid or expired authentication token"
      );
    }
    const userId = payload.sub;

    if (!userId) {
      throw new AppError(HTTP_STATUS.UNAUTHORIZED, "Invalid token subject");
    }

    const dbUser = await User.findById(userId).select(
      "name email role sellerStatus isBanned"
    );

    if (!dbUser) {
      throw new AppError(HTTP_STATUS.UNAUTHORIZED, "User account not found");
    }

    if (dbUser.isBanned) {
      throw new AppError(
        HTTP_STATUS.FORBIDDEN,
        "Your account has been suspended. Please contact support."
      );
    }

    req.user = {
      id: dbUser._id.toString(),
      email: dbUser.email,
      name: dbUser.name,
      role: dbUser.role,
      sellerStatus: dbUser.sellerStatus,
    };

    next();
  } catch (error) {
    if (error instanceof AppError) {
      next(error);
      return;
    }
    next(new AppError(HTTP_STATUS.UNAUTHORIZED, "Invalid or expired authentication token"));
  }
};

export const requireRole = (...allowedRoles: UserRole[]) => {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError(HTTP_STATUS.UNAUTHORIZED, "Authentication required"));
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(
        new AppError(
          HTTP_STATUS.FORBIDDEN,
          "You do not have permission to perform this action"
        )
      );
      return;
    }

    next();
  };
};

export const requireApprovedSeller = (
  req: Request,
  _res: Response,
  next: NextFunction
): void => {
  if (!req.user) {
    next(new AppError(HTTP_STATUS.UNAUTHORIZED, "Authentication required"));
    return;
  }

  if (req.user.role !== "seller") {
    next(new AppError(HTTP_STATUS.FORBIDDEN, "Seller access required"));
    return;
  }

  if (req.user.sellerStatus !== "approved") {
    next(
      new AppError(
        HTTP_STATUS.FORBIDDEN,
        "Your seller account is pending admin approval and cannot perform seller actions yet"
      )
    );
    return;
  }

  next();
};
