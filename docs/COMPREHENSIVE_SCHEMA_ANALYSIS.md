# 📊 Comprehensive Schema Analysis: Existing vs Proposed

**Date:** January 2025  
**Status:** ✅ Database Connected & Analyzed  
**Existing Tables:** 54  
**Proposed Tables:** 20

---

## 🎯 Executive Summary

### **Current State:**
- ✅ **54 tables** exist in database
- ✅ **4 views** exist
- ✅ Database is **actively used** (has data)
- ⚠️ **Naming conventions are inconsistent**
- ⚠️ **Some normalization opportunities exist**

### **Proposed State:**
- 📋 **20 core tables** for SaaS Admin functionality
- 📋 **Standardized naming** (`tenant_*`, `subscription_*`, `billing_*`, `system_*`)
- 📋 **Proper normalization** (addresses, contacts, line items separated)
- 📋 **Soft delete support** (`deleted_at` on all tables)

---

## 📋 Detailed Comparison Results

### **1. Tables That Match (1):**
- ✅ `billing_invoices` - **EXISTS** (needs field comparison)

### **2. Tables That Need Renaming (11):**

| Existing Name | Proposed Name | Reason | Action |
|---------------|---------------|--------|--------|
| `core_tenants` | `tenant_accounts` | Standardize naming | ALTER TABLE RENAME |
| `core_users` | `tenant_users` | Standardize naming | ALTER TABLE RENAME |
| `core_contacts` | `tenant_contacts` | Standardize naming | ALTER TABLE RENAME |
| `pricing_tiers` | `subscription_plans` | Standardize naming | ALTER TABLE RENAME |
| `pricing_subscriptions` | `subscription_tenants` | Standardize naming | ALTER TABLE RENAME |
| `billing_transactions` | `billing_payments` | Standardize naming | ALTER TABLE RENAME |
| `usage_events` | `usage_metrics` | Standardize naming | ALTER TABLE RENAME |
| `config_feature_flags` | `system_feature_flags` | Standardize naming | ALTER TABLE RENAME |
| `config_tenant_settings` | `tenant_settings` | Standardize naming | ALTER TABLE RENAME |
| `audit_log` | `system_audit_log` | Standardize naming | ALTER TABLE RENAME |
| `notifications` | `system_notifications` | Standardize naming | ALTER TABLE RENAME |

### **3. Tables That Need Creation (8):**

| Table Name | Purpose | Priority |
|------------|---------|----------|
| `tenant_addresses` | Normalized address data | HIGH |
| `tenant_bar_associations` | Bar association memberships | MEDIUM |
| `tenant_integrations` | Third-party integrations | MEDIUM |
| `subscription_plan_features` | Plan features junction | HIGH |
| `subscription_history` | Subscription audit trail | HIGH |
| `billing_invoice_line_items` | Normalized invoice line items | HIGH |
| `system_admin_users` | Admin user management | HIGH |
| `system_health_checks` | System monitoring | LOW |

### **4. Extra Tables in Existing (42):**

These exist but aren't in the proposed core schema:
- Analytics tables (2)
- Channel tables (3)
- Integration tables (7)
- Support tables (7)
- Referral tables (4)
- Configuration tables (6)
- And more...

**Decision:** Keep these tables as-is (they serve additional functionality)

---

## 🔍 Field-by-Field Analysis

### **core_tenants (50 columns) vs tenant_accounts**

#### **Fields in Existing (core_tenants):**
- `tenant_id`, `firm_name`, `firm_legal_name`, `slug`
- `primary_contact_name`, `primary_contact_email`, `primary_contact_phone`
- `street_address`, `city`, `state_code`, `zip_code`, `country`
- `practice_areas`, `jurisdictions`, `firm_size`
- `bar_number`, `bar_state`, `tax_id`
- `pricing_tier`, `price_per_booking`, `monthly_subscription_price`
- `status`, `onboarding_status`, `subscription_status`
- `container_id`, `database_name`, `database_host`
- `phone_channel_enabled`, `twilio_phone_number`
- `website_channel_enabled`, `website_widget_id`
- `activated_at`, `cancelled_at`, `trial_ends_at`
- `created_by`, `modified_by`, `created_at`, `updated_at`
- `is_active`, `deactivated_at`, `deactivated_by`, `metadata`

#### **Fields in Proposed (tenant_accounts):**
- `tenant_id`, `firm_name`, `firm_slug`, `firm_legal_name`, `firm_dba`
- `primary_contact_user_id` (references tenant_users)
- `primary_address_id` (references tenant_addresses)
- `firm_type`, `practice_areas`, `firm_size_attorneys`, `firm_size_staff`
- `timezone`, `account_status`, `account_status_reason`
- `trial_start_date`, `trial_end_date`, `trial_extended`
- `tenant_database_url`, `tenant_database_region`
- `api_key_hash`, `webhook_secret`, `ip_whitelist`, `mfa_required`
- `professional_liability_carrier`, `malpractice_coverage_amount`
- `onboarding_completed`, `onboarding_step`, `onboarding_completed_at`
- `activated_at`, `deactivated_at`, `cancelled_at`
- `created_at`, `updated_at`, `deleted_at`, `created_by`, `updated_by`

#### **Key Differences:**
1. **Address fields** - Existing has embedded, proposed has normalized (`tenant_addresses`)
2. **Contact fields** - Existing has embedded, proposed has normalized (`tenant_contacts`)
3. **Bar associations** - Existing has `bar_number`, `bar_state`, proposed has `tenant_bar_associations` table
4. **Field name differences:**
   - `slug` → `firm_slug`
   - `state_code` → (moved to `tenant_addresses.state_province`)
   - `zip_code` → (moved to `tenant_addresses.postal_code`)
   - `status` → `account_status`
   - `trial_ends_at` → `trial_end_date`
   - `modified_by` → `updated_by`
   - Missing: `deleted_at` (soft delete)

---

## 🎯 Migration Strategy

### **Phase 1: Create Missing Tables (No Dependencies)**
1. `tenant_addresses`
2. `tenant_bar_associations`
3. `system_admin_users`
4. `system_health_checks`

### **Phase 2: Create Tables with Dependencies**
5. `tenant_integrations` (depends on tenant_accounts)
6. `subscription_plan_features` (depends on subscription_plans)
7. `subscription_history` (depends on subscription_tenants)
8. `billing_invoice_line_items` (depends on billing_invoices)

### **Phase 3: Add Missing Columns to Existing Tables**
9. Add `deleted_at` to all tables (soft delete support)
10. Add missing fields to renamed tables

### **Phase 4: Rename Tables (After Data Migration)**
11. Rename 11 tables using `ALTER TABLE RENAME`
12. Update all foreign key references
13. Update all views
14. Update all indexes

### **Phase 5: Standardize Field Names**
15. Rename fields using `ALTER TABLE RENAME COLUMN`
16. Update all references

---

## ⚠️ Critical Considerations

### **1. Data Preservation:**
- ✅ **NO DROPS** - All existing data must be preserved
- ✅ **NO DELETES** - All existing records must remain
- ✅ **Migration scripts** - Move data from embedded fields to normalized tables

### **2. Foreign Key Dependencies:**
- Many tables reference `core_tenants.tenant_id`
- Need to update all foreign keys after rename
- Need to update all views that reference renamed tables

### **3. Application Code Impact:**
- All queries using old table names need updates
- All queries using old field names need updates
- Views need to be updated

### **4. Testing Required:**
- Test each phase independently
- Verify data integrity after each step
- Test application functionality

---

## 📝 Next Steps

1. ✅ **Database connected** - DONE
2. ✅ **Schema analyzed** - DONE
3. ⏳ **Create detailed migration script** - IN PROGRESS
4. ⏳ **Field-by-field mapping** - IN PROGRESS
5. ⏳ **Test migration on staging** - PENDING
6. ⏳ **Deploy to production** - PENDING

---

**Status:** Analysis complete, ready to create migration plan

