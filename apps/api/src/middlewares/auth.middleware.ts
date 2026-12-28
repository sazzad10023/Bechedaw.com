import { createPublicKey, verify as cryptoVerify } from "crypto";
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

interface Jwk {
  kid?: string;
  kty?: string;
  crv?: string;
  x?: string;
  [key: string]: unknown;
}

const jwksCache = new Map<string, { keys: Jwk[]; fetchedAt: number }>();
const JWKS_CACHE_MS = 10 * 60 * 1000;

const fetchJwks = async (url: string): Promise<Jwk[]> => {
  const cached = jwksCache.get(url);
  if (cached && Date.now() - cached.fetchedAt < JWKS_CACHE_MS) {
    return cached.keys;
  }
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`JWKS fetch failed: ${response.status} ${url}`);
  }
  const body = (await response.json()) as { keys?: Jwk[] };
  const keys = body.keys ?? [];
  jwksCache.set(url, { keys, fetchedAt: Date.now() });
  return keys;
};

const decodeJsonPart = (part: string): Record<string, unknown> =>
  JSON.parse(Buffer.from(part, "base64url").toString("utf8")) as Record<
    string,
    unknown
  >;

/**
 * Verify a BetterAuth JWT (EdDSA / Ed25519) against a JWKS endpoint
 * using only Node's crypto. The previous jose dynamic import failed
 * inside the Vercel serverless bundle, which rejected every token.
 */
const verifyJwt = async (
  token: string,
  jwksUrl: string
): Promise<{ sub?: string }> => {
  const [headerPart, payloadPart, signaturePart] = token.split(".");
  if (!headerPart || !payloadPart || !signaturePart) {
    throw new Error("Malformed JWT");
  }
  const header = decodeJsonPart(headerPart);
  const payload = decodeJsonPart(payloadPart);

  if (header.alg !== "EdDSA") {
    throw new Error(`Unsupported JWT alg: ${String(header.alg)}`);
  }
  if (typeof payload.exp === "number" && payload.exp * 1000 < Date.now()) {
    throw new Error("JWT expired");
  }

  const keys = await fetchJwks(jwksUrl);
  const jwk = keys.find((key) => key.kid === header.kid) ?? keys[0];
  if (!jwk) {
    throw new Error("No signing key in JWKS");
  }
  const publicKey = createPublicKey({
    key: { kty: jwk.kty, crv: jwk.crv, x: jwk.x },
    format: "jwk",
  });
  const valid = cryptoVerify(
    null,
    Buffer.from(`${headerPart}.${payloadPart}`),
    publicKey,
    Buffer.from(signaturePart, "base64url")
  );
  if (!valid) {
    throw new Error("JWT signature verification failed");
  }
  return { sub: typeof payload.sub === "string" ? payload.sub : undefined };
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
    const payload = decodeJsonPart(token.split(".")[1] ?? "");
    if (typeof payload.iss === "string") {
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

    let payload: { sub?: string } | null = null;
    let lastError: unknown = null;
    for (const jwksUrl of jwksCandidates(token)) {
      try {
        payload = await verifyJwt(token, jwksUrl);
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
    console.error(
      "Auth middleware error:",
      error instanceof Error ? error.message : error
    );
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
