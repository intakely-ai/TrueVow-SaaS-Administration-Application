# ⚠️ TENANT APP UPDATE REQUIRED - BREAKING CHANGES

**Date:** 2025-01-19  
**Priority:** 🔴 **CRITICAL**  
**Status:** ✅ SaaS Admin Complete | ⚠️ Tenant App Action Required

---

## 🚨 Action Required

The SaaS Admin database has standardized table names. **All SaaS Admin code has been updated.** The Tenant App **MUST** update all references to these tables.

---

## 📋 Table Name Changes

| Old Name | New Name |
|----------|----------|
| `subscription_tenants` | `pricing_subscriptions` |
| `subscription_plans` | `pricing_tiers` |
| `subscription_history` | `pricing_subscription_history` |
| `subscription_plan_features` | `pricing_plan_features` |
| `tenant_accounts` | `core_tenants` |
| `notifications` | `system_notifications` |

---

## 📖 Documentation

**Primary Guide:** `docs/BREAKING_CHANGES_TENANT_APP.md`

**Additional Resources:**
- `docs/TABLE_NAME_CHANGES_FOR_TENANT_APP.md` - Detailed migration guide
- `docs/API_CONTRACTS_SHARED.md` - Updated API contracts
- `docs/ALL_CODE_REFERENCES_UPDATED.md` - List of all changes in SaaS Admin
- `docs/COORDINATION_SUMMARY_TABLE_NAMES.md` - Coordination summary

---

## 🔍 Quick Search Commands

```bash
# Find all references in Tenant App
grep -r "subscription_tenants" app/
grep -r "subscription_plans" app/
grep -r "tenant_accounts" app/
grep -r "from.*notifications" app/
```

---

## ✅ Migration Checklist

- [ ] Search codebase for old table names
- [ ] Update API client code
- [ ] Update TypeScript types
- [ ] Update API response handlers
- [ ] Test all integrations
- [ ] Update documentation

---

**See:** `docs/BREAKING_CHANGES_TENANT_APP.md` for complete details.


