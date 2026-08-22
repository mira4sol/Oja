import type { NextFunction, Request, Response } from "express";
import type { ZodType } from "zod";
import { ValidationError } from "../types/errors";

export function validateBody<T>(schema: ZodType<T>) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      const fields: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (typeof key === "string" && !fields[key]) {
          fields[key] = issue.message;
        }
      }
      const messages = Object.values(fields);
      next(new ValidationError(
        messages.length === 1 ? messages[0] : messages.join(" ") || "Check the highlighted fields.",
        { fields },
      ));
      return;
    }

    req.body = parsed.data;
    next();
  };
}
