# ⚠️ TENANT APP UPDATE REQUIRED

**Date:** 2025-01-19  
**Priority:** 🔴 **CRITICAL**

---

## 🚨 Action Required

The SaaS Admin database has standardized table names. **All SaaS Admin code has been updated.** The Tenant App **MUST** update all references.

---

## 📋 Quick Reference

| Old Name | New Name |
|----------|----------|
| `subscription_tenants` | `pricing_subscriptions` |
| `subscription_plans` | `pricing_tiers` |
| `subscription_history` | `pricing_subscription_history` |
| `subscription_plan_features` | `pricing_plan_features` |
| `tenant_accounts` | `core_tenants` |
| `notifications` | `system_notifications` |

---

## 📖 Full Details

See: `docs/BREAKING_CHANGES_TENANT_APP.md` for complete migration guide.

---

**Status:** ✅ SaaS Admin Complete | ⚠️ Tenant App Pending


