# Integration Tests

This directory contains integration tests for the SaaS Admin API endpoints.

## Setup

1. Install dependencies:
```bash
npm install --save-dev jest @jest/globals
```

2. Set environment variables:
```bash
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

## Running Tests

Run all integration tests:
```bash
npm test -- tests/integration
```

Run specific test file:
```bash
npm test -- tests/integration/api/contacts.test.ts
```

## Test Structure

- `api/` - API endpoint tests
  - `contacts.test.ts` - Contacts API tests
  - `leads.test.ts` - Leads API tests
  - `tenants.test.ts` - Tenants API tests
  - `usage-events.test.ts` - Usage Events API tests
  - `certificates.test.ts` - Certificates API tests

## Test Coverage

Current tests cover:
- ✅ GET endpoints (list, filter, search)
- ✅ POST endpoints (create)
- ✅ PATCH endpoints (update)
- ✅ Validation (required fields, data types)
- ✅ Error handling (404, 400, 500)

## Future Tests

- Authentication/authorization tests
- Rate limiting tests
- Webhook tests
- Calendar integration tests
- Billing integration tests

