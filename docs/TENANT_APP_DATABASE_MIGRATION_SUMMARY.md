# Tenant App Database Schema Standardization - Migration Summary

**Date:** January 2025  
**Migration File:** `010_tenant_app_schema_standardized.sql`  
**Purpose:** Standardize field naming conventions, add missing audit columns, and ensure consistency across the Tenant Application database schema.

---

## Overview

This migration standardizes the Tenant App database schema to align with best practices and ensure consistency with the SaaS Admin database. The migration is **idempotent** and can be safely run multiple times.

---

## Key Changes

### 1. Soft Delete Standardization

**Before:**
- Tables used `is_deleted BOOLEAN` for soft deletes

**After:**
- All tables now use `deleted_at TIMESTAMPTZ` for soft deletes
- `is_deleted` columns are migrated to `deleted_at` (TRUE → current timestamp, FALSE → NULL)
- Old `is_deleted` columns are removed after migration

**Affected Tables:** All tables in the database

**Application Code Impact:**
- Change all queries from `WHERE is_deleted = false` to `WHERE deleted_at IS NULL`
- Change all queries from `WHERE is_deleted = true` to `WHERE deleted_at IS NOT NULL`
- Update soft delete operations to set `deleted_at = NOW()` instead of `is_deleted = true`

---

### 2. Audit Field Standardization

**Before:**
- Some tables used `modified_by` for tracking who last updated a record

**After:**
- All tables now use `updated_by` (consistent with SaaS Admin)
- `modified_by` columns are renamed to `updated_by`
- All tables now have standard audit columns:
  - `created_at TIMESTAMPTZ DEFAULT NOW()`
  - `updated_at TIMESTAMPTZ DEFAULT NOW()`
  - `created_by UUID`
  - `updated_by UUID`
  - `deleted_at TIMESTAMPTZ`

**Affected Tables:** All tables

**Application Code Impact:**
- Update all references from `modified_by` to `updated_by`
- Ensure application code sets `updated_by` when updating records
- Ensure application code sets `created_by` when creating records

---

### 3. Helper Functions Created

The migration includes several PL/pgSQL helper functions for idempotent operations:

#### `update_updated_at_column()`
- Trigger function that automatically updates `updated_at` timestamp on row updates
- Applied to all tables via triggers

#### `ensure_column_exists(table_name, column_name, column_type, default_value)`
- Safely adds columns to existing tables if they don't exist
- Handles default values correctly
- Used throughout migration for idempotency

#### `column_exists(table_name, column_name)`
- Checks if a column exists in a table
- Returns boolean
- Used for conditional operations

#### `get_primary_key_column(table_name)`
- Dynamically detects the primary key column name for a table
- Handles both `id` and `table_id` naming patterns
- Used for dynamic foreign key creation

---

### 4. Foreign Key Standardization

**Changes:**
- All foreign key constraints are now created dynamically
- Foreign keys check for column existence before creation
- Uses actual primary key column names (handles both `id` and `table_id` patterns)
- Wrapped in exception handlers for robustness

**Key Foreign Key Fixes:**
- `leads` table: Dynamic detection of primary key (`lead_id` vs `id`)
- `intake_sessions` table: Ensures PRIMARY KEY exists before foreign keys reference it
- `user_roles` table: Dynamic role_id foreign keys
- All foreign keys now use `get_primary_key_column()` for dynamic PK detection

---

### 5. Index Creation

**Changes:**
- All indexes now use `IF NOT EXISTS` for idempotency
- Indexes on `deleted_at` use `WHERE deleted_at IS NULL` for partial indexes
- Index creation checks for column existence before creating indexes

**Example:**
```sql
CREATE INDEX IF NOT EXISTS idx_table_name_column 
ON table_name(column_name) 
WHERE deleted_at IS NULL;
```

---

### 6. Trigger Standardization

**Changes:**
- All `updated_at` triggers now use `DROP TRIGGER IF EXISTS` before creation
- Consistent trigger naming: `update_<table_name>_updated_at`
- All triggers use the `update_updated_at_column()` function

---

## Migration Execution

### Prerequisites

1. PostgreSQL extensions required:
   - `uuid-ossp` (for UUID generation)
   - `pgcrypto` (for encryption functions, if used)

2. The migration will automatically:
   - Create extensions if they don't exist
   - Create helper functions if they don't exist
   - Handle existing tables gracefully

### Running the Migration

```sql
-- Execute the migration file
\i supabase/migrations/010_tenant_app_schema_standardized.sql
```

Or via Supabase Dashboard:
1. Navigate to SQL Editor
2. Open the migration file
3. Execute the script

### Expected Output

- The migration will show boolean values in the results panel from `SELECT ensure_column_exists(...)` calls
- This is **expected behavior** and indicates the function executed
- The migration is idempotent - safe to run multiple times

### Verification

After migration, verify:
1. All tables have `deleted_at`, `updated_at`, `created_by`, `updated_by` columns
2. No `is_deleted` or `modified_by` columns remain
3. All foreign keys are properly created
4. All triggers are active

---

## Application Code Updates Required

### 1. Query Updates

**Soft Delete Queries:**
```typescript
// OLD
WHERE is_deleted = false
WHERE is_deleted = true

// NEW
WHERE deleted_at IS NULL
WHERE deleted_at IS NOT NULL
```

**Update Operations:**
```typescript
// OLD
UPDATE table SET modified_by = user_id WHERE id = ...

// NEW
UPDATE table SET updated_by = user_id WHERE id = ...
```

### 2. TypeScript/Interface Updates

Update all TypeScript interfaces to reflect new field names:

```typescript
// OLD
interface Table {
  id: string;
  is_deleted: boolean;
  modified_by?: string;
}

// NEW
interface Table {
  id: string;
  deleted_at?: string | null;
  updated_by?: string;
  created_by?: string;
  created_at: string;
  updated_at: string;
}
```

### 3. API Route Updates

Update all API routes that:
- Filter by `is_deleted` → use `deleted_at IS NULL`
- Set `modified_by` → set `updated_by`
- Check soft delete status → check `deleted_at IS NOT NULL`

### 4. React Component Updates

Update all components that:
- Display soft delete status
- Show "modified by" information
- Filter deleted records

---

## Tables Affected

All tables in the Tenant App database are affected. Key tables include:

1. **Core Tables:**
   - `tenants`
   - `contacts`
   - `user_roles`
   - `addresses`
   - `role_change_logs`

2. **Intake Tables:**
   - `practice_areas`
   - `lead_sources`
   - `leads`
   - `intake_sessions`
   - `intake_questions`
   - `intake_responses`

3. **Appointment Tables:**
   - `appointments`
   - `attorney_calendar_configs`

4. **Configuration Tables:**
   - `firm_staff`
   - `tenant_configuration`
   - `tenant_message_templates`
   - `tenant_custom_blocklist`

5. **Billing Tables:**
   - `usage_events`
   - `billing_plans`
   - `tenant_subscriptions`
   - `invoices`
   - `invoice_line_items`

6. **Communication Tables:**
   - `notifications`
   - `sms_consent`

7. **Audit Tables:**
   - `audit_logs`
   - `compliance_checks`

---

## Rollback Considerations

**Note:** This migration modifies existing data and schema structure. Rollback would require:

1. Reverting `deleted_at` back to `is_deleted` (converting timestamps to booleans)
2. Renaming `updated_by` back to `modified_by`
3. Removing added audit columns (if they didn't exist before)
4. Recreating old foreign key constraints

**Recommendation:** Test the migration in a development/staging environment first.

---

## Testing Checklist

After migration, test:

- [ ] All queries that filter by soft delete status
- [ ] All update operations that set `updated_by`
- [ ] All create operations that set `created_by`
- [ ] All foreign key relationships
- [ ] All triggers (verify `updated_at` updates automatically)
- [ ] All indexes (verify query performance)
- [ ] Application functionality that depends on soft delete logic

---

## Support

For questions or issues related to this migration:
1. Check the migration file comments for detailed explanations
2. Review the helper functions for understanding idempotent operations
3. Verify column existence before reporting issues

---

## Related Documentation

- SaaS Admin Database Schema: `operations/database/saas_admin_schema_FINAL.sql`
- Migration Execution Guide: See migration file header comments
- Code Update Guide: See `docs/APPLICATION_CODE_UPDATE_GUIDE.md`

---

**Migration Status:** ✅ Complete  
**Last Updated:** January 2025

