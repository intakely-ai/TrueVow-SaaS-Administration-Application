# 📝 Schema File Update Instructions

**For files found by `find-tenant-code-references.js`**

---

## 🎯 Quick Decision

Based on your scan results, you found references in:

1. **Migration files** (like `008_standardize_tenant_fields.sql`) → ✅ **Leave as-is**
2. **Schema definition files** (like `operations/database/saas_admin_schema_FINAL.sql`) → ⚠️ **Update needed**

---

## 🚀 Quick Update Process

### **Option 1: Automated Update (Recommended)**

If you found schema definition files, use the automated script:

```bash
# For each schema definition file found
node scripts/update-schema-definition-files.js operations/database/saas_admin_schema_FINAL.sql
```

**What it does:**
- ✅ Creates a backup (`.backup` file)
- ✅ Updates `is_deleted BOOLEAN` → `deleted_at TIMESTAMPTZ`
- ✅ Updates `modified_by UUID` → `updated_by UUID`
- ✅ Updates indexes
- ✅ Removes CHECK constraints

**Safety:** Creates backup before making changes.

---

### **Option 2: Manual Update**

If you prefer to update manually, follow these patterns:

#### **1. Update Column Definitions**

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

#### **2. Update Indexes**

**Find:**
```sql
CREATE INDEX idx_contacts_is_deleted ON contacts(is_deleted);
```

**Replace with:**
```sql
CREATE INDEX idx_contacts_deleted_at ON contacts(deleted_at) WHERE deleted_at IS NOT NULL;
```

#### **3. Remove CHECK Constraints**

**Find:**
```sql
CHECK (is_deleted IN (TRUE, FALSE))
```

**Replace with:**
```sql
-- Removed: deleted_at can be NULL or any timestamp
```

---

## 📋 Files You Found

Based on your scan:

### **Files to Update:**

1. **`operations/database/saas_admin_schema_FINAL.sql`**
   - **Type:** Schema definition file
   - **Action:** Update using automated script or manual patterns above
   - **Command:** `node scripts/update-schema-file operations/database/saas_admin_schema_FINAL.sql`

2. **Other SQL schema files** (if any)
   - Check if they're schema definitions (not migrations)
   - Update using the same process

### **Files to Leave Alone:**

1. **Migration files** (any file with "migration" in name)
   - These are intentional - they document the migration process
   - ✅ **Do not update**

---

## ✅ Verification

After updating schema files:

1. **Check the backup was created:**
   ```bash
   ls -la operations/database/saas_admin_schema_FINAL.sql.backup
   ```

2. **Verify changes:**
   ```bash
   grep -i "deleted_at\|updated_by" operations/database/saas_admin_schema_FINAL.sql
   ```

3. **Test the schema:**
   - Try creating a new database from the updated schema file
   - Verify tables are created correctly

---

## 🎯 Next Steps

1. **Update schema definition files** (this document)
2. **Update application code** (see `APPLICATION_CODE_UPDATE_GUIDE.md`)
3. **Test everything** (see testing checklist in update guide)

---

**Ready to update? Run the automated script or follow the manual patterns above!**

