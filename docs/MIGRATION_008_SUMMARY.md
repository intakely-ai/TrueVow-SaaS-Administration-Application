# ✅ Migration 008: Standardize Tenant App Fields

**Date:** January 2025  
**Status:** ✅ Ready to Execute  
**Database:** TrueVow-Tenant-App-{firm-slug}

---

## 📋 Purpose

Standardize field names in the Tenant App database to match SaaS Admin conventions:
- Remove `is_deleted` column (use only `deleted_at`)
- Rename `modified_by` → `updated_by`
- Ensure `deleted_at` exists on all tables

---

## 🔧 What This Migration Does

### **1. Removes `is_deleted` Column**

**For tables with BOTH `is_deleted` and `deleted_at`:**
- Migrates data: Sets `deleted_at = NOW()` where `is_deleted = TRUE`
- Removes `is_deleted` column

**For tables with ONLY `is_deleted`:**
- Adds `deleted_at` column
- Migrates data: Sets `deleted_at = NOW()` where `is_deleted = TRUE`
- Removes `is_deleted` column

**Result:** All tables use only `deleted_at` for soft delete

### **2. Renames `modified_by` → `updated_by`**

**For tables with BOTH `modified_by` and `updated_by`:**
- Migrates data: Sets `updated_by = modified_by` where `updated_by IS NULL`
- Removes `modified_by` column

**For tables with ONLY `modified_by`:**
- Renames `modified_by` to `updated_by`

**Result:** All tables use `updated_by` consistently

### **3. Adds `deleted_at` to Missing Tables**

- Adds `deleted_at TIMESTAMPTZ` to any tables missing it
- Ensures consistent soft delete support across all tables

### **4. Creates Performance Indexes**

- Creates partial indexes on `deleted_at` for better query performance
- Index format: `idx_{table_name}_deleted_at ON {table}(deleted_at) WHERE deleted_at IS NOT NULL`

---

## 🚀 Execution

**File:** `supabase/migrations/008_standardize_tenant_fields.sql`

**Method:**
1. Connect to the Tenant App database (TrueVow-Tenant-App-{firm-slug})
2. Copy the entire contents of the migration file
3. Paste into Supabase SQL Editor
4. Execute the migration

**Safety:**
- Uses `IF EXISTS` / `IF NOT EXISTS` logic to prevent errors
- Idempotent (can be run multiple times safely)
- Includes data migration to preserve existing data

---

## ⚠️ Important: Application Code Updates Required

After running this migration, you **MUST** update application code:

### **1. Update Soft Delete Queries**

**Before:**
```sql
WHERE is_deleted = FALSE
WHERE is_deleted = TRUE
```

**After:**
```sql
WHERE deleted_at IS NULL
WHERE deleted_at IS NOT NULL
```

### **2. Update Modified By References**

**Before:**
```javascript
modified_by: userId
```

**After:**
```javascript
updated_by: userId
```

### **3. Update Column References**

**Before:**
```javascript
record.is_deleted
record.modified_by
```

**After:**
```javascript
record.deleted_at !== null
record.updated_by
```

---

## ✅ Expected Results

After execution:
- ✅ No tables have `is_deleted` column
- ✅ No tables have `modified_by` column
- ✅ All tables have `deleted_at` column
- ✅ All tables use `updated_by` (not `modified_by`)
- ✅ Performance indexes created on `deleted_at`

---

## 📊 Verification

The migration includes verification at the end that reports:
- Number of tables still with `is_deleted` (should be 0)
- Number of tables still with `modified_by` (should be 0)
- Number of tables missing `deleted_at` (should be 0)

---

## 🔄 Rollback Plan

If you need to rollback:

1. **Restore `is_deleted` column:**
   ```sql
   ALTER TABLE {table} ADD COLUMN is_deleted BOOLEAN DEFAULT FALSE;
   UPDATE {table} SET is_deleted = TRUE WHERE deleted_at IS NOT NULL;
   ```

2. **Restore `modified_by` column:**
   ```sql
   ALTER TABLE {table} ADD COLUMN modified_by UUID;
   UPDATE {table} SET modified_by = updated_by WHERE updated_by IS NOT NULL;
   ```

**Note:** Rollback requires manual intervention per table.

---

**Ready to execute! Remember to update application code after migration.**

