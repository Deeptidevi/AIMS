import type { NextFunction, Request, Response } from "express";
import type { ZodTypeAny } from "zod";
import { ValidationError } from "../utils/errors.js";

interface ValidationSchemas {
  body?: ZodTypeAny;
  query?: ZodTypeAny;
  params?: ZodTypeAny;
}

export function validateRequest(schemas: ValidationSchemas) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const errors: Record<string, unknown> = {};

    if (schemas.params) {
      const parsed = schemas.params.safeParse(req.params);
      if (!parsed.success) {
        errors.params = parsed.error.flatten();
      } else {
        req.params = parsed.data as Request["params"];
      }
    }

    if (schemas.query) {
      const parsed = schemas.query.safeParse(req.query);
      if (!parsed.success) {
        errors.query = parsed.error.flatten();
      } else {
        req.query = parsed.data as Request["query"];
      }
    }

    if (schemas.body) {
      const parsed = schemas.body.safeParse(req.body);
      if (!parsed.success) {
        errors.body = parsed.error.flatten();
      } else {
        req.body = parsed.data;
      }
    }

    if (Object.keys(errors).length > 0) {
      next(new ValidationError("Request validation failed", errors));
      return;
    }

    next();
  };
}
