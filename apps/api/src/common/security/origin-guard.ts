import type { NextFunction, Request, Response } from 'express';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export function originGuard(allowedOrigins: string[]) {
  const allowed = new Set(allowedOrigins);

  return (request: Request, response: Response, next: NextFunction) => {
    const origin = request.headers.origin;

    if (SAFE_METHODS.has(request.method) || !origin || allowed.has(origin)) return next();
    response.status(403).json({ statusCode: 403, message: 'Origem não permitida.' });
  };
}
