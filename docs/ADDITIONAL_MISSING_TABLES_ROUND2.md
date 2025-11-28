# 📋 Additional Missing Tables - Round 2 (From Older Documentation)

**Date:** 2025-01-19  
**Status:** Ready to Create Migrations  
**Source:** Review of older documentation files (21+ additional files)

---

## 📊 Summary

**Total Missing Tables Found:** 21  
**Existing Tables:** 1 (`team_members` already exists)

---

## 🎯 Missing Tables by Category

### **1. Tenant Management Tables (3 tables)**

1. **`tenant_addresses`**
   - **Purpose:** Normalized addresses for tenants
   - **Source:** `SCHEMA_COMPARISON_ANALYSIS.md` Section 2
   - **Status:** ❌ Missing
   - **Note:** `core_addresses` exists, but `tenant_addresses` may be needed for tenant-specific addresses

2. **`tenant_bar_associations`**
   - **Purpose:** Bar association memberships for tenants
   - **Source:** `SCHEMA_COMPARISON_ANALYSIS.md` Section 2
   - **Status:** ❌ Missing
   - **Note:** `core_bar_associations` exists, but `tenant_bar_associations` may be needed for tenant-specific associations

3. **`tenant_user_roles`**
   - **Purpose:** Role definitions for tenant users
   - **Source:** `TrueVow-Complete-System-Documentation-Phase2.md` Section 11.4.e
   - **Status:** ❌ Missing

4. **`tenant_user_permissions`**
   - **Purpose:** RBAC permissions per role for tenant users
   - **Source:** `TrueVow-Complete-System-Documentation-Phase2.md` Section 11.4.f
   - **Status:** ❌ Missing

---

### **2. Subscription Tables (2 tables)**

5. **`subscription_plan_features`**
   - **Purpose:** Plan features junction table
   - **Source:** `SCHEMA_COMPARISON_ANALYSIS.md` Section 2, `NEXT_STEPS_AFTER_MIGRATION.md`
   - **Status:** ❌ Missing
   - **Note:** May be `pricing_plan_features` instead

6. **`subscription_history`**
   - **Purpose:** Subscription audit trail
   - **Source:** `SCHEMA_COMPARISON_ANALYSIS.md` Section 2
   - **Status:** ❌ Missing
   - **Note:** May be `pricing_subscription_history` instead

---

### **3. Usage/Analytics Tables (2 tables)**

7. **`usage_metrics`**
   - **Purpose:** Usage metrics tracking
   - **Source:** `SCHEMA_COMPARISON_ANALYSIS.md` Section 2
   - **Status:** ❌ Missing
   - **Note:** `usage_events` exists, but `usage_metrics` may be aggregated metrics

8. **`system_notifications`**
   - **Purpose:** System-wide notifications
   - **Source:** `SCHEMA_COMPARISON_ANALYSIS.md` Section 2
   - **Status:** ❌ Missing
   - **Note:** `notifications` and `support_notifications` exist, but `system_notifications` may be for system-wide alerts

---

### **4. Reporting Tables (2 tables)**

9. **`report_templates`**
   - **Purpose:** Custom report templates
   - **Source:** `TrueVow-Complete-System-Documentation-Phase2.md` Section 11.11.g
   - **Status:** ❌ Missing

10. **`report_runs`**
    - **Purpose:** Report execution history
    - **Source:** `TrueVow-Complete-System-Documentation-Phase2.md` Section 11.11.g
    - **Status:** ❌ Missing

---

### **5. Tenant Configuration Tables (2 tables)**

11. **`tenant_fsm_config`**
    - **Purpose:** FSM script configuration (deterministic, no LLM)
    - **Source:** `TrueVow-Complete-System-Documentation-Phase2.md` Section 11.13.b.i
    - **Status:** ❌ Missing

12. **`tenant_api_keys`**
    - **Purpose:** API key management for tenants
    - **Source:** `TrueVow-Complete-System-Documentation-Phase2.md` Section 11.8.b
    - **Status:** ❌ Missing

---

### **6. Junction/Relationship Tables (4 tables)**

13. **`contact_tags`**
    - **Purpose:** Junction table for contacts and tags
    - **Source:** `TrueVow-Complete-System-Documentation-Phase2.md` Section 11.10.c
    - **Status:** ❌ Missing
    - **Note:** May use JSONB array in contacts instead

14. **`custom_field_values`**
    - **Purpose:** Custom field values for entities
    - **Source:** `TrueVow-Complete-System-Documentation-Phase2.md` Section 11.10.d
    - **Status:** ❌ Missing

15. **`role_permissions`**
    - **Purpose:** Junction table for roles and permissions
    - **Source:** Implied from RBAC structure
    - **Status:** ❌ Missing

16. **`support_team_members`**
    - **Purpose:** Junction table for support teams and members
    - **Source:** Implied from support_teams structure
    - **Status:** ❌ Missing

---

### **7. Analytics/Reporting Tables (2 tables)**

17. **`analytics_reports`**
    - **Purpose:** Analytics report definitions
    - **Source:** Implied from reporting functionality
    - **Status:** ❌ Missing

18. **`analytics_report_schedules`**
    - **Purpose:** Scheduled report execution
    - **Source:** Implied from reporting functionality
    - **Status:** ❌ Missing

---

### **8. Integration Tracking Tables (2 tables)**

19. **`integration_sync_logs`**
    - **Purpose:** Integration sync operation logs
    - **Source:** Implied from integration functionality
    - **Status:** ❌ Missing
    - **Note:** `integration_crm_sync_logs` exists, but general sync logs may be needed

20. **`integration_webhook_events`**
    - **Purpose:** Webhook event tracking
    - **Source:** Implied from webhook functionality
    - **Status:** ❌ Missing
    - **Note:** `integration_webhook_logs` exists, but events may be different

---

## 📝 Notes

- Some tables may have been created with different names (e.g., `pricing_plan_features` vs `subscription_plan_features`)
- Some tables may use JSONB arrays instead of junction tables (e.g., `contact_tags`)
- Some tables may be covered by existing tables (e.g., `usage_events` vs `usage_metrics`)

---

## ✅ Next Steps

1. **Verify naming:** Check if tables exist with different names
2. **Create Migration File:** `019_additional_missing_tables_round2.sql`
3. **Follow Naming Conventions:** Use proper prefixes and `snake_case`
4. **Include Standard Fields:** `created_at`, `updated_at`, `deleted_at`, `created_by`, `updated_by`

---

**Last Updated:** 2025-01-19

