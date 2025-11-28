# 🚨 BREAKING CHANGES: Table Name Updates Required

**Date:** 2025-01-19  
**Priority:** ⚠️ **CRITICAL - BREAKING CHANGES**  
**Target:** Tenant App Agent  
**Status:** ✅ SaaS Admin Complete | ⚠️ Tenant App Pending

---

## 📋 Executive Summary

The SaaS Admin database has standardized all table names to follow prefix-based naming conventions. **All SaaS Admin API endpoints and code have been updated.** The Tenant App must update all references to these tables when calling SaaS Admin APIs.

---

## ⚠️ Breaking Changes

### **1. Subscription Tables**

| Old Name | New Name | Impact |
|----------|----------|--------|
| `subscription_tenants` | `pricing_subscriptions` | ⚠️ **BREAKING** |
| `subscription_plans` | `pricing_tiers` | ⚠️ **BREAKING** |
| `subscription_history` | `pricing_subscription_history` | ⚠️ **BREAKING** |
| `subscription_plan_features` | `pricing_plan_features` | ⚠️ **BREAKING** |

### **2. Tenant Tables**

| Old Name | New Name | Impact |
|----------|----------|--------|
| `tenant_accounts` | `core_tenants` | ⚠️ **BREAKING** |

### **3. Notification Tables**

| Old Name | New Name | Impact |
|----------|----------|--------|
| `notifications` | `system_notifications` | ⚠️ **BREAKING** |

---

## 🔧 Required Updates

### **1. API Client Code**

Update all Supabase client calls:

```typescript
// ❌ OLD - Will break
.from('subscription_tenants')
.from('subscription_plans')
.from('tenant_accounts')
.from('notifications')

// ✅ NEW - Correct
.from('pricing_subscriptions')
.from('pricing_tiers')
.from('core_tenants')
.from('system_notifications')
```

### **2. API Response Handling**

Update field access in API responses:

```typescript
// ❌ OLD - Will break
subscription.subscription_plans.plan_name
subscription.subscription_tenants.status
tenant.tenant_accounts.firm_name

// ✅ NEW - Correct
subscription.pricing_tiers.plan_name
subscription.pricing_subscriptions.status
tenant.core_tenants.firm_name
```

### **3. TypeScript Types**

Update type definitions:

```typescript
// ❌ OLD
interface SubscriptionPlan { ... }
interface SubscriptionTenant { ... }
interface TenantAccount { ... }

// ✅ NEW
interface PricingTier { ... }
interface PricingSubscription { ... }
interface CoreTenant { ... }
```

### **4. Query Joins**

Update Supabase query joins:

```typescript
// ❌ OLD
.select(`
  *,
  subscription_plans!inner(*),
  tenant_accounts!inner(*)
`)

// ✅ NEW
.select(`
  *,
  pricing_tiers!inner(*),
  core_tenants!inner(*)
`)
```

---

## 📋 Migration Checklist

- [ ] Search codebase for `subscription_tenants` → Update to `pricing_subscriptions`
- [ ] Search codebase for `subscription_plans` → Update to `pricing_tiers`
- [ ] Search codebase for `subscription_history` → Update to `pricing_subscription_history`
- [ ] Search codebase for `subscription_plan_features` → Update to `pricing_plan_features`
- [ ] Search codebase for `tenant_accounts` → Update to `core_tenants`
- [ ] Search codebase for `notifications` (table) → Update to `system_notifications`
- [ ] Update all API client code
- [ ] Update TypeScript types/interfaces
- [ ] Update API response handlers
- [ ] Update query joins
- [ ] Test all API integrations
- [ ] Update documentation

---

## 🔍 How to Find References

### **Search Commands:**

```bash
# Find all references
grep -r "subscription_tenants" app/
grep -r "subscription_plans" app/
grep -r "tenant_accounts" app/
grep -r "from.*notifications" app/

# Find in TypeScript
grep -r "SubscriptionTenant\|SubscriptionPlan\|TenantAccount" app/ --include="*.ts" --include="*.tsx"
```

---

## 📖 Affected API Endpoints

All SaaS Admin API endpoints now use the new table names. If Tenant App calls any of these, ensure responses are handled correctly:

1. `GET /api/v1/tenants/[tenant_id]/subscription`
2. `POST /api/v1/tenants/[tenant_id]/subscription/change-plan`
3. `GET /api/v1/plans`
4. `POST /api/v1/leads/[lead_id]/convert-to-tenant`
5. `GET /api/v1/dashboard/overview`
6. `GET /api/v1/tenants/[tenant_id]/usage-limits`
7. `GET /api/v1/tenants/[tenant_id]/modules`
8. `GET /api/v1/billing/subscriptions`

---

## ✅ Tables That Did NOT Change

These tables remain the same:

- ✅ `core_users` - No change
- ✅ `core_contacts` - No change
- ✅ `billing_invoices` - No change
- ✅ `billing_transactions` - No change
- ✅ `support_tickets` - No change
- ✅ `support_messages` - No change
- ✅ `tenant_settings` - No change
- ✅ `tenant_notifications` - No change (different from `system_notifications`)
- ✅ `support_notifications` - No change (different from `system_notifications`)

---

## 📞 Coordination

**SaaS Admin Agent:** ✅ All changes complete  
**Tenant App Agent:** ⚠️ **Action Required**

**Questions?** Refer to:
- `docs/TABLE_NAME_CHANGES_FOR_TENANT_APP.md` - Complete migration guide
- `docs/ALL_CODE_REFERENCES_UPDATED.md` - List of all changes in SaaS Admin
- `docs/TABLE_NAME_STANDARDIZATION_COMPLETE.md` - Standardization summary

---

**Last Updated:** 2025-01-19  
**Next Review:** After Tenant App updates complete


