import type { NextFunction, Request, RequestHandler, Response } from 'express';

export function createOriginMiddleware(trustedOrigin: string): RequestHandler {
  const allowedOrigin = new URL(trustedOrigin).origin;
  const unsafeMethods = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

  return (req: Request, res: Response, next: NextFunction) => {
    if (!unsafeMethods.has(req.method)) {
      return next();
    }

    const origin = req.get('origin');
    const fetchSite = req.get('sec-fetch-site');

    if (origin !== allowedOrigin || fetchSite === 'cross-site') {
      return res.status(403).json({
        statusCode: 403,
        message: 'Request origin is not allowed.',
      });
    }

    next();
  };
}
