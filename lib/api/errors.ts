/**
 * Standardized API Error Handling
 * 
 * Provides consistent error responses across all API endpoints
 */

import { NextResponse } from 'next/server';

export interface ApiError {
  code: string;
  message: string;
  details?: any;
  timestamp?: string;
}

export class AppError extends Error {
  constructor(
    public statusCode: number,
    public code: string,
    message: string,
    public details?: any
  ) {
    super(message);
    this.name = 'AppError';
  }
}

/**
 * Standard error response format
 */
export function createErrorResponse(
  statusCode: number,
  code: string,
  message: string,
  details?: any
): NextResponse {
  const error: ApiError = {
    code,
    message,
    timestamp: new Date().toISOString(),
  };

  if (details) {
    error.details = details;
  }

  return NextResponse.json({ error }, { status: statusCode });
}

/**
 * Predefined error responses
 */
export const ApiErrors = {
  // Authentication & Authorization
  UNAUTHORIZED: (message = 'Authentication required') =>
    createErrorResponse(401, 'UNAUTHORIZED', message),
  
  FORBIDDEN: (message = 'Insufficient permissions') =>
    createErrorResponse(403, 'FORBIDDEN', message),
  
  // Not Found
  NOT_FOUND: (resource = 'Resource') =>
    createErrorResponse(404, 'NOT_FOUND', `${resource} not found`),
  
  // Validation
  VALIDATION_ERROR: (message: string, details?: any) =>
    createErrorResponse(400, 'VALIDATION_ERROR', message, details),
  
  // Server Errors
  INTERNAL_ERROR: (message = 'An internal error occurred') =>
    createErrorResponse(500, 'INTERNAL_ERROR', message),
  
  DATABASE_ERROR: (message = 'Database operation failed', details?: any) =>
    createErrorResponse(500, 'DATABASE_ERROR', message, details),
  
  // Rate Limiting
  RATE_LIMIT_EXCEEDED: (message = 'Rate limit exceeded') =>
    createErrorResponse(429, 'RATE_LIMIT_EXCEEDED', message),
  
  // Bad Request
  BAD_REQUEST: (message = 'Invalid request') =>
    createErrorResponse(400, 'BAD_REQUEST', message),
  
  // Conflict
  CONFLICT: (message = 'Resource conflict') =>
    createErrorResponse(409, 'CONFLICT', message),
};

/**
 * Success response helper
 */
export function createSuccessResponse<T>(data: T, statusCode = 200): NextResponse {
  return NextResponse.json({ data }, { status: statusCode });
}

/**
 * Paginated response helper
 */
export function createPaginatedResponse<T>(
  items: T[],
  total: number,
  limit: number,
  offset: number
): NextResponse {
  return NextResponse.json({
    data: items,
    pagination: {
      total,
      limit,
      offset,
      hasMore: offset + limit < total,
    },
  });
}

