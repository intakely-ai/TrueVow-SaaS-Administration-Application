# 🚀 Migration Execution Plan: Fix Redundant Tenants Table

**Date:** January 2025  
**Migration File:** `supabase/migrations/005_fix_redundant_tenants_table.sql`  
**Status:** Ready for Execution

---

## 📋 Pre-Migration Checklist

### **Before Running Migration:**

- [ ] **Backup Database**
  ```sql
  -- Create backup of SaaS Admin database
  pg_dump -h db.jahhqcypxjkxwrfzpyxd.supabase.co -U postgres -d postgres > backup_before_005.sql
  ```

- [ ] **Verify Current State**
  - Check if `tenants` table exists
  - Count records in `tenants` vs `core_tenants`
  - List all foreign key references

- [ ] **Review Application Code**
  - Search codebase for `FROM tenants` or `JOIN tenants`
  - Update queries to use `core_tenants` instead
  - Test in development environment first

- [ ] **Notify Team**
  - Inform team of maintenance window
  - Schedule migration during low-traffic period

---

## 🔧 Migration Steps

### **Step 1: Review Migration Script**

The migration script (`005_fix_redundant_tenants_table.sql`) will:

1. **Check Current State:**
   - Count records in `tenants` table
   - Count records in `core_tenants` table
   - Check for overlapping `tenant_id` values

2. **Drop Foreign Key Constraints:**
   - Remove 8 foreign key constraints that reference `tenants` table
   - Tables affected:
     - `audit_log`
     - `invoices`
     - `notifications`
     - `onboarding_progress`
     - `payment_methods`
     - `subscriptions`
     - `usage_events`
     - `users`

3. **Migrate Data:**
   - Copy any unique records from `tenants` to `core_tenants`
   - Only migrate if `tenant_id` doesn't already exist in `core_tenants`

4. **Update Foreign Keys:**
   - Add new foreign key constraints pointing to `core_tenants`
   - All 8 tables will now reference `core_tenants.tenant_id`

5. **Drop Redundant Table:**
   - Remove `tenants` table after migration is complete

6. **Verify:**
   - Check that no foreign keys still reference `tenants`
   - Confirm `tenants` table is removed

---

## 🚀 Execution Methods

### **Method 1: Using Migration Script (Recommended)**

```bash
npm run fix-redundant-tenants
```

This will:
- Connect to database
- Show what will be done
- Ask for confirmation
- Execute migration
- Verify results

### **Method 2: Manual Execution via Supabase SQL Editor**

1. Open Supabase Dashboard → TrueVow-Saas-Admin project
2. Go to SQL Editor
3. Copy contents of `supabase/migrations/005_fix_redundant_tenants_table.sql`
4. Paste into SQL Editor
5. Review the SQL
6. Click "Run" to execute

### **Method 3: Using psql Command Line**

```bash
psql "postgresql://postgres:[PASSWORD]@db.jahhqcypxjkxwrfzpyxd.supabase.co:5432/postgres" -f supabase/migrations/005_fix_redundant_tenants_table.sql
```

---

## ✅ Post-Migration Verification

### **1. Verify Table Removal:**

```sql
-- Should return false
SELECT EXISTS (
  SELECT FROM information_schema.tables 
  WHERE table_schema = 'public' AND table_name = 'tenants'
);
```

### **2. Verify Foreign Key Updates:**

```sql
-- Should return 0 (no references to 'tenants')
SELECT COUNT(*)
FROM information_schema.table_constraints AS tc
JOIN information_schema.constraint_column_usage AS ccu
  ON ccu.constraint_name = tc.constraint_name
WHERE tc.constraint_type = 'FOREIGN KEY'
  AND tc.table_schema = 'public'
  AND ccu.table_name = 'tenants';
```

### **3. Verify All References Point to core_tenants:**

```sql
-- Should show all foreign keys pointing to core_tenants
SELECT
  tc.table_name,
  kcu.column_name,
  ccu.table_name AS referenced_table
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
  ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage AS ccu
  ON ccu.constraint_name = tc.constraint_name
WHERE tc.constraint_type = 'FOREIGN KEY'
  AND tc.table_schema = 'public'
  AND ccu.table_name = 'core_tenants'
ORDER BY tc.table_name;
```

### **4. Test Application Functionality:**

- [ ] Test tenant lookup queries
- [ ] Test foreign key relationships
- [ ] Verify no errors in application logs
- [ ] Test all features that reference tenant data

---

## 🔄 Rollback Plan

### **If Migration Fails:**

The migration uses `BEGIN` and `COMMIT` transactions, so if it fails:
- All changes will be rolled back automatically
- Database will remain in original state
- No data loss

### **If Issues Found After Migration:**

1. **Restore from Backup:**
   ```bash
   psql "postgresql://postgres:[PASSWORD]@db.jahhqcypxjkxwrfzpyxd.supabase.co:5432/postgres" < backup_before_005.sql
   ```

2. **Manual Rollback (if needed):**
   - Recreate `tenants` table from backup
   - Restore foreign key constraints
   - Migrate data back

---

## 📝 Post-Migration Tasks

### **1. Update Application Code:**

- [ ] Search and replace all `FROM tenants` → `FROM core_tenants`
- [ ] Search and replace all `JOIN tenants` → `JOIN core_tenants`
- [ ] Update all API endpoints
- [ ] Update all TypeScript types/interfaces
- [ ] Test all changes

### **2. Update Documentation:**

- [ ] Update database schema documentation
- [ ] Update API documentation
- [ ] Update developer guides
- [ ] Remove references to `tenants` table

### **3. Marketing Database:**

- [ ] Fix Marketing database connection
- [ ] Complete Marketing database inspection
- [ ] Analyze demo/application tables
- [ ] Map relationships with SaaS Admin

---

## ⚠️ Important Notes

1. **Transaction Safety:** Migration uses transactions - safe to rollback
2. **Data Preservation:** All data will be migrated, not lost
3. **Foreign Keys:** All foreign keys will be updated automatically
4. **Application Code:** Must be updated after migration
5. **Testing:** Test thoroughly before production deployment

---

## 🎯 Success Criteria

Migration is successful when:
- ✅ `tenants` table is removed
- ✅ All foreign keys reference `core_tenants`
- ✅ No broken references
- ✅ Application code updated
- ✅ All tests passing
- ✅ No errors in logs

---

**Ready to execute? Run: `npm run fix-redundant-tenants`**

