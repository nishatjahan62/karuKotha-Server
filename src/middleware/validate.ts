
import type { NextFunction, Request, Response } from 'express';
import { ZodError, type ZodType } from 'zod';
import { BadRequestError } from '../errors/HttpError';

interface ValidateSchemas {
  body?: ZodType;
  query?: ZodType;
  params?: ZodType;
}

// Convert Zod validation issues into one readable error.
function toBadRequest(error: ZodError): BadRequestError {
  const details = error.issues
    .map((issue) => `${issue.path.join('.') || 'input'}: ${issue.message}`)
    .join('; ');

  return new BadRequestError(`Validation failed — ${details}`);
}

// Validate request body, query and route parameters.
export function validate(
  schemas: ValidateSchemas,
): (req: Request, _res: Response, next: NextFunction) => void {
  return (req, _res, next) => {
    try {
      if (schemas.body) {
        req.body = schemas.body.parse(req.body);
      }

      if (schemas.params) {
        req.params = schemas.params.parse(req.params) as Request['params'];
      }

      if (schemas.query) {
        // Express 5 exposes req.query as a getter.
        Object.defineProperty(req, 'query', {
          value: schemas.query.parse(req.query),
          writable: true,
          enumerable: true,
          configurable: true,
        });
      }

      next();
    } catch (error) {
      if (error instanceof ZodError) {
        next(toBadRequest(error));
        return;
      }

      next(error);
    }
  };
}
