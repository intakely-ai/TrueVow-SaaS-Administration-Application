# 📊 Final Table Count and Categories

**Total Tables in Database: 54**

---

## 📋 Complete Table List by Category

### **1. Core Tables (`core_*`) - 4 tables:**
1. `core_tenants`
2. `core_users`
3. `core_contacts`
4. `core_user_roles`

### **2. Pricing Tables (`pricing_*`) - 5 tables:**
5. `pricing_tiers`
6. `pricing_subscriptions`
7. `pricing_discount_codes`
8. `pricing_waitlist`
9. `pricing_county_capacity`

### **3. Billing Tables (`billing_*`) - 5 tables:**
10. `billing_invoices`
11. `billing_transactions`
12. `billing_adjustments`
13. `billing_payment_methods`
14. `billing_usage_events`

### **4. Configuration Tables (`config_*`) - 7 tables:**
15. `config_feature_flags`
16. `config_tenant_settings`
17. `config_onboarding_progress`
18. `config_provisioning_logs`
19. `config_system_tags`
20. `config_tenant_tags`
21. `config_audit_log`

### **5. Integration Tables (`integration_*`) - 7 tables:**
22. `integration_api_keys`
23. `integration_catalog`
24. `integration_credentials`
25. `integration_email_providers`
26. `integration_tenant_connections`
27. `integration_webhook_logs`
28. `integration_webhooks`

### **6. Support Tables (`support_*`) - 7 tables:**
29. `support_announcements`
30. `support_email_logs`
31. `support_email_templates`
32. `support_messages`
33. `support_notifications`
34. `support_sms_templates`
35. `support_tickets`

### **7. Referral Tables (`referral_*`) - 4 tables:**
36. `referral_affiliates`
37. `referral_regional_teams`
38. `referral_team_members`
39. `referral_tracking`

### **8. Analytics Tables (`analytics_*`) - 2 tables:**
40. `analytics_channel_usage`
41. `analytics_platform`

### **9. Channel Tables (`channel_*`) - 3 tables:**
42. `channel_catalog`
43. `channel_lead_attribution`
44. `channel_tenant_connections`

### **10. Tables Without Prefix - 10 tables (Need Review):**
45. `audit_log` - May be duplicate of `config_audit_log`
46. `notifications` - May be duplicate of `support_notifications`
47. `usage_events` - May be different from `billing_usage_events`
48. `invoices` - May be duplicate of `billing_invoices`
49. `subscriptions` - May be duplicate of `pricing_subscriptions`
50. `payment_methods` - May be duplicate of `billing_payment_methods`
51. `tenants` - May be duplicate of `core_tenants`
52. `users` - May be duplicate of `core_users`
53. `onboarding_progress` - May be duplicate of `config_onboarding_progress`
54. `platform_analytics` - May be duplicate of `analytics_platform`

---

## 🎯 Revised Strategy: Preserve Prefixes

**Key Principle:** Keep similar prefixes for tables in the same category for developer ease.

### **What We'll Do:**
1. ✅ **KEEP** all existing prefixed tables as-is
2. ✅ **CREATE** new tables with appropriate prefixes matching existing patterns
3. ⚠️ **REVIEW** tables without prefixes to determine if duplicates or need prefixes
4. ✅ **ADD** missing columns to existing tables
5. ✅ **STANDARDIZE** field names within existing structure

### **New Tables to Create (with proper prefixes):**
1. `core_addresses` - Normalized addresses
2. `core_bar_associations` - Bar associations
3. `pricing_plan_features` - Plan features junction
4. `pricing_subscription_history` - Subscription audit trail
5. `billing_invoice_line_items` - Invoice line items
6. `system_admin_users` - Admin user management
7. `system_health_checks` - System monitoring

**Total after migration: 54 + 7 = 61 tables**

