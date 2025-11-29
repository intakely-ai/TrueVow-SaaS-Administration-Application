/**
 * API Request Validation
 * 
 * Provides Zod-based validation for API requests
 */

import { z } from 'zod';
import { NextRequest } from 'next/server';
import { ApiErrors } from './errors';

/**
 * Common validation schemas
 */
export const CommonSchemas = {
  // Pagination
  pagination: z.object({
    limit: z.coerce.number().int().min(1).max(100).default(100),
    offset: z.coerce.number().int().min(0).default(0),
  }),

  // UUID
  uuid: z.string().uuid(),

  // Tenant ID
  tenantId: z.string().min(1),

  // Email
  email: z.string().email(),

  // Phone
  phone: z.string().regex(/^\+?[1-9]\d{1,14}$/),

  // Date
  date: z.string().datetime().or(z.date()),

  // Status enums
  accountStatus: z.enum(['active', 'suspended', 'cancelled', 'trial']),
  subscriptionStatus: z.enum(['active', 'cancelled', 'past_due', 'trialing']),
};

/**
 * Validate query parameters
 */
export async function validateQuery<T extends z.ZodTypeAny>(
  request: NextRequest,
  schema: T
): Promise<z.infer<T>> {
  const searchParams = request.nextUrl.searchParams;
  const params = Object.fromEntries(searchParams.entries());
  
  try {
    return await schema.parseAsync(params);
  } catch (error) {
    if (error instanceof z.ZodError) {
      const response = ApiErrors.VALIDATION_ERROR(
        'Invalid query parameters',
        error.errors
      );
      // Throw as NextResponse so middleware can catch it
      throw response;
    }
    throw error;
  }
}

/**
 * Validate request body
 */
export async function validateBody<T extends z.ZodTypeAny>(
  request: NextRequest,
  schema: T
): Promise<z.infer<T>> {
  try {
    const body = await request.json();
    return await schema.parseAsync(body);
  } catch (error) {
    if (error instanceof z.ZodError) {
      const response = ApiErrors.VALIDATION_ERROR(
        'Invalid request body',
        error.errors
      );
      throw response;
    }
    if (error instanceof SyntaxError) {
      throw ApiErrors.BAD_REQUEST('Invalid JSON in request body');
    }
    throw error;
  }
}

/**
 * Validate path parameters
 */
export function validateParams<T extends z.ZodTypeAny>(
  params: Record<string, string | string[] | undefined>,
  schema: T
): z.infer<T> {
  try {
    // Convert params to plain object
    const plainParams: Record<string, string> = {};
    for (const [key, value] of Object.entries(params)) {
      if (typeof value === 'string') {
        plainParams[key] = value;
      } else if (Array.isArray(value) && value.length > 0) {
        plainParams[key] = value[0];
      }
    }
    
    return schema.parse(plainParams);
  } catch (error) {
    if (error instanceof z.ZodError) {
      const response = ApiErrors.VALIDATION_ERROR(
        'Invalid path parameters',
        error.errors
      );
      throw response;
    }
    throw error;
  }
}

/**
 * Validation middleware wrapper
 */
export function withValidation<TQuery extends z.ZodTypeAny, TBody extends z.ZodTypeAny>(
  options: {
    query?: TQuery;
    body?: TBody;
    params?: z.ZodTypeAny;
  }
) {
  return async (
    request: NextRequest,
    context?: { params?: Record<string, string | string[] | undefined> }
  ) => {
    const validated: {
      query?: z.infer<TQuery>;
      body?: z.infer<TBody>;
      params?: any;
    } = {};

    if (options.query) {
      validated.query = await validateQuery(request, options.query);
    }

    if (options.body) {
      validated.body = await validateBody(request, options.body);
    }

    if (options.params && context?.params) {
      validated.params = validateParams(context.params, options.params);
    }

    return validated;
  };
}

