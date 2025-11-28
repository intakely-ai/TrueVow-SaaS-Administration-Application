# 📋 Early Phase Missing Tables - Round 3

**Date:** 2025-01-19  
**Status:** Ready to Create/Fix  
**Source:** Phase 2 documentation review

---

## 📊 Summary

**Total Tables Checked:** 22  
**Existing:** 20  
**Missing:** 2  
**Naming Issues:** 1

---

## ❌ Missing Tables (2)

### **1. `staff_availability`**
- **Purpose:** Staff availability schedules for calendar/appointments
- **Source:** `TrueVow-Complete-System-Documentation-Phase2.md` Section 11.6
- **Status:** ❌ Missing
- **Should Be:** `staff_availability` (correct naming)
- **Note:** May be part of calendar system

### **2. `tags`**
- **Purpose:** Tag definitions for contacts, leads, etc.
- **Source:** `TrueVow-Complete-System-Documentation-Phase2.md` Section 11.10.c
- **Status:** ❌ Missing
- **Should Be:** `system_tags` (to follow naming convention)
- **Note:** May already exist as `system_tags` - need to verify

---

## ⚠️ Naming Convention Issues (1)

### **1. `notifications` → `system_notifications`**
- **Current:** `notifications`
- **Should Be:** `system_notifications`
- **Reason:** Should use `system_` prefix to distinguish from `support_notifications` and `tenant_notifications`
- **Status:** ⚠️ Needs renaming (migration 020 should handle this)

---

## ✅ Tables Already Following Conventions

Most tables already follow naming conventions:

- ✅ `marketing_campaigns` - Correct prefix
- ✅ `marketing_email_campaigns` - Correct prefix
- ✅ `marketing_sms_campaigns` - Correct prefix
- ✅ `affiliates` - May need `referral_` prefix (check purpose)
- ✅ `partners` - May need `referral_` prefix (check purpose)
- ✅ `territories` - May need `referral_` prefix (check purpose)
- ✅ `customer_success_metrics` - Correct naming
- ✅ `billing_discounts` - Correct prefix
- ✅ `billing_disputes` - Correct prefix
- ✅ `communications_log` - Correct naming
- ✅ `tasks` - May need prefix (check purpose)
- ✅ `custom_fields` - Correct naming
- ✅ `organization_teams` - May need prefix (check purpose)
- ✅ `system_admin_roles` - Correct prefix
- ✅ `system_admin_permissions` - Correct prefix
- ✅ `tenant_calendar_*` - Correct prefix
- ✅ `appointments` - Correct naming

---

## 📝 Notes

1. **Early Migration Tables:** Already standardized (migration 005 handled `tenant_accounts` → `core_tenants`)

2. **Subscription Tables:** Already standardized (`subscription_*` → `pricing_*`)

3. **Tags:** Need to check if `system_tags` exists (from migration 012)

4. **Staff Availability:** May be part of calendar system, check migration 015

---

## ✅ Next Steps

1. **Create Missing Tables:**
   - `staff_availability` (if not in calendar migration)
   - `system_tags` (if `tags` doesn't exist and `system_tags` doesn't exist)

2. **Rename Existing Tables:**
   - `notifications` → `system_notifications` (migration 020)

3. **Verify Naming:**
   - Check if `affiliates`, `partners`, `territories` should use `referral_` prefix
   - Check if `tasks` should use `support_` or `system_` prefix
   - Check if `organization_teams` should use `system_` or `tenant_` prefix

---

**Last Updated:** 2025-01-19

