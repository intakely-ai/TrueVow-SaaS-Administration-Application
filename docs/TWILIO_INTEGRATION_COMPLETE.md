# Twilio Integration - SaaS Admin Platform

## Overview
This document summarizes the Twilio integration work completed in the SaaS Admin Platform. The integration follows the multi-agent coordination framework where SaaS Admin handles account-level operations (provisioning, webhook configuration) while Tenant App handles call processing.

## Architecture Split

### SaaS Admin Owns:
- Phone number provisioning (search, purchase, release)
- Webhook URL configuration
- Phone number lookup (reverse lookup for Tenant App)
- Account-level Twilio API operations

### Tenant App Owns:
- Incoming call webhook handling
- Call processing (FSM, voice, session management)
- DTMF capture and call transfer
- Call recording

## Files Created

### 1. Twilio Client (`lib/integrations/twilio/client.ts`)
**Purpose**: Core Twilio API client for account-level operations

**Functions**:
- `searchAvailableNumbers()` - Search for available phone numbers
- `purchasePhoneNumber()` - Purchase a phone number from Twilio
- `configurePhoneNumberWebhook()` - Configure webhook URL for a phone number
- `releasePhoneNumber()` - Release/delete a phone number
- `getPhoneNumber()` - Get phone number details including webhook config

**Authentication**: Uses `TWILIO_ACCOUNT_SID` and `TWILIO_AUTH_TOKEN` from environment variables (TODO: Move to `integration_credentials` table per tenant)

### 2. Provisioning Service (`lib/integrations/twilio/provisioning.ts`)
**Purpose**: High-level service for provisioning phone numbers for tenants

**Functions**:
- `provisionPhoneNumberForTenant()` - Complete provisioning flow:
  1. Verify tenant exists
  2. Search for available numbers
  3. Purchase number from Twilio
  4. Configure webhook URL (if provided)
  5. Store in `tenant_phone_numbers` table
  6. Update tenant record

- `releasePhoneNumberFromTenant()` - Release a phone number from a tenant

### 3. API Endpoints

#### POST `/api/v1/integrations/twilio/provision`
**Purpose**: Provision a phone number for a tenant

**Request Body**:
```json
{
  "tenant_id": "string (required)",
  "state": "string (optional, default: 'US')",
  "area_code": "string (optional)",
  "webhook_base_url": "string (optional, e.g., 'https://tenant.truevow.law')",
  "friendly_name": "string (optional)"
}
```

**Response**:
```json
{
  "success": true,
  "phone_number": "+1234567890",
  "twilio_sid": "PN...",
  "tenant_id": "..."
}
```

#### GET `/api/v1/integrations/twilio/phone/{phone_number}`
**Purpose**: Reverse lookup - find tenant by phone number (used by Tenant App)

**Response**:
```json
{
  "tenant_id": "...",
  "phone_number": "+1234567890",
  "is_primary": true,
  "firm_name": "..."
}
```

#### POST `/api/v1/integrations/twilio/configure`
**Purpose**: Configure webhook URL for a tenant's phone number

**Request Body**:
```json
{
  "tenant_id": "string (required)",
  "phone_number": "string (optional, uses primary if not provided)",
  "webhook_url": "string (required, e.g., 'https://tenant.truevow.law/webhooks/twilio/incoming')",
  "voice_method": "string (optional, default: 'POST')"
}
```

**Response**:
```json
{
  "success": true,
  "tenant_id": "...",
  "phone_number": "+1234567890",
  "webhook_url": "https://...",
  "voice_method": "POST",
  "configured_at": "2025-01-XX..."
}
```

#### GET `/api/v1/integrations/twilio/configure`
**Purpose**: Get current webhook configuration for a tenant's phone number

**Query Params**:
- `tenant_id` (required)
- `phone_number` (optional, uses primary if not provided)

**Response**:
```json
{
  "tenant_id": "...",
  "phone_number": "+1234567890",
  "webhook_url": "https://...",
  "webhook_method": "POST",
  "configured_at": "2025-01-XX...",
  "twilio_config": {
    "voice_url": "https://...",
    "voice_method": "POST"
  }
}
```

## Database Schema

### `tenant_phone_numbers` Table
Expected columns:
- `tenant_id` (VARCHAR) - FK to `core_tenants`
- `phone_number` (VARCHAR) - E.164 format
- `twilio_sid` (VARCHAR) - Twilio phone number SID
- `is_primary` (BOOLEAN) - Primary phone number flag
- `webhook_url` (VARCHAR) - Configured webhook URL
- `webhook_method` (VARCHAR) - HTTP method (usually 'POST')
- `webhook_configured_at` (TIMESTAMP) - When webhook was configured
- `assigned_at` (TIMESTAMP) - When number was assigned
- `deleted_at` (TIMESTAMP) - Soft delete timestamp

### `core_tenants` Table Updates
Expected columns:
- `twilio_phone_number` (VARCHAR) - Primary phone number
- `phone_channel_enabled` (BOOLEAN) - Phone channel enabled flag

## Integration Flow

### Tenant Onboarding
1. SaaS Admin calls `POST /api/v1/integrations/twilio/provision`
2. System searches for available numbers
3. Purchases number from Twilio
4. Configures webhook URL (points to Tenant App)
5. Stores in database
6. Tenant App can now receive calls

### Incoming Call Flow
1. Twilio sends webhook to Tenant App (`/webhooks/twilio/incoming`)
2. Tenant App calls `GET /api/v1/integrations/twilio/phone/{phone_number}` to identify tenant
3. Tenant App processes call using FSM
4. Tenant App handles call logic (greeting, intake, booking, etc.)

### Webhook Configuration
1. SaaS Admin calls `POST /api/v1/integrations/twilio/configure`
2. System updates Twilio phone number configuration
3. System updates database with webhook URL
4. Future calls route to new webhook URL

## Environment Variables Required

```env
TWILIO_ACCOUNT_SID=AC...
TWILIO_AUTH_TOKEN=...
```

## TODO / Future Improvements

1. **Per-Tenant Credentials**: Move Twilio credentials from environment variables to `integration_credentials` table to support multiple Twilio accounts
2. **SMS Support**: Add SMS webhook configuration (currently only voice)
3. **Number Pooling**: Implement number pooling for cost optimization
4. **Webhook Validation**: Add Twilio signature validation in Tenant App
5. **Monitoring**: Add logging and monitoring for provisioning operations

## Testing

### Manual Testing Steps
1. Provision a phone number:
   ```bash
   curl -X POST http://localhost:3000/api/v1/integrations/twilio/provision \
     -H "Content-Type: application/json" \
     -d '{"tenant_id": "test-tenant", "state": "US", "area_code": "415"}'
   ```

2. Lookup phone number:
   ```bash
   curl http://localhost:3000/api/v1/integrations/twilio/phone/+1234567890
   ```

3. Configure webhook:
   ```bash
   curl -X POST http://localhost:3000/api/v1/integrations/twilio/configure \
     -H "Content-Type: application/json" \
     -d '{"tenant_id": "test-tenant", "webhook_url": "https://tenant.truevow.law/webhooks/twilio/incoming"}'
   ```

## Status: ✅ COMPLETE

All SaaS Admin Twilio integration endpoints and services are complete and ready for use by Tenant App.

