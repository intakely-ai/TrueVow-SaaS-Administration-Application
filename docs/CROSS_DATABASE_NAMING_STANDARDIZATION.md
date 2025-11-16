# 🔗 Cross-Database Naming Standardization Plan

**Date:** January 2025  
**Status:** ✅ Both Databases Inspected  
**SaaS Admin Tables:** 54  
**Tenant App Tables:** 50

---

## 📊 Executive Summary

### **Current State:**
- ✅ **SaaS Admin Database:** 54 tables inspected
- ✅ **Tenant App Database:** 50 tables inspected
- ⚠️ **Naming Inconsistencies:** 5 identified
- ⚠️ **Potential Redundancies:** 1 identified
- ✅ **Mapping Opportunities:** 1 identified

### **Key Findings:**
1. **Different Prefix Patterns:** SaaS Admin uses `core_*`, `pricing_*`, `billing_*` while Tenant App uses various prefixes
2. **Overlapping Tables:** Some tables exist in both databases with different purposes
3. **Field Naming:** Generally consistent but some differences exist

---

## 🎯 Naming Convention Rules (Applied to Both Databases)

### **1. Category Prefixes (Keep Similar Prefixes Together):**

#### **SaaS Admin Prefixes:**
- `core_*` - Foundational tables (tenants, users, contacts)
- `pricing_*` - Pricing/subscription tables
- `billing_*` - Billing/payment tables
- `config_*` - Configuration tables
- `system_*` - System administration tables
- `integration_*` - Integration tables
- `support_*` - Support tables
- `analytics_*` - Analytics tables
- `channel_*` - Channel tables
- `referral_*` - Referral tables

#### **Tenant App Prefixes:**
- `calendar_*` - Calendar/scheduling (11 tables) ✅ **GOOD**
- `intake_*` - Intake management (5 tables) ✅ **GOOD**
- `practice_*` - Practice areas (4 tables) ✅ **GOOD**
- `engagement_*` - Engagement letters (2 tables) ✅ **GOOD**
- `lead_*` - Lead management (2 tables) ✅ **GOOD**
- `user_*` - User management (2 tables) ✅ **GOOD**
- `addresses` - Addresses (1 table) ⚠️ **SHOULD BE `addresses_*` or `core_addresses`**
- `contacts` - Contacts (1 table) ⚠️ **SHOULD BE `contacts_*` or `core_contacts`**
- `tenants` - Tenants (1 table) ⚠️ **SHOULD BE `core_tenants`**
- `audit_logs` - Audit logs ⚠️ **SHOULD BE `audit_*` or `system_audit_logs`**

---

## 🔍 Detailed Comparison

### **1. Tables with Similar Names:**

| SaaS Admin | Tenant App | Relationship | Action |
|------------|------------|--------------|--------|
| `core_contacts` | `contacts` | Different purposes (admin vs client) | ✅ **KEEP AS-IS** (different purposes) |
| `core_users` | `user_profiles` | May overlap | ⚠️ **REVIEW** (check if redundant) |
| `core_tenants` | `tenants` | May overlap | ⚠️ **REVIEW** (check if redundant) |
| `audit_log` | `audit_logs` | Similar purpose | ⚠️ **STANDARDIZE** (use `audit_*` prefix) |
| `notifications` | (none) | SaaS Admin only | ✅ **KEEP** |

### **2. Field Naming Comparison:**

#### **Contacts Tables:**

**SaaS Admin (`core_contacts`):**
- `contact_id`, `tenant_id`, `first_name`, `last_name`, `email`, `phone`
- `contact_type`, `is_active`, `created_at`, `updated_at`, `deleted_at`

**Tenant App (`contacts`):**
- `contact_id`, `tenant_id`, `first_name`, `last_name`, `email`, `phone`
- `contact_type`, `is_active`, `created_at`, `updated_at`, `is_deleted`, `deleted_at`

**✅ Common Fields (9):**
- `contact_id`, `tenant_id`, `first_name`, `last_name`, `email`, `phone`, `contact_type`, `is_active`, `created_at`, `updated_at`

**⚠️ Naming Difference:**
- SaaS Admin: `deleted_at` (soft delete)
- Tenant App: `is_deleted` + `deleted_at` (both present)

**Recommendation:** Standardize to use only `deleted_at` (NULL = not deleted, timestamp = deleted)

---

## 📋 Standardization Recommendations

### **Priority 1: High Impact**

#### **1. Standardize Soft Delete Fields**

**Current State:**
- SaaS Admin: Uses `deleted_at` (consistent)
- Tenant App: Uses `is_deleted` + `deleted_at` (inconsistent)

**Action:**
- ✅ **SaaS Admin:** Keep `deleted_at` (already correct)
- ⚠️ **Tenant App:** Migrate from `is_deleted` to `deleted_at` only
  - Remove `is_deleted` column
  - Use `deleted_at IS NULL` for active records
  - Use `deleted_at IS NOT NULL` for deleted records

#### **2. Standardize Audit Log Naming**

**Current State:**
- SaaS Admin: `audit_log`
- Tenant App: `audit_logs`

**Action:**
- ✅ **SaaS Admin:** Rename to `audit_logs` (plural, matches Tenant App)
- ✅ **Tenant App:** Keep `audit_logs` (already correct)

**OR**

- ✅ **SaaS Admin:** Keep `audit_log` (singular)
- ⚠️ **Tenant App:** Rename to `audit_log` (singular, matches SaaS Admin)

**Recommendation:** Use `audit_logs` (plural) - more common convention

### **Priority 2: Medium Impact**

#### **3. Review User Tables**

**Current State:**
- SaaS Admin: `core_users`
- Tenant App: `user_profiles`, `user_roles`

**Action:**
- ⚠️ **Review:** Determine if `core_users` and `user_profiles` are redundant
- ✅ **If Different Purposes:** Keep both (SaaS Admin = admin users, Tenant App = operational users)
- ⚠️ **If Redundant:** Define master data source and sync strategy

#### **4. Review Tenant Tables**

**Current State:**
- SaaS Admin: `core_tenants`
- Tenant App: `tenants`

**Action:**
- ⚠️ **Review:** Determine if `core_tenants` and `tenants` are redundant
- ✅ **If Different Purposes:** Keep both (SaaS Admin = tenant management, Tenant App = tenant settings)
- ⚠️ **If Redundant:** Define master data source and sync strategy

### **Priority 3: Low Impact (Cosmetic)**

#### **5. Standardize Table Prefixes**

**Current State:**
- Tenant App has some tables without prefixes: `addresses`, `contacts`, `tenants`

**Action:**
- ⚠️ **Option A:** Add prefixes: `core_addresses`, `core_contacts`, `core_tenants`
- ✅ **Option B:** Keep as-is if they're clearly different from SaaS Admin tables

**Recommendation:** Keep as-is if purposes are clearly different

---

## 🔄 Field Name Standardization

### **Standard Field Naming Patterns:**

#### **1. Primary Keys:**
- ✅ Use `{table_name}_id` (e.g., `contact_id`, `user_id`, `tenant_id`)
- ✅ Use UUID type for all IDs

#### **2. Foreign Keys:**
- ✅ Use `{referenced_table}_id` (e.g., `tenant_id`, `user_id`, `contact_id`)
- ✅ Match the primary key name of referenced table

#### **3. Timestamps:**
- ✅ Use `created_at` (TIMESTAMPTZ)
- ✅ Use `updated_at` (TIMESTAMPTZ)
- ✅ Use `deleted_at` (TIMESTAMPTZ, NULL = not deleted)
- ✅ Use `*_at` suffix for all timestamp fields

#### **4. Boolean Fields:**
- ✅ Use `is_*` prefix (e.g., `is_active`, `is_deleted`)
- ⚠️ **Exception:** For soft deletes, use `deleted_at` instead of `is_deleted`

#### **5. Status Fields:**
- ✅ Use `status` or `{entity}_status` (e.g., `status`, `account_status`)
- ✅ Use ENUM or CHECK constraint for valid values

#### **6. Modified By Fields:**
- ✅ Use `created_by` (UUID, references user)
- ✅ Use `updated_by` or `modified_by` (UUID, references user)
- ⚠️ **Standardize:** Use `updated_by` (not `modified_by`)

---

## 📝 Migration Plan

### **Phase 1: Field Standardization (No Breaking Changes)**

1. **Standardize Soft Delete:**
   - Tenant App: Remove `is_deleted` column
   - Update queries to use `deleted_at IS NULL` instead

2. **Standardize Modified By:**
   - Tenant App: Rename `modified_by` → `updated_by` (if exists)
   - Update all references

### **Phase 2: Table Naming (Requires Application Updates)**

3. **Standardize Audit Log:**
   - Choose: `audit_log` (singular) or `audit_logs` (plural)
   - Rename in one database to match the other
   - Update all queries and application code

### **Phase 3: Review Redundancies (Requires Analysis)**

4. **Review User Tables:**
   - Analyze `core_users` vs `user_profiles`
   - Define master data source
   - Implement sync strategy if needed

5. **Review Tenant Tables:**
   - Analyze `core_tenants` vs `tenants`
   - Define master data source
   - Implement sync strategy if needed

---

## ✅ Immediate Actions

### **1. Document Current State:**
- ✅ SaaS Admin schema documented
- ✅ Tenant App schema documented
- ✅ Cross-database comparison completed

### **2. Create Field Mapping Document:**
- Map all common fields between databases
- Document field name differences
- Create sync strategy for overlapping data

### **3. Standardize Soft Delete:**
- Remove `is_deleted` from Tenant App
- Use only `deleted_at` pattern

### **4. Review Redundancies:**
- Determine if `core_users` and `user_profiles` are redundant
- Determine if `core_tenants` and `tenants` are redundant
- Define master data sources

---

## 📊 Summary

### **Naming Consistency Score:**
- **SaaS Admin:** 8/10 (good prefix organization)
- **Tenant App:** 7/10 (good prefix organization, some inconsistencies)

### **Key Improvements Needed:**
1. ⚠️ Standardize soft delete pattern (`deleted_at` only)
2. ⚠️ Standardize audit log naming (`audit_logs`)
3. ⚠️ Review user/tenant table redundancies
4. ✅ Keep existing prefix patterns (they're well organized)

### **Overall Assessment:**
✅ **GOOD:** Both databases have well-organized prefix patterns  
⚠️ **NEEDS WORK:** Some field naming inconsistencies  
✅ **RECOMMENDATION:** Minor standardization needed, no major restructuring required

---

**Next Steps:** Review this document and approve standardization plan before implementing changes.

