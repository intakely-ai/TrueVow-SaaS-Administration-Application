# 🚨 TENANT APP AGENT - READ THIS FIRST

**Date:** 2025-01-19  
**Priority:** 🔴 **CRITICAL - BREAKING CHANGES**

---

## ⚠️ ACTION REQUIRED

The SaaS Admin database has standardized table names. **All SaaS Admin code has been updated.** You **MUST** update all references in Tenant App.

---

## 📋 What Changed

| Old Name | New Name |
|----------|----------|
| `subscription_tenants` | `pricing_subscriptions` |
| `subscription_plans` | `pricing_tiers` |
| `subscription_history` | `pricing_subscription_history` |
| `subscription_plan_features` | `pricing_plan_features` |
| `tenant_accounts` | `core_tenants` |
| `notifications` | `system_notifications` |

---

## 📖 Where to Start

1. **Read:** `docs/BREAKING_CHANGES_TENANT_APP.md` - Complete migration guide
2. **Check:** `docs/API_CONTRACTS_SHARED.md` - Updated API contracts
3. **Search:** Your codebase for old table names
4. **Update:** All references to use new names
5. **Test:** All API integrations

---

## 🔍 Quick Search

```bash
grep -r "subscription_tenants" app/
grep -r "subscription_plans" app/
grep -r "tenant_accounts" app/
```

---

## ✅ Status

- ✅ SaaS Admin: All code updated
- ⚠️ Tenant App: **Action Required**

---

**See:** `docs/BREAKING_CHANGES_TENANT_APP.md` for complete details.


