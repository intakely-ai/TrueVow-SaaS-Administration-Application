# CRM Integration Implementation Guide

**Date:** January 2026  
**From:** Tenant Application Agent  
**To:** SaaS Admin Platform Team

---

## 📋 **Executive Summary**

The Tenant Application has been refactored to send CRM sync requests to the SaaS Admin Platform instead of directly syncing to CRM systems. This document explains:

1. **What was done** in the Tenant Application
2. **What needs to be implemented** in SaaS Admin
3. **File structure** exported to SaaS Admin
4. **API endpoints** to implement
5. **Database schema** requirements
6. **Integration flow** and architecture

---

## 🎯 **Architectural Decision**

### **Why This Change?**

**Problem:**
- CRM integration (Clio, MyCase) was originally implemented in Tenant Application
- Tenant apps are spun off into separate containers/clusters
- SaaS Admin Platform has dedicated "Integrations & Tools" menu
- Better separation of concerns needed

**Solution:**
- **Tenant App:** Sends lead/booking data to SaaS Admin via API
- **SaaS Admin:** Handles all CRM sync (Clio, MyCase, CASEpeer, etc.)
- **Benefits:**
  - Centralized integration management
  - Single place to manage CRM credentials
  - Easier to add new CRM providers
  - Better security (credentials in SaaS Admin only)
  - Premium tier feature gating

---

## 📁 **Files Exported to SaaS Admin**

### **Directory Structure:**

```
lib/integrations/crm/
├── clio/
│   ├── __init__.py
│   └── client.py          # Clio API client with OAuth2
├── mycase/
│   ├── __init__.py
│   └── client.py          # MyCase API client with OAuth2
├── clio_integration.py    # Clio integration service
├── mycase_integration.py  # MyCase integration service
└── service.py             # Unified CRM service

app/api/v1/integrations/crm/
├── sync-lead/
│   └── route.ts          # API endpoint for lead sync
└── sync-booking/
    └── route.ts          # API endpoint for booking sync
```

### **File Descriptions:**

#### **1. Clio API Client** (`lib/integrations/crm/clio/client.py`)
- OAuth2 authentication with automatic token refresh
- Retry logic with exponential backoff
- Rate limit handling
- Methods:
  - `create_contact()` - Create contact in Clio
  - `create_matter()` - Create matter (case) in Clio
  - `create_calendar_entry()` - Create calendar entry in Clio

#### **2. MyCase API Client** (`lib/integrations/crm/mycase/client.py`)
- OAuth2 authentication with automatic token refresh
- Retry logic with exponential backoff
- Rate limit handling
- Methods:
  - `create_contact()` - Create contact in MyCase
  - `create_case()` - Create case in MyCase
  - `create_calendar_event()` - Create calendar event in MyCase

#### **3. Clio Integration** (`lib/integrations/crm/clio_integration.py`)
- High-level service for syncing leads and bookings to Clio
- Retry logic (3 attempts)
- Error tracking and statistics
- Methods:
  - `sync_lead()` - Sync lead to Clio (contact + matter)
  - `sync_booking()` - Sync booking to Clio calendar

#### **4. MyCase Integration** (`lib/integrations/crm/mycase_integration.py`)
- High-level service for syncing leads and bookings to MyCase
- Retry logic (3 attempts)
- Error tracking and statistics
- Methods:
  - `sync_lead()` - Sync lead to MyCase (contact + case)
  - `sync_booking()` - Sync booking to MyCase calendar

#### **5. Unified CRM Service** (`lib/integrations/crm/service.py`)
- Orchestrates CRM sync across multiple providers
- Auto-detects preferred provider from tenant config
- Methods:
  - `sync_lead()` - Sync lead to CRM (Clio or MyCase)
  - `sync_booking()` - Sync booking to CRM calendar

---

## 🔌 **API Endpoints to Implement**

### **1. POST /api/v1/integrations/crm/sync-lead**

**Purpose:** Receive lead sync requests from Tenant Application

**Request Body:**
```json
{
  "tenant_id": "tenant-123",
  "lead_id": "lead-456",
  "session_id": "session-789",
  "contact": {
    "first_name": "John",
    "last_name": "Doe",
    "email": "john@example.com",
    "phone": "+1234567890",
    "source": "phone"
  },
  "practice_area": "car_accident",
  "lead_score": 85,
  "lead_grade": "B",
  "answers": {
    "B1": "Yes",
    "B2": "No",
    ...
  },
  "timestamp": "2026-01-15T10:30:00Z"
}
```

**Response:**
```json
{
  "status": "success",
  "sync_id": "sync_1234567890_lead-456",
  "message": "Lead sync request queued",
  "crm_provider": "clio"
}
```

**Implementation Notes:**
- Check tenant's plan (premium tier required)
- Get CRM connection from `tenant_crm_connections` table
- Call appropriate CRM integration service
- Log sync request to `crm_sync_logs` table

---

### **2. POST /api/v1/integrations/crm/sync-booking**

**Purpose:** Receive booking sync requests from Tenant Application

**Request Body:**
```json
{
  "tenant_id": "tenant-123",
  "booking_id": "booking-456",
  "contact": {
    "first_name": "John",
    "last_name": "Doe",
    "email": "john@example.com",
    "phone": "+1234567890"
  },
  "appointment_datetime": "2026-01-20T14:00:00Z",
  "duration_minutes": 30,
  "practice_area": "car_accident",
  "calendar_event_id": "google-event-123",
  "timestamp": "2026-01-15T10:30:00Z"
}
```

**Response:**
```json
{
  "status": "success",
  "sync_id": "sync_1234567890_booking-456",
  "message": "Booking sync request queued",
  "crm_provider": "clio"
}
```

**Implementation Notes:**
- Check tenant's plan (premium tier required)
- Get CRM connection from `tenant_crm_connections` table
- Call appropriate CRM integration service
- Log sync request to `crm_sync_logs` table

---

## 🗄️ **Database Schema Requirements**

### **1. `tenant_crm_connections` Table**

Stores CRM connection credentials for each tenant.

```sql
CREATE TABLE IF NOT EXISTS tenant_crm_connections (
    connection_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id VARCHAR(100) NOT NULL,
    provider_type VARCHAR(50) NOT NULL, -- 'clio', 'mycase', 'casepeer', 'cloudlex'
    client_id VARCHAR(255),
    client_secret_encrypted TEXT, -- Encrypted
    refresh_token_encrypted TEXT, -- Encrypted
    access_token_encrypted TEXT, -- Encrypted (temporary)
    token_expiry TIMESTAMPTZ,
    api_region VARCHAR(10), -- For Clio: 'us', 'ca', 'eu'
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    UNIQUE(tenant_id, provider_type) WHERE deleted_at IS NULL
);

CREATE INDEX idx_tenant_crm_connections_tenant ON tenant_crm_connections(tenant_id) WHERE deleted_at IS NULL;
```

### **2. `crm_sync_logs` Table**

Logs all CRM sync requests and results.

```sql
CREATE TABLE IF NOT EXISTS crm_sync_logs (
    log_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    sync_id VARCHAR(255) NOT NULL,
    tenant_id VARCHAR(100) NOT NULL,
    lead_id VARCHAR(255),
    booking_id VARCHAR(255),
    session_id VARCHAR(255),
    crm_provider VARCHAR(50) NOT NULL,
    sync_type VARCHAR(50) NOT NULL, -- 'lead', 'booking'
    status VARCHAR(50) NOT NULL, -- 'pending', 'success', 'failed'
    error_message TEXT,
    crm_contact_id VARCHAR(255),
    crm_matter_id VARCHAR(255),
    crm_case_id VARCHAR(255),
    crm_calendar_entry_id VARCHAR(255),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX idx_crm_sync_logs_tenant ON crm_sync_logs(tenant_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_crm_sync_logs_sync_id ON crm_sync_logs(sync_id);
```

---

## 🔄 **Integration Flow**

### **Lead Sync Flow:**

```
1. Tenant App creates lead
   ↓
2. Tenant App calls: POST /api/v1/integrations/crm/sync-lead
   ↓
3. SaaS Admin checks:
   - Tenant plan (premium tier?)
   - CRM connection exists?
   ↓
4. SaaS Admin calls CRM integration service:
   - ClioIntegration.sync_lead() OR
   - MyCaseIntegration.sync_lead()
   ↓
5. CRM service:
   - Creates contact in CRM
   - Creates matter/case in CRM
   - Returns CRM IDs
   ↓
6. SaaS Admin logs sync result to crm_sync_logs
   ↓
7. Returns success response to Tenant App
```

### **Booking Sync Flow:**

```
1. Tenant App creates booking
   ↓
2. Tenant App calls: POST /api/v1/integrations/crm/sync-booking
   ↓
3. SaaS Admin checks:
   - Tenant plan (premium tier?)
   - CRM connection exists?
   ↓
4. SaaS Admin calls CRM integration service:
   - ClioIntegration.sync_booking() OR
   - MyCaseIntegration.sync_booking()
   ↓
5. CRM service:
   - Creates/updates contact in CRM
   - Creates/updates matter/case in CRM
   - Creates calendar entry in CRM
   - Returns CRM IDs
   ↓
6. SaaS Admin logs sync result to crm_sync_logs
   ↓
7. Returns success response to Tenant App
```

---

## 🔐 **OAuth Configuration**

### **Clio OAuth Setup:**

1. Register app at: https://app.clio.com/oauth/applications
2. Get `client_id` and `client_secret`
3. Set redirect URI: `https://admin.truevow.law/integrations/clio/callback`
4. Complete OAuth flow to get `refresh_token`
5. Store credentials in `tenant_crm_connections` table (encrypted)

### **MyCase OAuth Setup:**

1. Register app at: https://developer.mycase.com
2. Get `client_id` and `client_secret`
3. Set redirect URI: `https://admin.truevow.law/integrations/mycase/callback`
4. Complete OAuth flow to get `refresh_token`
5. Store credentials in `tenant_crm_connections` table (encrypted)

---

## 💰 **Premium Tier Gating**

CRM integration is a **premium tier feature**. Check tenant's plan before syncing:

```typescript
const isPremium = tenant.plan_type === 'premium' || tenant.plan_type === 'enterprise'
if (!isPremium) {
  return NextResponse.json(
    { 
      error: 'CRM integration is a premium tier feature',
      upgrade_required: true
    },
    { status: 403 }
  )
}
```

**Pricing Tiers:**
- **$29/Booking Tier:** ❌ No CRM integration
- **Premium Tier:** ✅ CRM integration (Clio, MyCase)
- **Enterprise Tier:** ✅ CRM integration + CASEpeer, CloudLex

---

## 🚀 **Next Steps for SaaS Admin**

### **Phase 1: Core Implementation**
1. ✅ Create database tables (`tenant_crm_connections`, `crm_sync_logs`)
2. ✅ Implement API endpoints (`sync-lead`, `sync-booking`)
3. ✅ Integrate Python CRM clients (Clio, MyCase)
4. ✅ Add premium tier gating

### **Phase 2: OAuth Management**
1. ⏳ Create OAuth callback endpoints for Clio/MyCase
2. ⏳ Build UI for connecting/disconnecting CRM
3. ⏳ Store OAuth tokens securely (encryption)
4. ⏳ Handle token refresh automatically

### **Phase 3: Additional CRM Providers**
1. ⏳ Add CASEpeer integration (priority for PI firms)
2. ⏳ Add CloudLex integration (priority for PI firms)
3. ⏳ Add Filevine integration (future)

### **Phase 4: Monitoring & Analytics**
1. ⏳ Dashboard for sync status
2. ⏳ Error reporting and alerts
3. ⏳ Sync statistics per tenant

---

## 📝 **Notes**

### **Python vs TypeScript:**

The exported files are **Python** because:
- Tenant Application is Python/FastAPI
- CRM API clients are easier to implement in Python
- SaaS Admin can call Python services via API or import directly

**Options:**
1. **Keep Python:** Run Python services separately, call via API
2. **Convert to TypeScript:** Rewrite CRM clients in TypeScript
3. **Hybrid:** Use Python for CRM sync, TypeScript for API routes

**Recommendation:** Keep Python for CRM clients, use TypeScript for API routes (current structure).

### **Error Handling:**

- All CRM sync operations should be **non-blocking**
- If CRM sync fails, Tenant App should still create lead/booking
- Log all errors to `crm_sync_logs` for debugging
- Retry failed syncs via background job (future)

### **Security:**

- Encrypt all OAuth tokens in database
- Never log sensitive credentials
- Use HTTPS for all API calls
- Validate tenant_id on every request

---

## ✅ **Summary**

**What Tenant App Does:**
- ✅ Sends lead/booking data to SaaS Admin API
- ✅ Handles errors gracefully (non-blocking)

**What SaaS Admin Needs to Do:**
- ⏳ Implement API endpoints (`sync-lead`, `sync-booking`)
- ⏳ Integrate Python CRM clients
- ⏳ Add premium tier gating
- ⏳ Create OAuth management UI
- ⏳ Store credentials securely

**Status:** ✅ **Files Exported** - Ready for SaaS Admin implementation

---

**Last Updated:** January 2026  
**Contact:** Tenant Application Agent

