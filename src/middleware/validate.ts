import type { NextFunction, Request, Response } from 'express';
import { ZodError, type ZodType } from 'zod';
import { BadRequestError } from '../errors/HttpError';

interface ValidateSchemas {
  body?: ZodType;
  query?: ZodType;
}

// Turns Zod issues into one readable 400 message using the same { error }
// shape as every other error response, so clients parse a single format
function toBadRequest(error: ZodError): BadRequestError {
  const details = error.issues
    .map((issue) => `${issue.path.join('.') || 'input'}: ${issue.message}`)
    .join('; ');
  return new BadRequestError(`Validation failed — ${details}`);
}

// Reusable input validation: parses body/query with the given schemas,
// replaces the request data with the parsed values, and forwards a 400
// when the input does not match what the route expects
export function validate(
  schemas: ValidateSchemas,
): (req: Request, _res: Response, next: NextFunction) => void {
  return (req, _res, next) => {
    try {
      if (schemas.body) {
        req.body = schemas.body.parse(req.body);
      }
      if (schemas.query) {
        // Express 5 exposes req.query as a getter with no setter, so a plain
        // assignment would throw — an own property shadows the getter instead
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
