import type { NextFunction, Request, Response } from "express";
import { HTTP_STATUS } from "../constants/httpStatus";
import { AppError } from "../utils/AppError";

export const notFound = (req: Request, _res: Response, next: NextFunction): void => {
  next(new AppError(HTTP_STATUS.NOT_FOUND, `Route not found: ${req.method} ${req.originalUrl}`));
};
