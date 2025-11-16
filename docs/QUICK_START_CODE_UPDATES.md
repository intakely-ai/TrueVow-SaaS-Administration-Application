# 🚀 Quick Start: Code Updates After Migration 008

**After running `find-tenant-code-references.js`**

---

## Step 1: Analyze the Report

Run the analyzer to categorize all files:

```bash
npm run analyze-code-report
```

Or if the report is in a different location:

```bash
node scripts/analyze-code-update-report.js path/to/code-update-report.json
```

**What it does:**
- ✅ Categorizes files into: migrations, schema definitions, application code, unknown
- ✅ Tells you which files to update and which to leave alone
- ✅ Provides specific commands for each file
- ✅ Creates `code-update-categorized.json` with detailed breakdown

---

## Step 2: Update Files Based on Category

### **✅ Migration Files - Leave Alone**

These files document the migration process and should **NOT** be updated.

**Example:** `supabase/migrations/008_standardize_tenant_fields.sql`

**Action:** Do nothing - these are intentional references.

---

### **⚠️ Schema Definition Files - Update Automatically**

These files define the database schema and should use new column names.

**Example:** `operations/database/saas_admin_schema_FINAL.sql`

**Action:** Run the automated updater for each file:

```bash
node scripts/update-schema-definition-files.js operations/database/saas_admin_schema_FINAL.sql
```

**What it does:**
- Creates backup (`.backup` file)
- Updates `is_deleted BOOLEAN` → `deleted_at TIMESTAMPTZ`
- Updates `modified_by UUID` → `updated_by UUID`
- Updates indexes and constraints

---

### **⚠️ Application Code Files - Update Manually**

These files contain application code (TypeScript, JavaScript, React, etc.).

**Action:** Follow the comprehensive guide:

1. Open: `docs/APPLICATION_CODE_UPDATE_GUIDE.md`
2. Work through each section:
   - Update SQL queries
   - Update TypeScript types
   - Update API routes
   - Update React components
   - Test everything

---

### **❓ Unknown Files - Manual Review**

Files that couldn't be automatically categorized.

**Action:** 
1. Open each file
2. Determine if it's:
   - A migration file → Leave alone
   - A schema definition → Update using automated script
   - Application code → Update manually
   - Something else → Review and decide

---

## Step 3: Verify Updates

After updating files:

### **For Schema Definition Files:**
```bash
# Check backup was created
ls -la *.backup

# Verify changes
grep -i "deleted_at\|updated_by" operations/database/saas_admin_schema_FINAL.sql
```

### **For Application Code:**
- Run TypeScript compiler: `tsc --noEmit`
- Run tests: `npm test`
- Test application manually

---

## 📋 Complete Workflow

```bash
# 1. Find all references (already done)
npm run find-tenant-code-refs

# 2. Analyze and categorize
npm run analyze-code-report

# 3. Update schema definition files (automated)
node scripts/update-schema-definition-files.js <file1>
node scripts/update-schema-definition-files.js <file2>
# ... repeat for each schema definition file

# 4. Update application code files (manual)
# Follow: docs/APPLICATION_CODE_UPDATE_GUIDE.md

# 5. Verify everything works
npm test
npm run build
```

---

## 🎯 Expected Results

After completing all updates:

- ✅ All schema definition files use `deleted_at` and `updated_by`
- ✅ All application code uses `deleted_at IS NULL` instead of `is_deleted = FALSE`
- ✅ All application code uses `updated_by` instead of `modified_by`
- ✅ Migration files remain unchanged (they document the migration)
- ✅ All tests pass
- ✅ Application runs without errors

---

## 🆘 Need Help?

- **Which files to update?** → Run `npm run analyze-code-report`
- **How to update schema files?** → Use automated script (see Step 2)
- **How to update application code?** → See `docs/APPLICATION_CODE_UPDATE_GUIDE.md`
- **What if something breaks?** → Check backups (`.backup` files) and restore if needed

---

**Ready? Start with Step 1: `npm run analyze-code-report`**

