# 🔗 Marketing Database Integration Plan

**Date:** January 2025  
**Status:** ⏳ Pending Connection Fix  
**Database:** TrueVow-Marketing-Website

---

## 📋 Purpose

The Marketing Website Database contains:
- Customer demo requests
- Service applications
- Lead generation data
- Contact form submissions

This data needs to flow into the SaaS Admin database when:
- A demo request is submitted → Create trial tenant account
- A service application is approved → Create active tenant account
- A lead qualifies → Create prospect record in SaaS Admin

---

## 🎯 Integration Goals

1. **Automated Tenant Creation**
   - Demo requests → Create trial tenant in SaaS Admin
   - Approved applications → Create active tenant in SaaS Admin
   - Sync contact information to `core_contacts`

2. **Data Mapping**
   - Marketing `demo_requests` → SaaS Admin `tenant_accounts` (trial)
   - Marketing `applications` → SaaS Admin `tenant_accounts` (active)
   - Marketing `contacts` → SaaS Admin `core_contacts`

3. **Status Tracking**
   - Track demo request status in Marketing database
   - Update SaaS Admin when tenant is created
   - Link Marketing records to SaaS Admin tenant_id

---

## 🔍 Required Analysis

### **Step 1: Inspect Marketing Database Schema**

**Tables to Identify:**
- Demo request tables
- Application/contact form tables
- Lead generation tables
- Any tables with email/firm_name fields

**Fields to Map:**
- Email addresses
- Firm/company names
- Contact information
- Request/application status
- Timestamps

### **Step 2: Map Relationships**

**Marketing → SaaS Admin:**
- `demo_requests.email` → `tenant_accounts.primary_contact_email`
- `demo_requests.firm_name` → `tenant_accounts.firm_name`
- `applications.*` → `tenant_accounts.*`

**SaaS Admin → Marketing:**
- `tenant_accounts.tenant_id` → Marketing tracking table
- `tenant_accounts.account_status` → Marketing status update

### **Step 3: Create Integration Tables**

**Option A: Add columns to Marketing tables**
- Add `tenant_id` to `demo_requests` table
- Add `tenant_id` to `applications` table
- Track which Marketing records created which tenants

**Option B: Create junction table in SaaS Admin**
- `marketing_demo_requests` table in SaaS Admin
- `marketing_applications` table in SaaS Admin
- Link Marketing records to tenant accounts

**Recommendation:** Option A (add columns to Marketing tables) - simpler, keeps data at source

---

## 🚀 Implementation Steps

### **Phase 1: Analysis (Current)**

1. ✅ Fix Marketing database connection
2. ⏳ Inspect Marketing database schema
3. ⏳ Identify demo/application tables
4. ⏳ Map fields to SaaS Admin schema

### **Phase 2: Schema Updates**

1. Add `tenant_id` column to Marketing `demo_requests` table
2. Add `tenant_id` column to Marketing `applications` table
3. Add `processed_at` timestamp to track when tenant was created
4. Add `processing_status` enum: 'pending', 'processing', 'completed', 'failed'

### **Phase 3: Integration Logic**

1. Create webhook/API endpoint to receive Marketing form submissions
2. Validate data and create tenant in SaaS Admin
3. Update Marketing record with `tenant_id` and status
4. Send confirmation email to customer

### **Phase 4: Monitoring**

1. Create `system_integration_log` table in SaaS Admin
2. Log all Marketing → SaaS Admin integrations
3. Track success/failure rates
4. Alert on integration failures

---

## 📊 Expected Data Flow

```
Marketing Website
    ↓ (User submits demo request)
Marketing Database (demo_requests table)
    ↓ (Webhook/API call)
SaaS Admin Database
    ↓ (Create tenant_accounts record)
    ↓ (Create core_contacts record)
    ↓ (Create subscription_tenants record)
    ↓ (Update Marketing demo_requests.tenant_id)
Tenant App Database
    ↓ (Provision tenant database)
    ↓ (Send welcome email)
Customer receives access
```

---

## 🔧 Technical Requirements

### **1. Marketing Database Schema Updates**

```sql
-- Add tenant tracking to demo_requests
ALTER TABLE demo_requests 
ADD COLUMN tenant_id VARCHAR(100),
ADD COLUMN processing_status VARCHAR(50) DEFAULT 'pending',
ADD COLUMN processed_at TIMESTAMPTZ,
ADD COLUMN processing_error TEXT;

-- Add tenant tracking to applications
ALTER TABLE applications 
ADD COLUMN tenant_id VARCHAR(100),
ADD COLUMN processing_status VARCHAR(50) DEFAULT 'pending',
ADD COLUMN processed_at TIMESTAMPTZ,
ADD COLUMN processing_error TEXT;
```

### **2. SaaS Admin Integration Table**

```sql
-- Track Marketing → SaaS Admin integrations
CREATE TABLE system_marketing_integrations (
    integration_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    marketing_record_type VARCHAR(50),  -- 'demo_request', 'application'
    marketing_record_id UUID,
    tenant_id VARCHAR(100) REFERENCES core_tenants(tenant_id),
    status VARCHAR(50),  -- 'pending', 'completed', 'failed'
    error_message TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);
```

### **3. API Endpoint**

```typescript
// POST /api/integrations/marketing/create-tenant
async function createTenantFromMarketing(data: {
  source: 'demo_request' | 'application',
  marketing_record_id: string,
  email: string,
  firm_name: string,
  // ... other fields
}) {
  // 1. Create tenant in SaaS Admin
  // 2. Update Marketing record with tenant_id
  // 3. Log integration
  // 4. Send confirmation email
}
```

---

## ⚠️ Considerations

1. **Data Privacy**
   - Ensure Marketing data is handled securely
   - Comply with data retention policies
   - Encrypt sensitive information

2. **Error Handling**
   - Handle duplicate email addresses
   - Handle invalid data
   - Retry failed integrations
   - Log all errors

3. **Performance**
   - Process integrations asynchronously
   - Use queue system for high volume
   - Monitor integration latency

4. **Testing**
   - Test with sample Marketing data
   - Verify tenant creation works
   - Test error scenarios
   - Load test integration endpoint

---

## 📋 Next Steps

1. **Immediate:** Fix Marketing database connection
2. **Next:** Run analysis script to inspect schema
3. **Then:** Identify demo/application tables
4. **Finally:** Create integration schema and API

---

**Status:** Waiting for Marketing database connection to be fixed.

