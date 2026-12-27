import type { Response } from "express";

interface ResponseOptions<T> {
  statusCode: number;
  message: string;
  data?: T;
}

export const sendResponse = <T>(res: Response, { statusCode, message, data }: ResponseOptions<T>): void => {
  res.status(statusCode).json({
    success: true,
    message,
    ...(data !== undefined ? { data } : {}),
  });
};
