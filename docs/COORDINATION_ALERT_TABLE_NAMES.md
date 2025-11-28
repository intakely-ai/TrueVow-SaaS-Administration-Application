# 🚨 COORDINATION ALERT: Table Name Changes

**Date:** 2025-01-19  
**Priority:** ⚠️ **HIGH - BREAKING CHANGES**  
**Target:** Tenant App Agent

---

## 📋 Quick Summary

The SaaS Admin database has standardized table names. **All SaaS Admin code has been updated.** The Tenant App agent must update any references to these tables.

---

## ⚠️ Breaking Changes

| Old Name | New Name | Files to Update |
|----------|----------|-----------------|
| `subscription_tenants` | `pricing_subscriptions` | All API calls, types, queries |
| `subscription_plans` | `pricing_tiers` | All API calls, types, queries |
| `subscription_history` | `pricing_subscription_history` | All API calls, types, queries |
| `subscription_plan_features` | `pricing_plan_features` | All API calls, types, queries |
| `tenant_accounts` | `core_tenants` | All API calls, types, queries |
| `notifications` | `system_notifications` | All API calls, types, queries |

---

## 📝 Action Items for Tenant App Agent

1. **Search codebase** for old table names
2. **Update API client code** to use new table names
3. **Update TypeScript types** if they reference old names
4. **Update API response handlers** to use new field names
5. **Test all integrations** with SaaS Admin APIs

---

## 📖 Full Details

See: `docs/TABLE_NAME_CHANGES_FOR_TENANT_APP.md` for complete migration guide.

---

**Status:** ✅ SaaS Admin Complete | ⚠️ Tenant App Pending


