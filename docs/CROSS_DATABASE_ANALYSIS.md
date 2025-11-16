# 🔗 Cross-Database Schema Analysis & Relationship Mapping

**Date:** January 2025  
**Status:** ⚠️ **TABLES NOT YET DEPLOYED** - Analysis Based on Schema Files  
**Purpose:** Compare SaaS Admin Database with Tenant Application Databases

---

## ⚠️ IMPORTANT: Deployment Status

### **Current Status:**
- ❌ **TABLES NOT YET CREATED IN SUPABASE**
- ✅ SQL migration file created: `004_saas_admin_schema_improved.sql`
- ⏳ **Ready for deployment** - needs to be run in Supabase

### **To Deploy:**
1. Open Supabase Dashboard → TrueVow-Saas-Admin project
2. Go to SQL Editor
3. Run `supabase/migrations/004_saas_admin_schema_improved.sql`
4. Verify all 22 tables are created

---

## 🏗️ Architecture Overview

### **3-Database System:**

```
┌─────────────────────────────────────────────────────────┐
│  Database 1: TrueVow-Marketing-Website                 │
│  • Public website content                              │
│  • Blog posts & media                                  │
└─────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────┐
│  Database 2: TrueVow-Tenant-App-{firm-slug}            │
│  • Per-tenant operational data                         │
│  • Intake calls, cases, contacts                       │
│  • ONE database per law firm                           │
│  • Complete data isolation                             │
└─────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────┐
│  Database 3: TrueVow-Saas-Admin  ◄── SCHEMA CREATED    │
│  • Tenant management                                   │
│  • Billing & subscriptions                             │
│  • Usage metrics                                       │
│  • ONE centralized admin database                      │
└─────────────────────────────────────────────────────────┘
```

---

## 📊 SaaS Admin Database Schema (22 Tables)

### **Tenant Management (7 tables):**
1. `tenant_accounts` - Master tenant registry
2. `tenant_addresses` - Normalized addresses
3. `tenant_contacts` - Normalized contacts
4. `tenant_users` - Staff/attorneys at law firm
5. `tenant_bar_associations` - Bar association memberships
6. `tenant_settings` - Firm-specific configuration
7. `tenant_integrations` - Third-party integrations

### **Subscription Management (4 tables):**
8. `subscription_plans` - Product catalog
9. `subscription_plan_features` - Plan features junction
10. `subscription_tenants` - Active subscriptions
11. `subscription_history` - Subscription change audit trail

### **Billing & Payments (3 tables):**
12. `billing_invoices` - Customer invoices
13. `billing_invoice_line_items` - Normalized line items
14. `billing_payments` - Payment transactions

### **Usage Metering (1 table):**
15. `usage_metrics` - Daily consumption tracking

### **System Administration (5 tables):**
16. `system_admin_users` - TrueVow staff
17. `system_audit_log` - Compliance audit trail
18. `system_feature_flags` - Gradual rollout control
19. `system_health_checks` - Uptime monitoring
20. `system_notifications` - Notification queue

### **Views (2 views):**
21. `view_tenant_overview` - Complete tenant snapshot
22. `view_revenue_metrics` - MRR analytics

---

## 🔍 Expected Tenant Application Database Schema

### **Based on Architecture Documentation:**

#### **Typical Tenant App Tables (Expected):**
- `users` or `user_profiles` - Users within tenant
- `contacts` or `client_contacts` - Client contacts
- `cases` or `matters` - Legal cases/matters
- `intake_calls` - Intake call records
- `documents` - Case documents
- `notes` - Case notes
- `tasks` - Tasks/reminders
- `calendar_events` - Calendar/scheduling
- `addresses` - Contact addresses
- `phone_numbers` - Contact phone numbers
- `emails` - Contact emails

---

## 🔗 Relationship Mapping Analysis

### **1. Tenant ID Relationship**

#### **SaaS Admin → Tenant App:**
```
tenant_accounts.tenant_id (UUID)
    ↓
    References
    ↓
Tenant App Database Connection
(tenant_accounts.tenant_database_url)
```

**Status:** ✅ **Properly Designed**
- `tenant_accounts.tenant_id` is the primary key
- `tenant_accounts.tenant_database_url` points to tenant's database
- Each tenant has isolated database

---

### **2. User Management Relationship**

#### **Potential Overlap:**

**SaaS Admin:**
- `tenant_users` - Staff/attorneys at law firm
  - Fields: `user_id`, `tenant_id`, `email`, `first_name`, `last_name`, `role`

**Tenant App (Expected):**
- `users` or `user_profiles` - Users within tenant
  - Likely fields: `user_id`, `email`, `first_name`, `last_name`, `role`

#### **⚠️ POTENTIAL ISSUES:**

1. **Redundant User Data:**
   - `tenant_users` in SaaS Admin may duplicate `users` in Tenant App
   - **Question:** Should `tenant_users` be a reference or a copy?

2. **User ID Mismatch:**
   - SaaS Admin: `tenant_users.user_id` (UUID)
   - Tenant App: `users.user_id` (UUID) - likely different UUIDs
   - **Issue:** No direct foreign key relationship possible (different databases)

3. **Role Definitions:**
   - SaaS Admin roles: `owner`, `admin`, `attorney`, `paralegal`, `staff`, `readonly`
   - Tenant App roles: May have different role definitions
   - **Issue:** Role mismatch could cause confusion

#### **✅ RECOMMENDED SOLUTION:**

**Option A: SaaS Admin as Master (Current Design)**
- `tenant_users` in SaaS Admin is the master record
- Tenant App `users` table should reference `tenant_users.user_id`
- Sync mechanism needed to keep in sync

**Option B: Tenant App as Master**
- Tenant App `users` is the master record
- SaaS Admin `tenant_users` is a read-only cache/snapshot
- Sync mechanism needed to update SaaS Admin

**Option C: Separate Concerns**
- SaaS Admin `tenant_users` = Admin/staff management (billing, access control)
- Tenant App `users` = Operational users (case management)
- Different purposes, minimal overlap

---

### **3. Contact Management Relationship**

#### **Potential Overlap:**

**SaaS Admin:**
- `tenant_contacts` - Administrative contacts (billing, technical, legal)
  - Types: `primary`, `billing`, `technical`, `legal`, `emergency`

**Tenant App (Expected):**
- `contacts` or `client_contacts` - Client/case contacts
  - Likely: Client information for cases

#### **✅ STATUS: NO OVERLAP**
- SaaS Admin contacts = Administrative contacts
- Tenant App contacts = Client/case contacts
- Different purposes, no redundancy

---

### **4. Address Management Relationship**

#### **Potential Overlap:**

**SaaS Admin:**
- `tenant_addresses` - Firm addresses (billing, legal, shipping)
  - Types: `primary`, `billing`, `shipping`, `legal`

**Tenant App (Expected):**
- `addresses` - Client/case addresses
  - Likely: Addresses for clients, witnesses, etc.

#### **✅ STATUS: NO OVERLAP**
- SaaS Admin addresses = Firm addresses
- Tenant App addresses = Client addresses
- Different purposes, no redundancy

---

### **5. Usage Metrics Relationship**

#### **SaaS Admin:**
- `usage_metrics` - Tracks usage per tenant
  - Fields: `tenant_id`, `metric_type`, `metric_value`, `metric_date`

#### **Tenant App (Expected):**
- `intake_calls` - Individual call records
- `cases` - Case records
- `documents` - Document records

#### **⚠️ POTENTIAL ISSUE:**

**Data Aggregation:**
- Tenant App stores individual records (calls, cases, documents)
- SaaS Admin stores aggregated metrics (daily rollups)
- **Question:** How are metrics aggregated from Tenant App to SaaS Admin?

#### **✅ RECOMMENDED SOLUTION:**

**Aggregation Strategy:**
1. Tenant App stores raw data (calls, cases, documents)
2. Daily cron job aggregates data from Tenant App
3. Inserts aggregated metrics into SaaS Admin `usage_metrics`
4. SaaS Admin enforces limits based on aggregated metrics

---

## 🔴 Critical Issues Identified

### **Issue 1: User Data Redundancy**

**Problem:**
- `tenant_users` in SaaS Admin may duplicate `users` in Tenant App
- No clear sync mechanism defined
- Risk of data inconsistency

**Impact:** 🔴 **HIGH**
- User data could become out of sync
- Authentication issues
- Access control problems

**Recommendation:**
- Define clear master (SaaS Admin or Tenant App)
- Implement sync mechanism
- Document sync strategy

---

### **Issue 2: Missing Foreign Key Relationships**

**Problem:**
- SaaS Admin and Tenant App are separate databases
- Cannot use foreign keys across databases
- Must rely on application-level relationships

**Impact:** 🟡 **MEDIUM**
- No database-level referential integrity
- Must enforce relationships in application code
- More complex to maintain

**Recommendation:**
- Document all cross-database relationships
- Implement application-level validation
- Consider using `tenant_id` as consistent identifier

---

### **Issue 3: Field Name Inconsistencies**

**Problem:**
- SaaS Admin uses: `tenant_id`, `user_id`, `contact_id`
- Tenant App may use: `id`, `uuid`, `tenant_uuid`
- Inconsistent naming could cause confusion

**Impact:** 🟡 **MEDIUM**
- Developer confusion
- Integration complexity
- Maintenance issues

**Recommendation:**
- Standardize naming conventions across both databases
- Document field name mappings
- Create mapping documentation

---

### **Issue 4: Missing Sync Mechanisms**

**Problem:**
- No defined mechanism to sync data between databases
- Usage metrics aggregation not defined
- User data sync not defined

**Impact:** 🔴 **HIGH**
- Data inconsistency
- Missing functionality
- Operational issues

**Recommendation:**
- Define sync strategies for each data type
- Implement cron jobs for aggregation
- Create sync monitoring

---

## ✅ Recommendations

### **1. Immediate Actions:**

#### **A. Deploy SaaS Admin Schema:**
```sql
-- Run in Supabase SQL Editor
-- File: supabase/migrations/004_saas_admin_schema_improved.sql
```

#### **B. Document Tenant App Schema:**
- Create schema documentation for Tenant App
- Identify all tables and relationships
- Map to SaaS Admin schema

#### **C. Define Sync Strategy:**
- User data sync (SaaS Admin ↔ Tenant App)
- Usage metrics aggregation (Tenant App → SaaS Admin)
- Address/contact sync (if needed)

---

### **2. Schema Alignment:**

#### **A. Standardize Naming:**
- Use consistent prefixes (`tenant_*`, `user_*`, `contact_*`)
- Use consistent ID naming (`*_id` for UUIDs)
- Use consistent timestamp naming (`*_at` for timestamps)

#### **B. Define Relationships:**
- Document all cross-database relationships
- Create relationship diagram
- Define relationship rules

#### **C. Eliminate Redundancy:**
- Identify redundant tables/fields
- Define master data sources
- Implement sync mechanisms

---

### **3. Implementation Plan:**

#### **Phase 1: Schema Deployment**
- [ ] Deploy SaaS Admin schema to Supabase
- [ ] Verify all 22 tables created
- [ ] Test basic CRUD operations

#### **Phase 2: Schema Documentation**
- [ ] Document Tenant App schema
- [ ] Create cross-database relationship map
- [ ] Identify all redundant fields

#### **Phase 3: Sync Implementation**
- [ ] Implement user data sync
- [ ] Implement usage metrics aggregation
- [ ] Implement monitoring and alerts

#### **Phase 4: Testing**
- [ ] Test cross-database relationships
- [ ] Test sync mechanisms
- [ ] Test data consistency

---

## 📋 Next Steps Checklist

### **Immediate:**
- [ ] **Deploy SaaS Admin schema to Supabase** (Run migration file)
- [ ] **Obtain Tenant App schema documentation**
- [ ] **Create detailed relationship mapping**

### **Short-term:**
- [ ] **Define sync strategies**
- [ ] **Standardize naming conventions**
- [ ] **Create sync monitoring**

### **Long-term:**
- [ ] **Implement automated sync**
- [ ] **Create data consistency checks**
- [ ] **Document all relationships**

---

## 📊 Summary

### **Current Status:**
- ✅ SaaS Admin schema designed and improved (22 tables)
- ❌ **Schema NOT YET DEPLOYED to Supabase**
- ⚠️ Tenant App schema not yet analyzed
- ⚠️ Cross-database relationships not yet mapped

### **Critical Issues:**
1. 🔴 User data redundancy (needs sync strategy)
2. 🔴 Missing sync mechanisms (needs implementation)
3. 🟡 Field name inconsistencies (needs standardization)
4. 🟡 Missing foreign keys (application-level only)

### **Action Required:**
1. **Deploy SaaS Admin schema** (run migration file)
2. **Obtain Tenant App schema** (for comparison)
3. **Create relationship mapping** (document all relationships)
4. **Define sync strategies** (for each data type)

---

**Last Updated:** January 2025  
**Status:** ⚠️ **AWAITING DEPLOYMENT & TENANT APP SCHEMA**

