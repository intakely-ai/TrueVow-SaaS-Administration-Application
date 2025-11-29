# 📘 Error Handling & Validation Guide

**Date:** 2025-01-19  
**Status:** ✅ **IMPLEMENTED**

---

## 🎯 Overview

This guide explains how to use the new standardized error handling and validation utilities in API routes.

---

## 📦 New Utilities

### **1. Error Handling (`lib/api/errors.ts`)**

Provides standardized error responses:

```typescript
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors';

// Predefined errors
return ApiErrors.UNAUTHORIZED();
return ApiErrors.NOT_FOUND('Tenant');
return ApiErrors.VALIDATION_ERROR('Invalid input', details);
return ApiErrors.DATABASE_ERROR('Query failed', error);

// Success responses
return createSuccessResponse(data);
return createSuccessResponse(data, 201); // Created
return createPaginatedResponse(items, total, limit, offset);
```

### **2. Validation (`lib/api/validation.ts`)**

Provides Zod-based validation:

```typescript
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

// Query parameters
const querySchema = z.object({
  limit: CommonSchemas.pagination.shape.limit,
  offset: CommonSchemas.pagination.shape.offset,
  status: z.enum(['active', 'suspended']).optional(),
});

const { limit, offset, status } = await validateQuery(request, querySchema);

// Request body
const bodySchema = z.object({
  name: z.string().min(1),
  email: CommonSchemas.email,
});

const body = await validateBody(request, bodySchema);

// Path parameters
const paramsSchema = z.object({
  tenant_id: CommonSchemas.tenantId,
});

const { tenant_id } = validateParams(context.params, paramsSchema);
```

### **3. Logging (`lib/api/logger.ts`)**

Structured logging utility:

```typescript
import { logger } from '@/lib/api/logger';

logger.debug('Debug message', { context });
logger.info('Info message', { context });
logger.warn('Warning message', { context });
logger.error('Error message', error, { context });
```

### **4. Middleware (`lib/api/middleware.ts`)**

Error handling and authentication middleware:

```typescript
import { withErrorHandler, withAuth } from '@/lib/api/middleware';

// Wrap handler with error handling
export const GET = withErrorHandler(async (request: NextRequest) => {
  // Your handler code
});

// Combine with authentication
export const POST = withErrorHandler(
  withAuth(async (request: NextRequest) => {
    // Your handler code
    // User is available via getCurrentUser() or (request as any).user
  })
);
```

---

## 📝 Migration Guide

### **Before (Old Pattern):**

```typescript
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const searchParams = request.nextUrl.searchParams;
    const limit = parseInt(searchParams.get('limit') || '100');
    const offset = parseInt(searchParams.get('offset') || '0');

    // No validation - could be invalid numbers

    const { data, error } = await adminSupabase.from('table').select('*');

    if (error) {
      console.error('Error:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ data });
  } catch (error) {
    console.error('Error:', error);
    return NextResponse.json({ error: 'Internal error' }, { status: 500 });
  }
}
```

### **After (New Pattern):**

```typescript
import { withErrorHandler, withAuth } from '@/lib/api/middleware';
import { ApiErrors, createSuccessResponse } from '@/lib/api/errors';
import { validateQuery, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';
import { logger } from '@/lib/api/logger';

const querySchema = z.object({
  limit: CommonSchemas.pagination.shape.limit,
  offset: CommonSchemas.pagination.shape.offset,
});

export const GET = withErrorHandler(
  withAuth(async (request: NextRequest) => {
    const { limit, offset } = await validateQuery(request, querySchema);

    logger.info('Fetching data', { limit, offset });

    const { data, error } = await adminSupabase.from('table').select('*');

    if (error) {
      logger.error('Database error', error);
      throw ApiErrors.DATABASE_ERROR('Failed to fetch data', error);
    }

    return createSuccessResponse(data);
  })
);
```

---

## ✅ Benefits

1. **Consistent Error Responses:** All errors follow the same format
2. **Automatic Validation:** Input validation with clear error messages
3. **Better Logging:** Structured logging instead of console.log
4. **Type Safety:** Zod schemas provide TypeScript types
5. **Less Boilerplate:** Middleware handles common patterns
6. **Production Ready:** Logging integrates with monitoring services

---

## 🔄 Common Patterns

### **GET with Pagination:**

```typescript
const querySchema = z.object({
  limit: CommonSchemas.pagination.shape.limit,
  offset: CommonSchemas.pagination.shape.offset,
  status: z.enum(['active', 'suspended']).optional(),
});

export const GET = withErrorHandler(
  withAuth(async (request: NextRequest) => {
    const { limit, offset, status } = await validateQuery(request, querySchema);
    
    // Fetch data with pagination
    const { data, count } = await adminSupabase
      .from('table')
      .select('*', { count: 'exact' })
      .range(offset, offset + limit - 1);
    
    return createPaginatedResponse(data || [], count || 0, limit, offset);
  })
);
```

### **POST with Body Validation:**

```typescript
const bodySchema = z.object({
  name: z.string().min(1),
  email: CommonSchemas.email,
  phone: CommonSchemas.phone.optional(),
});

export const POST = withErrorHandler(
  withAuth(async (request: NextRequest) => {
    const body = await validateBody(request, bodySchema);
    
    // Check for duplicates
    const { data: existing } = await adminSupabase
      .from('table')
      .select('id')
      .eq('email', body.email)
      .single();
    
    if (existing) {
      throw ApiErrors.CONFLICT('Email already exists');
    }
    
    // Create record
    const { data, error } = await adminSupabase
      .from('table')
      .insert(body)
      .select()
      .single();
    
    if (error) {
      throw ApiErrors.DATABASE_ERROR('Failed to create', error);
    }
    
    return createSuccessResponse(data, 201);
  })
);
```

### **GET with Path Parameters:**

```typescript
const paramsSchema = z.object({
  tenant_id: CommonSchemas.tenantId,
});

export const GET = withErrorHandler(
  withAuth(async (request: NextRequest, context: { params: { tenant_id: string } }) => {
    const { tenant_id } = validateParams(context.params, paramsSchema);
    
    const { data, error } = await adminSupabase
      .from('core_tenants')
      .select('*')
      .eq('tenant_id', tenant_id)
      .single();
    
    if (error || !data) {
      throw ApiErrors.NOT_FOUND('Tenant');
    }
    
    return createSuccessResponse(data);
  })
);
```

---

## 📚 Common Schemas

Available in `CommonSchemas`:

- `pagination` - limit, offset
- `uuid` - UUID validation
- `tenantId` - Tenant ID validation
- `email` - Email validation
- `phone` - Phone number validation
- `date` - Date/datetime validation
- `accountStatus` - Account status enum
- `subscriptionStatus` - Subscription status enum

---

## 🚀 Next Steps

1. **Migrate Existing Routes:** Update all API routes to use new utilities
2. **Add Validation:** Add validation schemas to all endpoints
3. **Replace console.logs:** Use logger instead of console.log
4. **Test:** Verify all endpoints work correctly

---

**Last Updated:** 2025-01-19  
**Status:** ✅ **READY TO USE**

