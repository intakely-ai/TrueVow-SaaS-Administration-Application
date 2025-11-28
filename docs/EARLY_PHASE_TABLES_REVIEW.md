# 📋 Early Phase Tables Review - Round 3

**Date:** 2025-01-19  
**Status:** Review Complete  
**Source:** Early migrations (003, 004) and Phase 2 documentation

---

## 📊 Summary

**Early Migration Tables (003, 004):** ✅ Already Standardized  
**Phase 2 Documentation Tables:** Reviewing for missing tables

---

## ✅ Early Migration Tables Status

### **Tables from Migrations 003 & 004:**

These tables were created with old naming (`tenant_accounts`, `subscription_*`) but have been **already standardized**:

| Old Name | New Name | Status |
|----------|----------|--------|
| `tenant_accounts` | `core_tenants` | ✅ Standardized |
| `subscription_plans` | `pricing_tiers` | ✅ Standardized |
| `subscription_tenants` | `pricing_subscriptions` | ✅ Standardized |
| `subscription_plan_features` | `pricing_plan_features` | ✅ Standardized |
| `subscription_history` | `pricing_subscription_history` | ✅ Standardized |

**Result:** All early migration tables follow naming conventions. No action needed.

---

## 📋 Phase 2 Documentation Tables

### **Tables Mentioned in Phase 2 Documentation:**

From `TrueVow-Complete-System-Documentation-Phase2.md`, these tables were documented:

1. **Marketing Tables:**
   - `marketing_campaigns` - Email/SMS campaigns
   - `marketing_email_campaigns` - Email campaign details
   - `marketing_sms_campaigns` - SMS campaign details

2. **Partner/Referral Tables:**
   - `partners` - Partner organizations
   - `affiliates` - Affiliate tracking
   - `territories` - Territory management

3. **Customer Success:**
   - `customer_success_metrics` - CS metrics tracking

4. **Calendar Tables:**
   - `tenant_calendar_assignments` - ✅ Created (migration 015)
   - `tenant_calendar_connections` - ✅ Created (migration 015)
   - `tenant_calendar_sync_settings` - ✅ Created (migration 015)
   - `appointments` - ✅ Created (migration 015)
   - `staff_availability` - ✅ Created (migration 015)

5. **Billing Tables:**
   - `billing_discounts` - Discount codes/offers
   - `billing_disputes` - Payment disputes

6. **Communications:**
   - `communications_log` - Communication history

7. **Tasks & Notifications:**
   - `tasks` - Task management
   - `notifications` - ⚠️ Should be `system_notifications`

8. **Tags & Custom Fields:**
   - `tags` - Tag definitions
   - `custom_fields` - Custom field definitions

9. **Organization:**
   - `organization_teams` - Team management

10. **System Admin:**
    - `system_admin_roles` - Admin role definitions
    - `system_admin_permissions` - Admin permission definitions

---

## 🔍 Naming Convention Recommendations

### **Tables That May Need Renaming:**

1. **`notifications`** → `system_notifications`
   - **Reason:** Should use `system_` prefix to distinguish from `support_notifications` and `tenant_notifications`
   - **Status:** ⚠️ Needs renaming (migration 020 should handle this)

2. **`partners`** → `referral_partners` (if referral-related)
   - **Reason:** Should use `referral_` prefix if part of referral system
   - **Status:** ⚠️ Check if exists and purpose

3. **`affiliates`** → `referral_affiliates` (if referral-related)
   - **Reason:** Should use `referral_` prefix if part of referral system
   - **Status:** ⚠️ Check if exists and purpose

4. **`territories`** → `referral_territories` (if referral-related)
   - **Reason:** Should use `referral_` prefix if part of referral system
   - **Status:** ⚠️ Check if exists and purpose

5. **`tasks`** → `support_tasks` or `system_tasks`
   - **Reason:** Should use appropriate prefix based on purpose
   - **Status:** ⚠️ Check if exists and purpose

6. **`tags`** → `system_tags` or `support_tags`
   - **Reason:** Should use appropriate prefix based on purpose
   - **Status:** ⚠️ Check if exists (may already be `system_tags`)

7. **`organization_teams`** → `system_teams` or `tenant_teams`
   - **Reason:** Should use appropriate prefix based on purpose
   - **Status:** ⚠️ Check if exists and purpose

---

## ✅ Next Steps

1. **Run Phase 2 Table Check:** Verify which tables exist and which are missing
2. **Check Naming:** Identify tables that need renaming to follow conventions
3. **Create Missing Tables:** Create any missing tables with proper naming
4. **Rename Existing Tables:** Standardize any tables with incorrect naming

---

**Last Updated:** 2025-01-19

