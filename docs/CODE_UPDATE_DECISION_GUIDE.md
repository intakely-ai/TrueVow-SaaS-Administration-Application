# 🔍 Code Update Decision Guide

**After running `find-tenant-code-references.js`**

This guide helps you determine which files need updating and which are OK to leave as-is.

---

## ✅ Files That Should NOT Be Updated

### **1. Migration Files**
These files are **intentional** - they document the migration process:

- `supabase/migrations/008_standardize_tenant_fields.sql` ✅ OK
- Any file with "migration" in the name that removes `is_deleted` or `modified_by` ✅ OK
- Files that contain comments explaining the migration ✅ OK

**Why:** These files are meant to reference the old column names as part of the migration logic.

---

## ⚠️ Files That MUST Be Updated

### **1. Schema Definition Files**
If you have SQL files that define the **current/final schema** (not migrations):

- `operations/database/saas_admin_schema_FINAL.sql` ⚠️ **UPDATE NEEDED**
- `schema/tenant_app_schema.sql` ⚠️ **UPDATE NEEDED**
- Any file used to create **new** databases or tables ⚠️ **UPDATE NEEDED**

**Action:** Update these files to use `deleted_at` and `updated_by` instead of `is_deleted` and `modified_by`.

### **2. Application Code Files**
Any TypeScript, JavaScript, React, or API code:

- `.ts`, `.tsx`, `.js`, `.jsx` files ⚠️ **UPDATE NEEDED**
- API route files ⚠️ **UPDATE NEEDED**
- Database query files ⚠️ **UPDATE NEEDED**
- Type definition files ⚠️ **UPDATE NEEDED**

**Action:** Follow the `APPLICATION_CODE_UPDATE_GUIDE.md` to update these files.

---

## 🔍 How to Identify File Types

### **Migration File Indicators:**
- Contains `ALTER TABLE ... DROP COLUMN`
- Contains `ALTER TABLE ... RENAME COLUMN`
- Contains comments like "Remove is_deleted" or "Rename modified_by"
- File name contains "migration" or "migrate"
- Contains `BEGIN;` and `COMMIT;` transaction blocks

### **Schema Definition File Indicators:**
- Contains `CREATE TABLE` statements
- Contains column definitions like `is_deleted BOOLEAN`
- File name contains "schema", "final", "definition"
- Used for creating new databases (not migrating existing ones)

### **Application Code Indicators:**
- Contains `SELECT`, `INSERT`, `UPDATE`, `DELETE` queries
- Contains `.from()`, `.select()`, `.eq()` (Supabase queries)
- Contains TypeScript interfaces or types
- Contains React components or hooks

---

## 📋 Decision Tree

```
Found file with is_deleted or modified_by
│
├─ Is it a migration file?
│  ├─ YES → ✅ Leave it alone (it's documenting the migration)
│  └─ NO → Continue
│
├─ Is it a schema definition file?
│  ├─ YES → ⚠️ Update it (use new column names)
│  └─ NO → Continue
│
└─ Is it application code?
   └─ YES → ⚠️ Update it (follow APPLICATION_CODE_UPDATE_GUIDE.md)
```

---

## 🛠️ How to Update Schema Definition Files

If you found schema definition files (like `saas_admin_schema_FINAL.sql`), update them:

### **Before:**
```sql
CREATE TABLE contacts (
  id UUID PRIMARY KEY,
  name TEXT,
  is_deleted BOOLEAN DEFAULT FALSE,
  modified_by UUID,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

### **After:**
```sql
CREATE TABLE contacts (
  id UUID PRIMARY KEY,
  name TEXT,
  deleted_at TIMESTAMPTZ,
  updated_by UUID,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

### **Key Changes:**
1. `is_deleted BOOLEAN DEFAULT FALSE` → `deleted_at TIMESTAMPTZ`
2. `modified_by UUID` → `updated_by UUID`
3. Remove `DEFAULT FALSE` from `is_deleted` (soft deletes use NULL, not FALSE)

---

## 📝 Example: Updating Schema Files

### **Step 1: Find All Schema Definition Files**

Look for files that:
- Define table structures
- Are used for new database creation
- Don't contain migration logic

### **Step 2: Update Column Definitions**

For each table definition:

**Find:**
```sql
is_deleted BOOLEAN DEFAULT FALSE,
```

**Replace with:**
```sql
deleted_at TIMESTAMPTZ,
```

**Find:**
```sql
modified_by UUID,
```

**Replace with:**
```sql
updated_by UUID,
```

### **Step 3: Update Indexes**

**Find:**
```sql
CREATE INDEX idx_contacts_is_deleted ON contacts(is_deleted);
```

**Replace with:**
```sql
CREATE INDEX idx_contacts_deleted_at ON contacts(deleted_at) WHERE deleted_at IS NOT NULL;
```

### **Step 4: Update Constraints**

**Find:**
```sql
CHECK (is_deleted IN (TRUE, FALSE))
```

**Replace with:**
```sql
-- Remove constraint (deleted_at can be NULL or any timestamp)
```

---

## ✅ Verification Checklist

After updating schema files:

- [ ] All `CREATE TABLE` statements use `deleted_at TIMESTAMPTZ` (not `is_deleted BOOLEAN`)
- [ ] All `CREATE TABLE` statements use `updated_by UUID` (not `modified_by UUID`)
- [ ] All indexes reference `deleted_at` (not `is_deleted`)
- [ ] All constraints updated or removed
- [ ] File tested by creating a new database from it
- [ ] No references to `is_deleted` or `modified_by` remain (except in comments)

---

## 🎯 Summary

**Files Found in Your Scan:**

1. **Migration Files** (`008_standardize_tenant_fields.sql`) → ✅ **Leave as-is**
2. **Schema Definition Files** (`operations/database/saas_admin_schema_FINAL.sql`) → ⚠️ **Update needed**
3. **Application Code Files** → ⚠️ **Update needed** (follow `APPLICATION_CODE_UPDATE_GUIDE.md`)

**Next Steps:**
1. Identify which files are schema definitions vs migrations
2. Update schema definition files using the patterns above
3. Update application code files using `APPLICATION_CODE_UPDATE_GUIDE.md`

---

**Need help? Check the file type using the indicators above, then follow the appropriate update path.**

