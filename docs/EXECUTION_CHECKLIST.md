# ✅ Migration Execution Checklist

**Date:** January 2025  
**Purpose:** Step-by-step guide to execute all database migrations

---

## 📋 Pre-Execution Checklist

- [ ] Backup all databases (SaaS Admin, Tenant App, Marketing)
- [ ] Verify database connection strings in `.env.local`
- [ ] Test database connections using `npm run test-connection`
- [ ] Review migration files for any custom modifications needed
- [ ] Notify team members of maintenance window (if needed)

---

## 🚀 Migration Execution Steps

### **Step 1: Execute Migration 007 (SaaS Admin)**

**Database:** TrueVow-Saas-Admin  
**File:** `supabase/migrations/007_add_missing_columns.sql`

**Actions:**
1. [ ] Open Supabase Dashboard → TrueVow-Saas-Admin project
2. [ ] Navigate to SQL Editor
3. [ ] Copy entire contents of `supabase/migrations/007_add_missing_columns.sql`
4. [ ] Paste into SQL Editor
5. [ ] Review the SQL (should add columns to all tables)
6. [ ] Click "Run" to execute
7. [ ] Verify execution completed successfully (check for errors)
8. [ ] Note the execution time and any warnings

**Verification:**
- [ ] Run: `npm run verify-migration-007`
- [ ] Verify all tables have `deleted_at`, `updated_at`, `created_by`, `updated_by`
- [ ] Check that update triggers were created

**Expected Result:**
- ✅ All tables have standard columns
- ✅ Update triggers are active
- ✅ No errors in execution

---

### **Step 2: Execute Migration 008 (Tenant App)**

**Database:** TrueVow-Tenant-App-{firm-slug}  
**File:** `supabase/migrations/008_standardize_tenant_fields.sql`

**Actions:**
1. [ ] Open Supabase Dashboard → Tenant App project
2. [ ] Navigate to SQL Editor
3. [ ] Copy entire contents of `supabase/migrations/008_standardize_tenant_fields.sql`
4. [ ] Paste into SQL Editor
5. [ ] Review the SQL (should remove `is_deleted`, rename `modified_by`)
6. [ ] Click "Run" to execute
7. [ ] Verify execution completed successfully (check for errors)
8. [ ] Note the execution time and any warnings

**Verification:**
- [ ] Run: `npm run verify-migration-008`
- [ ] Verify no tables have `is_deleted` column
- [ ] Verify no tables have `modified_by` column
- [ ] Verify all tables have `deleted_at` and `updated_by`

**Expected Result:**
- ✅ No `is_deleted` columns remain
- ✅ No `modified_by` columns remain
- ✅ All tables use `deleted_at` and `updated_by`

---

### **Step 3: Update Tenant App Application Code**

**⚠️ CRITICAL:** This step is required after Migration 008

**Code Changes Required:**

1. [ ] **Update Soft Delete Queries:**
   - Find all instances of `is_deleted = FALSE`
   - Replace with `deleted_at IS NULL`
   - Find all instances of `is_deleted = TRUE`
   - Replace with `deleted_at IS NOT NULL`

2. [ ] **Update Modified By References:**
   - Find all instances of `modified_by`
   - Replace with `updated_by`
   - Update TypeScript types/interfaces
   - Update API request/response types

3. [ ] **Update Database Queries:**
   - Review all SELECT queries that filter by `is_deleted`
   - Update to use `deleted_at IS NULL` or `deleted_at IS NOT NULL`
   - Review all INSERT/UPDATE queries that set `modified_by`
   - Update to use `updated_by`

4. [ ] **Test Application:**
   - [ ] Run application tests
   - [ ] Test soft delete functionality
   - [ ] Test record updates (verify `updated_by` works)
   - [ ] Test record creation (verify `created_by` works)
   - [ ] Test queries that filter deleted records

**Files to Check:**
- [ ] All `.ts` and `.tsx` files
- [ ] All `.js` and `.jsx` files
- [ ] Database query files
- [ ] API route files
- [ ] Type definition files

---

### **Step 4: Marketing Database Analysis (Optional)**

**Database:** TrueVow-Marketing-Website  
**File:** `supabase/migrations/009_marketing_database_analysis.sql`

**Actions:**
1. [ ] Fix Marketing database connection (if needed)
2. [ ] Open Supabase Dashboard → Marketing Website project
3. [ ] Navigate to SQL Editor
4. [ ] Copy entire contents of `supabase/migrations/009_marketing_database_analysis.sql`
5. [ ] Paste into SQL Editor
6. [ ] Click "Run" to execute
7. [ ] Review results to identify demo/application tables
8. [ ] Document findings in `docs/MARKETING_DATABASE_SCHEMA_REPORT.json`

**Next Steps:**
- [ ] Review identified tables
- [ ] Map fields to SaaS Admin schema
- [ ] Create integration tables if needed
- [ ] Plan integration API implementation

---

## ✅ Post-Execution Verification

### **SaaS Admin Database:**
- [ ] All tables have `deleted_at` column
- [ ] All tables have `updated_at` column with trigger
- [ ] All tables have `created_by` column
- [ ] All tables have `updated_by` column
- [ ] Run: `npm run verify-migration-007` (should pass)

### **Tenant App Database:**
- [ ] No tables have `is_deleted` column
- [ ] No tables have `modified_by` column
- [ ] All tables have `deleted_at` column
- [ ] All tables have `updated_by` column
- [ ] Run: `npm run verify-migration-008` (should pass)

### **Application Code:**
- [ ] All `is_deleted` references updated to `deleted_at`
- [ ] All `modified_by` references updated to `updated_by`
- [ ] All tests passing
- [ ] Application runs without errors
- [ ] Soft delete functionality works correctly

---

## 📊 Success Criteria

**Migration 007 is successful if:**
- ✅ Verification script passes
- ✅ All tables have standard columns
- ✅ No errors in application logs

**Migration 008 is successful if:**
- ✅ Verification script passes
- ✅ Application code updated
- ✅ All tests passing
- ✅ No errors in application logs

---

## 🆘 Troubleshooting

### **If Migration 007 Fails:**
1. Check error message in Supabase SQL Editor
2. Verify database connection
3. Check if columns already exist (migration is idempotent)
4. Review migration file for syntax errors

### **If Migration 008 Fails:**
1. Check error message in Supabase SQL Editor
2. Verify database connection
3. Check if data migration is needed
4. Review migration file for syntax errors

### **If Application Code Breaks:**
1. Check for all `is_deleted` references
2. Check for all `modified_by` references
3. Update TypeScript types
4. Run tests to identify issues

---

## 📝 Notes

- All migrations are idempotent (safe to run multiple times)
- Migrations use transactions (all or nothing)
- Backup databases before execution
- Test in development environment first

---

**Ready to execute? Follow the checklist above step by step!**


