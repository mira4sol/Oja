import type { NextFunction, Request, Response } from "express";
import { logger } from "../lib/logger";
import { usersService } from "../services/users";
import { UnauthorizedError } from "../types/errors";
import { resolvePrivyUser } from "../utils/privy";

function getIdentityToken(req: Request): string | undefined {
  const bearer = req.headers.authorization?.replace(/^Bearer\s+/i, "").trim();
  if (bearer) {
    return bearer;
  }

  const header = req.headers["privy-id-token"];
  if (typeof header === "string" && header.length > 0) {
    return header;
  }

  const cookie = req.cookies?.["privy-id-token"];
  if (typeof cookie === "string" && cookie.length > 0) {
    return cookie;
  }

  return undefined;
}

export const privyAuth = async (
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> => {
  const token = getIdentityToken(req);
  if (!token) {
    return next(new UnauthorizedError("Missing authorization token"));
  }

  try {
    const privyUser = await resolvePrivyUser(token);
    req.privyUser = privyUser;
    req.user = await usersService.syncFromPrivy(privyUser);
    next();
  } catch (error) {
    logger.warn({ err: error }, "Privy identity verification failed");
    next(new UnauthorizedError("Invalid or expired token"));
  }
};
