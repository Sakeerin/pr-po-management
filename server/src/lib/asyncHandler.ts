import { Request, Response, NextFunction, RequestHandler } from 'express';

/**
 * Wraps an async route handler so that any thrown error (including Prisma errors)
 * is forwarded to Express's global error middleware via next(err).
 * Eliminates repetitive try/catch boilerplate across route files.
 */
export const asyncHandler = (
  fn: (req: any, res: Response, next: NextFunction) => Promise<unknown>,
): RequestHandler => {
  return (req: Request, res: Response, next: NextFunction) => {
    fn(req, res, next).catch(next);
  };
};
