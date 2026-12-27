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
let jwks: ReturnType<JoseModule["createRemoteJWKSet"]> | null = null;

const getJose = (): Promise<JoseModule> => {
  if (!josePromise) {
    const dynamicImport = new Function('return import("jose")') as () => Promise<JoseModule>;
    josePromise = dynamicImport();
  }
  return josePromise;
};

const getJWKS = async () => {
  const { createRemoteJWKSet } = await getJose();
  if (!jwks) {
    jwks = createRemoteJWKSet(new URL(env.BETTER_AUTH_JWKS_URL));
  }
  return jwks;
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
    const keySet = await getJWKS();
    const { payload } = await jwtVerify(token, keySet);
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
