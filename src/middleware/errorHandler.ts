import type { NextFunction, Request, Response } from 'express';
import { HttpError } from '../errors/HttpError';

interface ErrorWithStatus extends Error {
  statusCode?: number;
  status?: number;
}

function isHttpError(error: unknown): error is ErrorWithStatus {
  // Class-based errors from src/errors carry statusCode; the property check
  // keeps older duck-typed errors working through the same code path
  return (
    error instanceof HttpError ||
    (error instanceof Error && ('statusCode' in error || 'status' in error))
  );
}

function resolveStatusCode(error: unknown): number {
  if (isHttpError(error)) {
    const code = error.statusCode ?? error.status;
    if (typeof code === 'number' && code >= 400 && code < 600) {
      return code;
    }
  }
  return 500;
}

export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({
    error: 'Not Found',
    path: req.originalUrl,
  });
}

export function errorHandler(
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  
  const statusCode = resolveStatusCode(error);

  if (statusCode >= 500) {
    console.error(error);
  }

  const message =
    statusCode >= 500 || !isHttpError(error)
      ? 'Internal Server Error'
      : error.message;

  res.status(statusCode).json({ error: message });
}
