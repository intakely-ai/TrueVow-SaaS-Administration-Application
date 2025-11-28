# 🔄 Table Name Changes - Update for Tenant App Agent

**Date:** 2025-01-19  
**Priority:** ⚠️ **HIGH** - Breaking Changes  
**Status:** ✅ SaaS Admin Updated, Tenant App Needs Update

---

## 📋 Summary

The SaaS Admin database has standardized table names to follow prefix-based naming conventions. **All API endpoints and code references in SaaS Admin have been updated.** The Tenant App agent needs to update any references to these tables when calling SaaS Admin APIs.

---

## ⚠️ Breaking Changes

### **1. Subscription Tables**

| Old Name | New Name | Impact |
|----------|----------|--------|
| `subscription_tenants` | `pricing_subscriptions` | ⚠️ **BREAKING** - All API calls must use new name |
| `subscription_plans` | `pricing_tiers` | ⚠️ **BREAKING** - All API calls must use new name |
| `subscription_history` | `pricing_subscription_history` | ⚠️ **BREAKING** - All API calls must use new name |
| `subscription_plan_features` | `pricing_plan_features` | ⚠️ **BREAKING** - All API calls must use new name |

### **2. Tenant Tables**

| Old Name | New Name | Impact |
|----------|----------|--------|
| `tenant_accounts` | `core_tenants` | ⚠️ **BREAKING** - All API calls must use new name |

### **3. Notification Tables**

| Old Name | New Name | Impact |
|----------|----------|--------|
| `notifications` | `system_notifications` | ⚠️ **BREAKING** - All API calls must use new name |

---

## 📝 API Endpoints Affected

### **SaaS Admin API Endpoints (Updated):**

All these endpoints now use the new table names:

1. **Subscription Endpoints:**
   - `GET /api/v1/tenants/[tenant_id]/subscription` - Uses `pricing_subscriptions` and `pricing_tiers`
   - `POST /api/v1/tenants/[tenant_id]/subscription/change-plan` - Uses `pricing_subscriptions`, `pricing_tiers`, `pricing_subscription_history`
   - `GET /api/v1/plans` - Uses `pricing_tiers`

2. **Billing Endpoints:**
   - `POST /api/cron/billing/generate-invoices` - Uses `pricing_subscriptions` and `pricing_tiers`
   - `POST /api/cron/billing/dunning-workflow` - Uses `pricing_subscriptions`
   - `GET /api/v1/billing/subscriptions` - Uses `pricing_subscriptions`

3. **Tenant Management:**
   - `POST /api/v1/leads/[lead_id]/convert-to-tenant` - Uses `core_tenants` and `pricing_subscriptions`
   - `GET /api/v1/dashboard/overview` - Uses `pricing_subscriptions`

4. **Usage & Modules:**
   - `GET /api/v1/tenants/[tenant_id]/usage-limits` - Uses `pricing_subscriptions` and `pricing_tiers`
   - `GET /api/v1/tenants/[tenant_id]/modules` - Uses `pricing_subscriptions` and `pricing_tiers`

---

## 🔧 Required Updates for Tenant App

### **1. API Client Code**

If Tenant App has any direct database queries or API clients that reference these tables, update them:

```typescript
// ❌ OLD
.from('subscription_tenants')
.from('subscription_plans')
.from('tenant_accounts')
.from('notifications')

// ✅ NEW
.from('pricing_subscriptions')
.from('pricing_tiers')
.from('core_tenants')
.from('system_notifications')
```

### **2. API Response Handling**

If Tenant App processes responses from SaaS Admin APIs, ensure field names are updated:

```typescript
// ❌ OLD
subscription.subscription_plans.plan_name
subscription.subscription_tenants.status

// ✅ NEW
subscription.pricing_tiers.plan_name
subscription.pricing_subscriptions.status
```

### **3. Type Definitions**

Update TypeScript types/interfaces if they reference old table names:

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

---

## 📋 Migration Checklist for Tenant App

- [ ] Search codebase for `subscription_tenants` → Update to `pricing_subscriptions`
- [ ] Search codebase for `subscription_plans` → Update to `pricing_tiers`
- [ ] Search codebase for `subscription_history` → Update to `pricing_subscription_history`
- [ ] Search codebase for `subscription_plan_features` → Update to `pricing_plan_features`
- [ ] Search codebase for `tenant_accounts` → Update to `core_tenants`
- [ ] Search codebase for `notifications` (table) → Update to `system_notifications`
- [ ] Update API client code
- [ ] Update TypeScript types/interfaces
- [ ] Update API response handlers
- [ ] Test all API integrations with SaaS Admin
- [ ] Update documentation

---

## 🔍 How to Find References

### **Search Commands:**

```bash
# Find all references to old table names
grep -r "subscription_tenants" app/
grep -r "subscription_plans" app/
grep -r "tenant_accounts" app/
grep -r "from.*notifications" app/

# Find in TypeScript files
grep -r "SubscriptionTenant\|SubscriptionPlan\|TenantAccount" app/ --include="*.ts" --include="*.tsx"
```

---

## ✅ Tables That Did NOT Change

These tables remain the same and do not need updates:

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
**Tenant App Agent:** ⚠️ **Action Required** - Update references

**Questions?** Refer to:
- `docs/ALL_CODE_REFERENCES_UPDATED.md` - Complete list of changes in SaaS Admin
- `docs/TABLE_NAME_STANDARDIZATION_COMPLETE.md` - Standardization summary
- `supabase/migrations/020_standardize_table_names.sql` - Migration file

---

**Last Updated:** 2025-01-19  
**Next Review:** After Tenant App updates complete


