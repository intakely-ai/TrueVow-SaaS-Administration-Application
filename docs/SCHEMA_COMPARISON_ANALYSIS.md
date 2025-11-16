# 🔍 Schema Comparison Analysis

**Date:** January 2025  
**Status:** In Progress  
**Purpose:** Compare existing database (54 tables) with proposed schema (20 tables)

---

## 📊 Current Database State

### **Total Objects:**
- **Tables:** 54
- **Views:** 4

### **Table Categories Found:**

#### **Core Tables (4):**
- `core_tenants` (50 columns)
- `core_users` (42 columns)
- `core_user_roles` (14 columns)
- `core_contacts` (18 columns)

#### **Billing Tables (5):**
- `billing_invoices` (30 columns)
- `billing_transactions` (22 columns)
- `billing_payment_methods` (21 columns)
- `billing_adjustments` (20 columns)
- `billing_usage_events` (26 columns)

#### **Pricing/Subscription Tables (5):**
- `pricing_subscriptions` (26 columns)
- `pricing_tiers` (33 columns)
- `pricing_discount_codes` (22 columns)
- `pricing_waitlist` (25 columns)
- `pricing_county_capacity` (20 columns)

#### **Configuration Tables (6):**
- `config_tenant_settings` (15 columns)
- `config_feature_flags` (18 columns)
- `config_onboarding_progress` (26 columns)
- `config_provisioning_logs` (18 columns)
- `config_system_tags` (13 columns)
- `config_tenant_tags` (11 columns)
- `config_audit_log` (18 columns)

#### **Integration Tables (7):**
- `integration_catalog` (23 columns)
- `integration_tenant_connections` (21 columns)
- `integration_credentials` (16 columns)
- `integration_api_keys` (20 columns)
- `integration_webhooks` (23 columns)
- `integration_webhook_logs` (18 columns)
- `integration_email_providers` (21 columns)

#### **Analytics Tables (2):**
- `analytics_platform` (36 columns)
- `analytics_channel_usage` (33 columns)

#### **Channel Tables (3):**
- `channel_catalog` (25 columns)
- `channel_tenant_connections` (24 columns)
- `channel_lead_attribution` (39 columns)

#### **Support Tables (7):**
- `support_tickets` (27 columns)
- `support_messages` (12 columns)
- `support_notifications` (23 columns)
- `support_email_templates` (17 columns)
- `support_sms_templates` (14 columns)
- `support_email_logs` (16 columns)
- `support_announcements` (20 columns)

#### **Referral Tables (4):**
- `referral_affiliates` (27 columns)
- `referral_tracking` (24 columns)
- `referral_regional_teams` (16 columns)
- `referral_team_members` (13 columns)

#### **Other Tables (11):**
- `tenants` (25 columns)
- `users` (19 columns)
- `subscriptions` (23 columns)
- `invoices` (23 columns)
- `payment_methods` (13 columns)
- `notifications` (17 columns)
- `onboarding_progress` (21 columns)
- `usage_events` (17 columns)
- `platform_analytics` (18 columns)
- `audit_log` (17 columns)

---

## 🔄 Comparison: Existing vs Proposed Schema

### **Naming Convention Differences:**

#### **Existing Uses:**
- `core_*` prefix (core_tenants, core_users, core_contacts)
- `config_*` prefix (config_tenant_settings, config_feature_flags)
- `pricing_*` prefix (pricing_subscriptions, pricing_tiers)
- `billing_*` prefix (billing_invoices, billing_transactions)
- No prefix for some (tenants, users, subscriptions)

#### **Proposed Uses:**
- `tenant_*` prefix (tenant_accounts, tenant_users, tenant_contacts)
- `subscription_*` prefix (subscription_plans, subscription_tenants)
- `billing_*` prefix (billing_invoices, billing_payments)
- `system_*` prefix (system_admin_users, system_feature_flags)

---

## ⚠️ Key Findings

### **1. Table Name Mismatches:**

| Existing Table | Proposed Table | Status |
|----------------|----------------|--------|
| `core_tenants` | `tenant_accounts` | ❌ Different name |
| `core_users` | `tenant_users` | ❌ Different name |
| `core_contacts` | `tenant_contacts` | ❌ Different name |
| `pricing_subscriptions` | `subscription_tenants` | ❌ Different name |
| `pricing_tiers` | `subscription_plans` | ❌ Different name |
| `billing_invoices` | `billing_invoices` | ✅ Same name |
| `billing_transactions` | `billing_payments` | ❌ Different name |
| `config_feature_flags` | `system_feature_flags` | ❌ Different name |
| `audit_log` | `system_audit_log` | ❌ Different name |

### **2. Missing Tables in Existing Schema:**

From proposed schema, these don't exist:
- `tenant_addresses` - ❌ Missing
- `tenant_bar_associations` - ❌ Missing
- `tenant_settings` - ❌ Missing (but `config_tenant_settings` exists)
- `tenant_integrations` - ❌ Missing (but integration tables exist)
- `subscription_plan_features` - ❌ Missing
- `subscription_history` - ❌ Missing
- `billing_invoice_line_items` - ❌ Missing
- `usage_metrics` - ❌ Missing (but `usage_events` exists)
- `system_admin_users` - ❌ Missing
- `system_health_checks` - ❌ Missing
- `system_notifications` - ❌ Missing (but `notifications` exists)

### **3. Extra Tables in Existing Schema (Not in Proposed):**

These exist but aren't in proposed schema:
- Analytics tables (2)
- Channel tables (3)
- Referral tables (4)
- Support tables (7)
- Integration tables (7)
- Configuration tables (6)
- And many more...

---

## 🎯 Next Steps

1. **Map existing tables to proposed schema**
2. **Identify field name differences**
3. **Create migration that:**
   - Renames tables to match proposed naming
   - Adds missing tables
   - Adds missing columns
   - Standardizes field names
   - Does NOT drop existing data

---

**Status:** Analysis in progress...

