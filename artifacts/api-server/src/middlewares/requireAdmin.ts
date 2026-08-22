import type { NextFunction, Request, Response } from 'express'
import { ForbiddenError, UnauthorizedError } from '../types/errors'

export const requireAdmin = (
  req: Request,
  _res: Response,
  next: NextFunction,
): void => {
  if (!req.user) {
    next(new UnauthorizedError())
    return
  }

  if (req.user.role !== 'admin') {
    next(new ForbiddenError('Admin access required'))
    return
  }

  next()
}
