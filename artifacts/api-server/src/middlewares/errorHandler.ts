import type { NextFunction, Request, Response } from "express";
import { logger } from "../lib/logger";
import { AppError } from "../types/errors";

function databaseHint(error: unknown): string | null {
  const text = error instanceof Error ? `${error.message} ${error.cause ?? ""}` : String(error);
  if (/relation ["']?tokens["']? does not exist/i.test(text)) {
    return "The tokens table is missing. From artifacts/api-server run: pnpm db:push";
  }
  if (/relation .* does not exist/i.test(text)) {
    return "A required database table is missing. From artifacts/api-server run: pnpm db:push";
  }
  return null;
}

export const errorHandler = (
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void => {
  if (error instanceof AppError) {
    res.status(error.statusCode).json({
      success: false,
      code: error.code,
      message: error.message,
      ...(error.details ? { details: error.details } : {}),
    });
    return;
  }

  logger.error({ err: error }, "Unhandled error");
  const dbHint = databaseHint(error);
  res.status(500).json({
    success: false,
    code: dbHint ? "DB_ERROR" : "INTERNAL_ERROR",
    message: dbHint ?? "An unexpected error occurred",
  });
};
