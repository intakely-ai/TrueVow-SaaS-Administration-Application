# ✅ Functional Testing Rules Implemented

**Date:** 2025-01-19  
**Status:** ✅ **RULE CREATED AND ACTIVE**

---

## 🎯 What Was Done

You requested that functional testing with real data become a **permanent rule** for all future work.

**Created:** `rules/FUNCTIONAL_TESTING_RULES.txt`

---

## 📋 Rule Requirements

### **MANDATORY for ALL new features:**

1. ✅ **Test Data Seeding** - Create real demo data
2. ✅ **Real API Calls** - Make actual HTTP requests
3. ✅ **Scenario Testing** - Test success, error, edge cases
4. ✅ **Data Verification** - Verify actual results
5. ✅ **Test Cleanup** - Clean up test data automatically

---

## 🚫 What's Forbidden

### **NEVER:**
- ❌ Tests that only check code structure
- ❌ Tests that only use mocks
- ❌ Tests that don't make real API calls
- ❌ Tests that don't verify actual results

### **ALWAYS:**
- ✅ Use real database
- ✅ Make actual HTTP requests
- ✅ Verify actual responses
- ✅ Test with real data
- ✅ Clean up after tests

---

## 📁 File Structure

**For every new API endpoint:**
1. Test data seeder in `tests/helpers/test-data-seeder.ts`
2. Functional test file in `tests/api/v1/[endpoint]-functional.test.ts`
3. Update test runner in `scripts/run-functional-tests.js`

---

## ✅ Verification Checklist

**Before marking tests complete:**
- [ ] Test data seeder created
- [ ] Functional test file created
- [ ] Tests make actual HTTP requests
- [ ] Tests use real database data
- [ ] Success scenarios tested
- [ ] Error scenarios tested
- [ ] Edge cases tested
- [ ] Data verification included
- [ ] Cleanup hooks added

---

## 🎯 Impact

**Going forward:**
- ✅ All new features will have functional tests
- ✅ All tests will use real data
- ✅ All tests will verify actual results
- ✅ No more "code quality only" tests

**This ensures:**
- Real behavior testing
- Actual API verification
- Database integrity checks
- Production-ready code

---

**Last Updated:** 2025-01-19  
**Status:** ✅ **RULE ACTIVE - WILL BE FOLLOWED FOR ALL FUTURE WORK**

