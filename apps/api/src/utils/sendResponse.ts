import type { Response } from "express";

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

interface ResponseOptions<T> {
  statusCode: number;
  message: string;
  data?: T;
  meta?: PaginationMeta;
}

export const sendResponse = <T>(
  res: Response,
  { statusCode, message, data, meta }: ResponseOptions<T>
): void => {
  res.status(statusCode).json({
    success: true,
    message,
    ...(data !== undefined ? { data } : {}),
    ...(meta !== undefined ? { meta } : {}),
  });
};
