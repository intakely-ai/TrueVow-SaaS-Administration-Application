# 🏷️ Table Prefix Taxonomy - Complete Reference

**Date:** 2025-01-19  
**Status:** ✅ **STANDARDIZED**

---

## 📋 **PREFIX CATEGORIES**

### **1. Core Tables (`core_*`)**
**Purpose:** Core foundational entities

**Examples:**
- `core_tenants` - Law firm accounts
- `core_users` - User accounts
- `core_contacts` - Contact information
- `core_addresses` - Address data
- `core_bar_associations` - Bar association records

**Rule:** Use for fundamental entities that are referenced by many other tables.

---

### **2. Support Tables (`support_*`)**
**Purpose:** Customer support, shared inbox, team collaboration

**Examples:**
- `support_tickets` - Support tickets
- `support_messages` - Ticket messages
- `support_teams` - Support teams
- `support_notifications` - Support notifications
- `support_team_channels` - Team chat channels
- `support_agent_performance_metrics` - Agent performance
- `support_team_activity_feed` - Activity feed
- `support_interaction_recordings` - Call/chat recordings (TrueVow ↔ Law Firm)

**Rule:** Use for all customer support, shared inbox, and team collaboration features.

---

### **3. Pricing Tables (`pricing_*`)**
**Purpose:** Pricing tiers, subscriptions, plans

**Examples:**
- `pricing_tiers` - Pricing tiers (Starter, Growth, etc.)
- `pricing_subscriptions` - Active subscriptions
- `pricing_plan_features` - Plan features
- `pricing_subscription_history` - Subscription history
- `pricing_discount_codes` - Discount codes

**Rule:** Use for all pricing and subscription-related tables.

---

### **4. Billing Tables (`billing_*`)**
**Purpose:** Invoices, payments, transactions

**Examples:**
- `billing_invoices` - Invoices
- `billing_transactions` - Payment transactions
- `billing_usage_events` - Usage events for billing
- `billing_invoice_line_items` - Invoice line items
- `billing_payment_methods` - Payment methods

**Rule:** Use for all billing and payment-related tables.

---

### **5. System Tables (`system_*`)**
**Purpose:** System-level configuration, audit logs, health checks

**Examples:**
- `system_notifications` - System-wide notifications
- `system_audit_log` - Audit logs
- `system_health_checks` - Health check records
- `system_admin_users` - Admin users
- `system_user_presence` - User presence status

**Rule:** Use for system-level tables that are not tenant-specific.

---

### **6. Integration Tables (`integration_*`)**
**Purpose:** Third-party integrations

**Examples:**
- `integration_catalog` - Available integrations
- `integration_tenant_connections` - Tenant integration connections
- `integration_credentials` - Integration credentials
- `integration_webhooks` - Webhook configurations
- `integration_webhook_logs` - Webhook logs

**Rule:** Use for all integration-related tables.

---

### **7. Analytics Tables (`analytics_*`)**
**Purpose:** Analytics and reporting

**Examples:**
- `analytics_platform` - Platform analytics
- `analytics_channel_usage` - Channel usage analytics
- `analytics_reports` - Analytics reports
- `system_analytics_events` - Custom analytics events

**Rule:** Use for analytics and reporting tables.

---

### **8. Tenant Tables (`tenant_*`)**
**Purpose:** Tenant-specific settings and configuration

**Examples:**
- `tenant_settings` - Tenant settings
- `tenant_notifications` - Tenant notifications
- `tenant_calendar_connections` - Calendar connections
- `tenant_recording_config` - Recording configuration
- `tenant_phone_numbers` - Phone number assignments

**Rule:** Use for tenant-specific configuration and settings.

---

### **9. Sales Tables (`sales_*`)**
**Purpose:** Sales and business development

**Examples:**
- `sales_lead_scores` - Lead scoring
- `sales_outreach_sequences` - Outreach sequences
- `sales_outreach_executions` - Outreach execution logs

**Rule:** Use for sales and business development tables.

---

### **10. Config Tables (`config_*`)**
**Purpose:** System configuration and feature flags

**Examples:**
- `config_feature_flags` - Feature flags
- `config_tenant_settings` - Tenant settings (alternative to tenant_*)
- `config_system_tags` - System tags

**Rule:** Use for system configuration (can overlap with `system_*` for config-specific tables).

---

## 📝 **NAMING RULES**

### **1. Prefix Format**
- Format: `{prefix}_{descriptive_name}`
- Use snake_case for all names
- Be descriptive but concise

### **2. Examples of Good Names:**
- ✅ `support_interaction_recordings` - Clear, descriptive
- ✅ `tenant_recording_config` - Clear, descriptive
- ✅ `billing_usage_events` - Clear, descriptive
- ❌ `recordings` - Missing prefix
- ❌ `truevow_interaction_recordings` - Wrong prefix (should be `support_*`)

### **3. Field Naming:**
- Use snake_case: `created_at`, `updated_at`, `deleted_at`
- Standard fields: `created_at`, `updated_at`, `deleted_at`, `created_by`, `updated_by`
- Be consistent across all tables

---

## 🔍 **HOW TO CHOOSE THE RIGHT PREFIX**

### **Ask Yourself:**
1. **Is it a core entity?** → `core_*`
2. **Is it support-related?** → `support_*`
3. **Is it tenant-specific settings?** → `tenant_*`
4. **Is it system-level?** → `system_*`
5. **Is it pricing/subscription?** → `pricing_*`
6. **Is it billing/payment?** → `billing_*`
7. **Is it an integration?** → `integration_*`
8. **Is it analytics?** → `analytics_*`
9. **Is it sales-related?** → `sales_*`
10. **Is it configuration?** → `config_*`

### **If Unsure:**
- Default to `system_*` for system-level tables
- Default to `tenant_*` for tenant-specific tables
- Default to `support_*` for customer-facing interactions

---

## ✅ **VERIFICATION CHECKLIST**

Before creating a new table:
- [ ] Does it have a prefix?
- [ ] Is the prefix correct for the category?
- [ ] Is the name descriptive and clear?
- [ ] Does it follow snake_case?
- [ ] Does it have standard fields (`created_at`, `updated_at`)?
- [ ] Are foreign keys referencing prefixed tables?

---

## 📊 **CURRENT TABLE COUNT BY PREFIX**

| Prefix | Count | Examples |
|--------|-------|----------|
| `core_*` | ~10 | `core_tenants`, `core_users` |
| `support_*` | ~20 | `support_tickets`, `support_messages` |
| `pricing_*` | ~5 | `pricing_tiers`, `pricing_subscriptions` |
| `billing_*` | ~5 | `billing_invoices`, `billing_transactions` |
| `system_*` | ~10 | `system_notifications`, `system_audit_log` |
| `integration_*` | ~7 | `integration_catalog`, `integration_tenant_connections` |
| `analytics_*` | ~3 | `analytics_platform`, `analytics_channel_usage` |
| `tenant_*` | ~10 | `tenant_settings`, `tenant_notifications` |
| `sales_*` | ~3 | `sales_lead_scores`, `sales_outreach_sequences` |
| `config_*` | ~5 | `config_feature_flags`, `config_tenant_settings` |

**Total:** ~78 tables (approximate)

---

**Last Updated:** 2025-01-19  
**Status:** ✅ **STANDARDIZED - ALL TABLES FOLLOW THIS CONVENTION**

