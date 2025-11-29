/**
 * API Test Helpers
 */

import { NextRequest } from 'next/server';

export const API_BASE = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

/**
 * Create a mock NextRequest
 */
export function createMockRequest(
  method: string = 'GET',
  url: string = '/',
  body?: any,
  headers?: Record<string, string>
): NextRequest {
  const fullUrl = url.startsWith('http') ? url : `${API_BASE}${url}`;
  const request = new NextRequest(fullUrl, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
    ...(body && { body: JSON.stringify(body) }),
  });

  return request;
}

/**
 * Create a mock request with query parameters
 */
export function createMockRequestWithQuery(
  method: string = 'GET',
  path: string = '/',
  queryParams?: Record<string, string>,
  body?: any
): NextRequest {
  const queryString = queryParams
    ? '?' + new URLSearchParams(queryParams).toString()
    : '';
  return createMockRequest(method, `${path}${queryString}`, body);
}

/**
 * Create a mock request with authentication
 */
export function createAuthenticatedRequest(
  method: string = 'GET',
  url: string = '/',
  body?: any,
  userId: string = 'test-user-id'
): NextRequest {
  return createMockRequest(method, url, body, {
    Authorization: `Bearer mock-token-${userId}`,
  });
}

/**
 * Assert error response format
 */
export function expectErrorResponse(response: any, statusCode: number, code?: string) {
  expect(response).toHaveProperty('error');
  expect(response.error).toHaveProperty('code');
  expect(response.error).toHaveProperty('message');
  expect(response.error).toHaveProperty('timestamp');
  
  if (code) {
    expect(response.error.code).toBe(code);
  }
}

/**
 * Assert success response format
 */
export function expectSuccessResponse(response: any, statusCode: number = 200) {
  expect(response).toHaveProperty('data');
}

/**
 * Assert paginated response format
 */
export function expectPaginatedResponse(response: any) {
  expect(response).toHaveProperty('data');
  expect(response).toHaveProperty('pagination');
  expect(response.pagination).toHaveProperty('total');
  expect(response.pagination).toHaveProperty('limit');
  expect(response.pagination).toHaveProperty('offset');
  expect(response.pagination).toHaveProperty('hasMore');
}

/**
 * Make actual HTTP request to API
 */
export async function makeApiRequest(
  url: string,
  options: {
    method?: string;
    headers?: Record<string, string>;
    body?: string | object;
  } = {}
): Promise<Response> {
  const fullUrl = url.startsWith('http') ? url : `${API_BASE}${url}`;
  
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  const body = typeof options.body === 'object' 
    ? JSON.stringify(options.body)
    : options.body;

  const response = await fetch(fullUrl, {
    method: options.method || 'GET',
    headers,
    ...(body && { body }),
  });

  return response;
}

