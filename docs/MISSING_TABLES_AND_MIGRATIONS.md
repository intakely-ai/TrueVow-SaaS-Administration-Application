# 📋 Missing Tables and Migrations - Complete List

**Date:** 2025-01-19  
**Status:** Ready to Create Migrations  
**Source:** Review of 21+ documentation files

---

## 📊 Summary

**Total Missing Tables:** 23  
**Existing Tables:** 1 (`affiliates` already exists)

---

## 🎯 Missing Tables by Category

### **1. Marketing Tables (7 tables)**

1. **`marketing_campaigns`**
   - **Purpose:** General marketing campaigns (LinkedIn, Facebook, Google, Instagram)
   - **Source:** `TrueVow-Complete-System-Documentation-Phase2.md` Section 11.2
   - **Status:** ❌ Missing

2. **`marketing_email_campaigns`**
   - **Purpose:** Email campaigns, newsletters, drip sequences
   - **Source:** `TrueVow-Complete-System-Documentation-Phase2.md` Section 11.2.b
   - **Status:** ❌ Missing

3. **`marketing_sms_campaigns`**
   - **Purpose:** SMS marketing campaigns (TCPA-compliant)
   - **Source:** `TrueVow-Complete-System-Documentation-Phase2.md` Section 11.2.c
   - **Status:** ❌ Missing

4. **`marketing_whatsapp_campaigns`**
   - **Purpose:** WhatsApp marketing campaigns
   - **Source:** `TrueVow-Complete-System-Documentation-Phase2.md` Section 11.2.d
   - **Status:** ❌ Missing

5. **`marketing_blog_posts`**
   - **Purpose:** Blog post management, SEO tracking
   - **Source:** `TrueVow-Complete-System-Documentation-Phase2.md` Section 11.2.e
   - **Status:** ❌ Missing

6. **`marketing_videos`**
   - **Purpose:** Video content library, YouTube/Vimeo integration
   - **Source:** `TrueVow-Complete-System-Documentation-Phase2.md` Section 11.2.f
   - **Status:** ❌ Missing

7. **`system_marketing_integrations`**
   - **Purpose:** Track Marketing → SaaS Admin integrations
   - **Source:** `MARKETING_DATABASE_INTEGRATION_PLAN.md`
   - **Status:** ❌ Missing

---

### **2. Sales/Leads Tables (2 tables)**

8. **`partners`**
   - **Purpose:** Partner law firms, referral networks
   - **Source:** `TrueVow-Complete-System-Documentation-Phase2.md` Section 11.3.d
   - **Status:** ❌ Missing

9. **`territories`**
   - **Purpose:** Territory-based lead/sales team distribution
   - **Source:** `TrueVow-Complete-System-Documentation-Phase2.md` Section 11.3.g
   - **Status:** ❌ Missing

**Note:** `affiliates` table already exists ✅

---

### **3. Customer Success Tables (1 table)**

10. **`customer_success_metrics`**
    - **Purpose:** Health scores, onboarding progress, adoption metrics, churn risk
    - **Source:** `TrueVow-Complete-System-Documentation-Phase2.md` Section 11.5.a
    - **Status:** ❌ Missing

---

### **4. Billing Tables (2 tables)**

11. **`billing_discounts`**
    - **Purpose:** Promotional discounts, coupon codes, founder pricing
    - **Source:** `TrueVow-Complete-System-Documentation-Phase2.md` Section 11.7.b
    - **Status:** ❌ Missing

12. **`billing_disputes`**
    - **Purpose:** Billing disputes, manual credits, adjustments
    - **Source:** `TrueVow-Complete-System-Documentation-Phase2.md` Section 11.7.f
    - **Status:** ❌ Missing

---

### **5. Calendar Tables (1 table)**

13. **`tenant_calendar_sync_settings`**
    - **Purpose:** Global sync settings per tenant (frequency, conflict resolution, etc.)
    - **Source:** `TrueVow-Complete-System-Documentation-Phase2.md` Section 11.6
    - **Status:** ❌ Missing

---

### **6. Support/Workflow Tables (4 tables)**

14. **`support_teams`**
    - **Purpose:** Support team management (referenced in escalation rules)
    - **Source:** `ALL_11_MIGRATIONS_READY_TO_RUN.md` (escalation rules reference)
    - **Status:** ❌ Missing

15. **`support_auto_assignment_rules`**
    - **Purpose:** Auto-assignment rules for support tickets
    - **Source:** Multiple docs mentioning auto-assignment
    - **Status:** ❌ Missing

16. **`support_sla_tracking`**
    - **Purpose:** SLA tracking and monitoring
    - **Source:** Multiple docs mentioning SLA tracking
    - **Status:** ❌ Missing

17. **`support_workflow_rules`**
    - **Purpose:** Workflow automation rules
    - **Source:** Multiple docs mentioning workflows
    - **Status:** ❌ Missing

---

### **7. System/Admin Tables (3 tables)**

18. **`organization_teams`**
    - **Purpose:** Internal TrueVow teams (Sales, Support, Engineering, etc.)
    - **Source:** `TrueVow-Complete-System-Documentation-Phase2.md` Section 11.14.a
    - **Status:** ❌ Missing

19. **`system_admin_roles`**
    - **Purpose:** Role definitions for system admin users
    - **Source:** `TrueVow-Complete-System-Documentation-Phase2.md` Section 11.14.c
    - **Status:** ❌ Missing

20. **`system_admin_permissions`**
    - **Purpose:** RBAC permissions for system admin roles
    - **Source:** `TrueVow-Complete-System-Documentation-Phase2.md` Section 11.14.d
    - **Status:** ❌ Missing

---

### **8. Other Tables (3 tables)**

21. **`communications_log`**
    - **Purpose:** Customer-facing communications (emails, SMS, in-app messages)
    - **Source:** `TrueVow-Complete-System-Documentation-Phase2.md` Section 11.9.a
    - **Status:** ❌ Missing

22. **`tasks`**
    - **Purpose:** Internal tasks, follow-ups, reminders
    - **Source:** `TrueVow-Complete-System-Documentation-Phase2.md` Section 11.10.a
    - **Status:** ❌ Missing

23. **`custom_fields`**
    - **Purpose:** Custom field definitions and values
    - **Source:** `TrueVow-Complete-System-Documentation-Phase2.md` Section 11.10.d
    - **Status:** ❌ Missing

---

## 📝 Next Steps

1. **Create Migration File:** `018_missing_tables_from_docs.sql`
2. **Group by Priority:**
   - **High Priority:** Support/Workflow tables, Billing tables, Calendar sync settings
   - **Medium Priority:** Marketing tables, Sales/Leads tables, Customer Success
   - **Low Priority:** System/Admin tables, Other tables

3. **Follow Naming Conventions:**
   - Use proper prefixes: `support_*`, `marketing_*`, `billing_*`, `system_*`, `tenant_*`
   - Use `snake_case` for all fields
   - Include standard fields: `created_at`, `updated_at`, `deleted_at`, `created_by`, `updated_by`

---

## ✅ Verification

Run: `node scripts/check-missing-tables.js` to verify which tables exist.

---

**Last Updated:** 2025-01-19

