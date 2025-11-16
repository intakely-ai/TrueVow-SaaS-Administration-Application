# Best Practices - Next Steps for Database Schema Standardization

## Overview

This document outlines the recommended next steps following database schema standardization, following industry best practices for database migrations and application updates.

---

## Phase 1: Pre-Deployment Verification (CRITICAL)

### 1.1 Test Migration in Development/Staging

**Before running in production, ALWAYS test in a non-production environment first.**

```bash
# Steps:
1. Create a backup of your development/staging database
2. Run the migration: 010_tenant_app_schema_standardized.sql
3. Verify all tables were updated correctly
4. Check for any errors or warnings
5. Verify data integrity
```

**Verification Checklist:**
- [ ] All tables have `deleted_at` column (no `is_deleted` remains)
- [ ] All tables have `updated_by` column (no `modified_by` remains)
- [ ] All foreign keys are properly created
- [ ] All indexes are created correctly
- [ ] All triggers are active
- [ ] No data was lost during migration
- [ ] Soft-deleted records were migrated correctly (`is_deleted = true` → `deleted_at IS NOT NULL`)

### 1.2 Verify Migration Idempotency

**The migration should be safe to run multiple times.**

```sql
-- Test: Run the migration twice
-- Expected: Second run should complete without errors
-- Result: All operations should be idempotent (IF NOT EXISTS, etc.)
```

### 1.3 Data Integrity Checks

**Verify that data was migrated correctly:**

```sql
-- Check soft-deleted records were migrated
SELECT COUNT(*) FROM <table> WHERE deleted_at IS NOT NULL;
-- Should match previous: SELECT COUNT(*) FROM <table> WHERE is_deleted = true;

-- Check active records
SELECT COUNT(*) FROM <table> WHERE deleted_at IS NULL;
-- Should match previous: SELECT COUNT(*) FROM <table> WHERE is_deleted = false;
```

---

## Phase 2: Application Code Updates (BEFORE Production Deployment)

### 2.1 Update Application Code

**CRITICAL: Update application code BEFORE deploying the migration to production.**

#### Priority Order:

1. **Database Queries (SQL)**
   - Update all `WHERE is_deleted = false` → `WHERE deleted_at IS NULL`
   - Update all `WHERE is_deleted = true` → `WHERE deleted_at IS NOT NULL`
   - Update all `SET is_deleted = true` → `SET deleted_at = NOW()`
   - Update all `SET is_deleted = false` → `SET deleted_at = NULL`
   - Update all `modified_by = ...` → `updated_by = ...`

2. **TypeScript/Type Definitions**
   - Update all interfaces/types
   - Remove `is_deleted: boolean`
   - Add `deleted_at?: string | null`
   - Rename `modified_by` → `updated_by`

3. **API Routes/Handlers**
   - Update all query filters
   - Update all update operations
   - Update all create operations (set `created_by`, `updated_by`)

4. **React Components**
   - Update all components that display soft-delete status
   - Update all forms that set `modified_by`
   - Update all filters that use `is_deleted`

5. **Utility Functions**
   - Update helper functions that check soft-delete status
   - Update functions that set audit fields

### 2.2 Update Scanner Scripts

**Update `scripts/find_tenant_refs.js`:**
- Keep old patterns (to find any remaining legacy code)
- Add new patterns (to verify new code is correct)
- Update documentation

### 2.3 Update Schema Definition Files

**For each schema file:**
1. Verify if it's still in use
2. If active: Run `update-schema-definition-files.js` on it
3. If historical: Archive it
4. Review changes manually

---

## Phase 3: Testing (CRITICAL)

### 3.1 Unit Tests

**Update and run all unit tests:**
- [ ] Update test fixtures to use new field names
- [ ] Update test assertions
- [ ] Verify all tests pass

### 3.2 Integration Tests

**Test database operations:**
- [ ] Test soft delete operations
- [ ] Test query filters
- [ ] Test audit field updates
- [ ] Test foreign key relationships

### 3.3 End-to-End Tests

**Test complete user flows:**
- [ ] Create records
- [ ] Update records
- [ ] Soft delete records
- [ ] Restore soft-deleted records
- [ ] Query filtered by soft-delete status

### 3.4 Performance Tests

**Verify query performance:**
- [ ] Indexes are being used correctly
- [ ] Query performance is acceptable
- [ ] No N+1 query problems introduced

---

## Phase 4: Documentation Updates

### 4.1 Update API Documentation

- [ ] Update field names in API docs
- [ ] Update request/response examples
- [ ] Update query parameter documentation

### 4.2 Update Developer Documentation

- [ ] Update schema documentation
- [ ] Update migration guides
- [ ] Update code examples
- [ ] Update best practices guides

### 4.3 Update User Documentation (if applicable)

- [ ] Update any user-facing documentation that references these fields
- [ ] Update admin panel documentation

---

## Phase 5: Deployment Strategy

### 5.1 Staging Deployment

**Deploy to staging first:**
1. Run migration on staging database
2. Deploy updated application code
3. Run full test suite
4. Perform manual testing
5. Monitor for errors

### 5.2 Production Deployment Plan

**Recommended approach:**

#### Option A: Blue-Green Deployment (Recommended)
1. **Prepare:**
   - Backup production database
   - Prepare rollback plan
   - Schedule maintenance window (if needed)

2. **Deploy:**
   - Run migration on production database
   - Deploy updated application code
   - Monitor closely

3. **Verify:**
   - Check application logs
   - Verify database queries
   - Test critical user flows
   - Monitor performance

4. **Rollback Plan:**
   - If issues occur, rollback application code
   - Database migration is harder to rollback (data already migrated)
   - Have backup ready to restore if needed

#### Option B: Feature Flag Approach
1. Deploy code that supports both old and new field names
2. Use feature flag to switch between them
3. Run migration
4. Enable new field names via feature flag
5. Monitor
6. Remove old code after verification

### 5.3 Post-Deployment Monitoring

**Monitor for 24-48 hours after deployment:**
- [ ] Application error rates
- [ ] Database query performance
- [ ] User-reported issues
- [ ] System logs for errors
- [ ] Database connection issues

---

## Phase 6: Cleanup (After Successful Deployment)

### 6.1 Remove Legacy Code

**After successful deployment and verification:**
- [ ] Remove old field references from code
- [ ] Remove migration scripts (or archive them)
- [ ] Clean up unused schema files
- [ ] Update scanner scripts to only check for new patterns

### 6.2 Archive Historical Files

**Move to archive:**
- [ ] Old schema files (if not needed)
- [ ] Backup files
- [ ] Migration scripts (keep for history)

### 6.3 Final Documentation

- [ ] Update final schema documentation
- [ ] Document any lessons learned
- [ ] Update runbooks/operational docs

---

## Risk Mitigation

### High-Risk Areas

1. **Data Loss Risk:**
   - **Mitigation:** Full database backup before migration
   - **Mitigation:** Test migration on copy of production data

2. **Application Downtime:**
   - **Mitigation:** Deploy code updates BEFORE database migration
   - **Mitigation:** Use feature flags for gradual rollout

3. **Query Performance:**
   - **Mitigation:** Verify indexes are created correctly
   - **Mitigation:** Monitor query performance after deployment

4. **Foreign Key Issues:**
   - **Mitigation:** Migration includes dynamic FK creation
   - **Mitigation:** Test all relationships after migration

### Rollback Strategy

**If issues occur:**

1. **Application Code:**
   - Rollback to previous version (supports old field names)
   - Quick and safe

2. **Database:**
   - More complex - data already migrated
   - Would need to:
     - Convert `deleted_at` back to `is_deleted` (timestamps → booleans)
     - Rename `updated_by` back to `modified_by`
     - Restore from backup if critical

**Recommendation:** Test thoroughly in staging to avoid needing rollback.

---

## Success Criteria

✅ Migration runs successfully in staging  
✅ All application code updated and tested  
✅ All tests pass  
✅ No data loss  
✅ Query performance acceptable  
✅ No user-facing errors  
✅ Documentation updated  
✅ Team trained on new field names  

---

## Timeline Recommendation

**Minimum Timeline (Conservative Approach):**

- **Week 1:** Testing and code updates in development
- **Week 2:** Staging deployment and testing
- **Week 3:** Production deployment (with monitoring)
- **Week 4:** Cleanup and documentation

**Fast Track (If urgent):**

- **Day 1-2:** Code updates and testing
- **Day 3:** Staging deployment
- **Day 4:** Production deployment (with close monitoring)
- **Day 5-7:** Monitoring and cleanup

---

## Communication Plan

### Before Deployment

- [ ] Notify team of upcoming changes
- [ ] Schedule deployment window
- [ ] Prepare rollback plan
- [ ] Assign on-call support

### During Deployment

- [ ] Real-time communication channel (Slack, etc.)
- [ ] Status updates every 15-30 minutes
- [ ] Immediate notification of any issues

### After Deployment

- [ ] Post-deployment summary
- [ ] Document any issues encountered
- [ ] Share lessons learned
- [ ] Update team on new conventions

---

## Key Principles

1. **Test First:** Never deploy to production without testing in staging
2. **Backup Always:** Always backup before migrations
3. **Code Before Database:** Update application code before database (when possible)
4. **Monitor Closely:** Watch for issues in first 24-48 hours
5. **Document Everything:** Keep detailed records of changes
6. **Plan for Rollback:** Always have a rollback plan

---

**Last Updated:** January 2025  
**Status:** Ready for Implementation

