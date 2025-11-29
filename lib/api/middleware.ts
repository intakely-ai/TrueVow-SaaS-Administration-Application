/**
 * API Middleware Utilities
 * 
 * Provides error handling, validation, and logging middleware for API routes
 */

import { NextRequest, NextResponse } from 'next/server';
import { ApiErrors, AppError } from './errors';
import { logger, logRequest } from './logger';
import { UserRole, hasPermission, hasRole, getUserRole } from '@/lib/rbac';
import { Permissions } from '@/lib/rbac';

/**
 * Error handler wrapper for API routes
 */
export function withErrorHandler(
  handler: (request: NextRequest, context?: any) => Promise<NextResponse>
) {
  return async (request: NextRequest, context?: any): Promise<NextResponse> => {
    const startTime = Date.now();
    const method = request.method;
    const path = request.nextUrl.pathname;

    try {
      const response = await handler(request, context);
      const duration = Date.now() - startTime;
      
      logRequest(method, path, response.status, duration);
      
      return response;
    } catch (error) {
      const duration = Date.now() - startTime;
      
      // Log error
      logger.error(
        `${method} ${path} - Error`,
        error instanceof Error ? error : new Error(String(error)),
        { duration }
      );

      // Handle known errors
      if (error instanceof AppError) {
        logRequest(method, path, error.statusCode, duration);
        return NextResponse.json(
          {
            error: {
              code: error.code,
              message: error.message,
              details: error.details,
              timestamp: new Date().toISOString(),
            },
          },
          { status: error.statusCode }
        );
      }

      // Handle validation errors (from Zod)
      if (error instanceof NextResponse) {
        logRequest(method, path, error.status, duration);
        return error;
      }

      // Handle unknown errors
      logRequest(method, path, 500, duration);
      return ApiErrors.INTERNAL_ERROR(
        process.env.NODE_ENV === 'development'
          ? error instanceof Error ? error.message : String(error)
          : 'An internal error occurred'
      );
    }
  };
}

/**
 * Authentication middleware
 */
export function withAuth(
  handler: (request: NextRequest, context?: any) => Promise<NextResponse>
) {
  return async (request: NextRequest, context?: any): Promise<NextResponse> => {
    // Import here to avoid circular dependencies
    const { getCurrentUser } = await import('@/lib/auth');
    
    const user = await getCurrentUser();
    
    if (!user) {
      return ApiErrors.UNAUTHORIZED();
    }

    // Add user to request context
    (request as any).user = user;

    return handler(request, context);
  };
}

/**
 * RBAC middleware - require specific permission
 */
export function withPermission(permission: typeof Permissions[keyof typeof Permissions]) {
  return (
    handler: (request: NextRequest, context?: any) => Promise<NextResponse>
  ) => {
    return async (request: NextRequest, context?: any): Promise<NextResponse> => {
      const user = (request as any).user;
      
      if (!user) {
        return ApiErrors.UNAUTHORIZED();
      }

      const hasAccess = await hasPermission(user.id, permission);
      
      if (!hasAccess) {
        return ApiErrors.FORBIDDEN(`Permission required: ${permission}`);
      }

      return handler(request, context);
    };
  };
}

/**
 * RBAC middleware - require specific role(s)
 */
export function withRole(...allowedRoles: UserRole[]) {
  return (
    handler: (request: NextRequest, context?: any) => Promise<NextResponse>
  ) => {
    return async (request: NextRequest, context?: any): Promise<NextResponse> => {
      const user = (request as any).user;
      
      if (!user) {
        return ApiErrors.UNAUTHORIZED();
      }

      const hasAccess = await hasRole(user.id, allowedRoles);
      
      if (!hasAccess) {
        return ApiErrors.FORBIDDEN(`Role required: ${allowedRoles.join(' or ')}`);
      }

      return handler(request, context);
    };
  };
}

/**
 * Combine multiple middleware functions
 */
export function compose(...middlewares: Array<(req: NextRequest, ctx?: any) => Promise<NextResponse> | NextResponse>) {
  return async (request: NextRequest, context?: any): Promise<NextResponse> => {
    let result: NextResponse | undefined;

    for (const middleware of middlewares) {
      result = await middleware(request, context);
      
      // If middleware returns a response, stop execution
      if (result instanceof NextResponse && result.status >= 400) {
        return result;
      }
    }

    return result || ApiErrors.INTERNAL_ERROR('No response from handler');
  };
}
