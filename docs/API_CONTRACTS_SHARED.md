# 📋 Shared API Contracts

**Purpose:** Define API contracts between SaaS Admin and Tenant App

**Last Updated:** 2025-01-19

---

## ⚠️ **BREAKING CHANGES - Table Names Updated**

**Date:** 2025-01-19  
**Priority:** HIGH

All SaaS Admin API endpoints now use standardized table names. See `docs/BREAKING_CHANGES_TENANT_APP.md` for details.

**Quick Reference:**
- `subscription_tenants` → `pricing_subscriptions`
- `subscription_plans` → `pricing_tiers`
- `tenant_accounts` → `core_tenants`
- `notifications` → `system_notifications`

---

## 🔌 API Endpoints

### **Subscription Management**

#### `GET /api/v1/tenants/[tenant_id]/subscription`
**Returns:** Current subscription with plan details

**Response Format:**
```typescript
{
  subscription: {
    subscription_id: string
    plan_id: string
    status: 'active' | 'past_due' | 'cancelled'
    plan: {
      plan_id: string
      plan_name: string
      plan_slug: string
      tier_name: string
      base_price_monthly: number
      max_monthly_calls: number
      max_users: number
      max_storage_gb: number
    }
  }
}
```

**⚠️ Note:** Uses `pricing_subscriptions` and `pricing_tiers` tables (updated 2025-01-19)

---

#### `POST /api/v1/tenants/[tenant_id]/subscription/change-plan`
**Body:**
```typescript
{
  new_plan_id: string
  effective_immediately?: boolean
}
```

**⚠️ Note:** Uses `pricing_subscriptions`, `pricing_tiers`, and `pricing_subscription_history` tables

---

#### `GET /api/v1/plans`
**Returns:** List of available subscription plans

**Response Format:**
```typescript
{
  plans: Array<{
    plan_id: string
    plan_name: string
    plan_slug: string
    tier_name: string
    tier_level: number
    base_price_monthly: number
    max_monthly_calls: number
    max_users: number
    max_storage_gb: number
  }>
}
```

**⚠️ Note:** Uses `pricing_tiers` table (updated 2025-01-19)

---

### **Tenant Management**

#### `POST /api/v1/leads/[lead_id]/convert-to-tenant`
**Body:**
```typescript
{
  plan_slug: string
  account_status?: 'trial' | 'active'
  trial_days?: number
}
```

**⚠️ Note:** Creates records in `core_tenants` and `pricing_subscriptions` tables (updated 2025-01-19)

---

### **Usage & Limits**

#### `GET /api/v1/tenants/[tenant_id]/usage-limits`
**Returns:** Current usage and limits

**Response Format:**
```typescript
{
  limits: {
    calls: { current: number, limit: number, exceeded: boolean }
    users: { current: number, limit: number, exceeded: boolean }
    storage: { current: number, limit: number, exceeded: boolean }
    apiRequests: { current: number, limit: number, exceeded: boolean }
  }
  plan: {
    plan_id: string
    plan_name: string
    tier_name: string
  }
}
```

**⚠️ Note:** Uses `pricing_subscriptions` and `pricing_tiers` tables (updated 2025-01-19)

---

#### `GET /api/v1/tenants/[tenant_id]/modules`
**Returns:** Module access status

**Response Format:**
```typescript
{
  modules: {
    intake: { enabled: boolean }
    draft: { enabled: boolean }
    settle: { enabled: boolean }
    connect: { enabled: boolean }
    verify: { enabled: boolean }
  }
  plan: {
    plan_id: string
    plan_name: string
    tier_name: string
  }
}
```

**⚠️ Note:** Uses `pricing_subscriptions` and `pricing_tiers` tables (updated 2025-01-19)

---

## 📝 Table Name Reference

### **Current Table Names (After Standardization):**

- ✅ `core_tenants` - Tenant accounts
- ✅ `pricing_tiers` - Subscription plans
- ✅ `pricing_subscriptions` - Active subscriptions
- ✅ `pricing_subscription_history` - Subscription change history
- ✅ `pricing_plan_features` - Plan features
- ✅ `system_notifications` - System-wide notifications
- ✅ `tenant_notifications` - Tenant-specific notifications
- ✅ `support_notifications` - Support-related notifications

### **Deprecated (Do Not Use):**

- ❌ `subscription_tenants` → Use `pricing_subscriptions`
- ❌ `subscription_plans` → Use `pricing_tiers`
- ❌ `subscription_history` → Use `pricing_subscription_history`
- ❌ `subscription_plan_features` → Use `pricing_plan_features`
- ❌ `tenant_accounts` → Use `core_tenants`
- ❌ `notifications` → Use `system_notifications`

---

## 🔄 Version History

**2025-01-19:** Table names standardized
- All `subscription_*` → `pricing_*`
- `tenant_accounts` → `core_tenants`
- `notifications` → `system_notifications`

---

**Last Updated:** 2025-01-19
