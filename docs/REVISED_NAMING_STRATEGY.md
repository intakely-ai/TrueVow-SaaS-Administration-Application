# 📋 Revised Naming Strategy - Preserving Category Prefixes

**Date:** January 2025  
**Principle:** Keep similar prefixes for tables in the same category for developer ease

---

## 🔍 Current Table Count: **54 Tables**

### **Existing Prefix Patterns (KEEP THESE):**

#### **1. `core_*` - Foundational Tables (4 tables):**
- ✅ `core_tenants` - **KEEP** (foundational tenant data)
- ✅ `core_users` - **KEEP** (foundational user data)
- ✅ `core_contacts` - **KEEP** (foundational contact data)
- ✅ `core_user_roles` - **KEEP** (foundational role data)

#### **2. `pricing_*` - Pricing/Subscription Tables (5 tables):**
- ✅ `pricing_tiers` - **KEEP** (pricing tiers/plans)
- ✅ `pricing_subscriptions` - **KEEP** (active subscriptions)
- ✅ `pricing_discount_codes` - **KEEP** (discount codes)
- ✅ `pricing_waitlist` - **KEEP** (waitlist management)
- ✅ `pricing_county_capacity` - **KEEP** (county capacity limits)

#### **3. `billing_*` - Billing Tables (5 tables):**
- ✅ `billing_invoices` - **KEEP** (invoices)
- ✅ `billing_transactions` - **KEEP** (payment transactions)
- ✅ `billing_adjustments` - **KEEP** (billing adjustments)
- ✅ `billing_payment_methods` - **KEEP** (payment methods)
- ✅ `billing_usage_events` - **KEEP** (usage-based billing events)

#### **4. `config_*` - Configuration Tables (7 tables):**
- ✅ `config_feature_flags` - **KEEP** (feature flags)
- ✅ `config_tenant_settings` - **KEEP** (tenant settings)
- ✅ `config_onboarding_progress` - **KEEP** (onboarding tracking)
- ✅ `config_provisioning_logs` - **KEEP** (provisioning logs)
- ✅ `config_system_tags` - **KEEP** (system tags)
- ✅ `config_tenant_tags` - **KEEP** (tenant tags)
- ✅ `config_audit_log` - **KEEP** (audit logging)

#### **5. `integration_*` - Integration Tables (7 tables):**
- ✅ `integration_api_keys` - **KEEP**
- ✅ `integration_catalog` - **KEEP**
- ✅ `integration_credentials` - **KEEP**
- ✅ `integration_email_providers` - **KEEP**
- ✅ `integration_tenant_connections` - **KEEP**
- ✅ `integration_webhook_logs` - **KEEP**
- ✅ `integration_webhooks` - **KEEP**

#### **6. `support_*` - Support Tables (7 tables):**
- ✅ `support_announcements` - **KEEP**
- ✅ `support_email_logs` - **KEEP**
- ✅ `support_email_templates` - **KEEP**
- ✅ `support_messages` - **KEEP**
- ✅ `support_notifications` - **KEEP**
- ✅ `support_sms_templates` - **KEEP**
- ✅ `support_tickets` - **KEEP**

#### **7. `referral_*` - Referral Tables (4 tables):**
- ✅ `referral_affiliates` - **KEEP**
- ✅ `referral_regional_teams` - **KEEP**
- ✅ `referral_team_members` - **KEEP**
- ✅ `referral_tracking` - **KEEP**

#### **8. `analytics_*` - Analytics Tables (2 tables):**
- ✅ `analytics_channel_usage` - **KEEP**
- ✅ `analytics_platform` - **KEEP**

#### **9. `channel_*` - Channel Tables (3 tables):**
- ✅ `channel_catalog` - **KEEP**
- ✅ `channel_lead_attribution` - **KEEP**
- ✅ `channel_tenant_connections` - **KEEP**

#### **10. Tables WITHOUT Prefix (Need Review):**
- ⚠️ `audit_log` - Should be `config_audit_log` or `system_audit_log`?
- ⚠️ `notifications` - Should be `system_notifications` or `support_notifications`?
- ⚠️ `usage_events` - Should be `usage_metrics` or `billing_usage_events`?
- ⚠️ `invoices` - Duplicate of `billing_invoices`?
- ⚠️ `subscriptions` - Duplicate of `pricing_subscriptions`?
- ⚠️ `payment_methods` - Duplicate of `billing_payment_methods`?
- ⚠️ `tenants` - Duplicate of `core_tenants`?
- ⚠️ `users` - Duplicate of `core_users`?
- ⚠️ `onboarding_progress` - Duplicate of `config_onboarding_progress`?
- ⚠️ `platform_analytics` - Duplicate of `analytics_platform`?

---

## 🎯 Revised Renaming Strategy

### **NO RENAMING NEEDED** - Keep existing prefixes:
- ✅ All `core_*` tables stay as `core_*`
- ✅ All `pricing_*` tables stay as `pricing_*`
- ✅ All `billing_*` tables stay as `billing_*`
- ✅ All `config_*` tables stay as `config_*`
- ✅ All `integration_*` tables stay as `integration_*`
- ✅ All `support_*` tables stay as `support_*`
- ✅ All `referral_*` tables stay as `referral_*`
- ✅ All `analytics_*` tables stay as `analytics_*`
- ✅ All `channel_*` tables stay as `channel_*`

### **MINOR RENAMING** - Add prefixes to tables without them:
- `audit_log` → `config_audit_log` (already exists, so maybe keep both or consolidate)
- `notifications` → `system_notifications` (if system-level) OR `support_notifications` (if support-related)
- `usage_events` → `usage_metrics` (if different from `billing_usage_events`)

### **NEW TABLES TO CREATE** - Use appropriate prefixes:

#### **Core Tables (use `core_*` prefix):**
- `core_addresses` - Normalized addresses (not `tenant_addresses`)
- `core_bar_associations` - Bar associations (not `tenant_bar_associations`)

#### **Pricing Tables (use `pricing_*` prefix):**
- `pricing_plan_features` - Plan features junction (not `subscription_plan_features`)
- `pricing_subscription_history` - Subscription audit trail (not `subscription_history`)

#### **Billing Tables (use `billing_*` prefix):**
- `billing_invoice_line_items` - Invoice line items (already correct)

#### **System Tables (use `system_*` prefix):**
- `system_admin_users` - Admin user management
- `system_health_checks` - System monitoring

#### **Integration Tables (use `integration_*` prefix):**
- `integration_tenant_integrations` - Third-party integrations (or just add to existing `integration_tenant_connections`)

---

## 📊 Summary

### **Total Tables: 54**

**By Category:**
- `core_*`: 4 tables
- `pricing_*`: 5 tables
- `billing_*`: 5 tables
- `config_*`: 7 tables
- `integration_*`: 7 tables
- `support_*`: 7 tables
- `referral_*`: 4 tables
- `analytics_*`: 2 tables
- `channel_*`: 3 tables
- **No prefix**: 10 tables (need review/consolidation)

**Tables to Create (with proper prefixes):**
1. `core_addresses`
2. `core_bar_associations`
3. `pricing_plan_features`
4. `pricing_subscription_history`
5. `billing_invoice_line_items`
6. `system_admin_users`
7. `system_health_checks`

**Total after migration: 54 + 7 = 61 tables**

---

## ✅ Action Plan

1. **Keep all existing prefixes** - No renaming of prefixed tables
2. **Review tables without prefixes** - Determine if duplicates or need prefixes
3. **Create new tables with appropriate prefixes** - Match existing category patterns
4. **Add missing columns** - Enhance existing tables as needed
5. **Standardize field names** - Within existing table structure

