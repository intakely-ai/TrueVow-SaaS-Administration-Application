# 🤝 Multi-Agent Coordination Guide

**Quick reference for coordinating between SaaS Admin, Tenant App, and Website agents**

**Note:** For parallel work within a single repository, use **Cursor's built-in multi-agent feature** (see `docs/HOW_TO_USE_CURSOR_MULTI_AGENT.md`). This guide is for **cross-repository coordination**.

---

## 🚨 **BREAKING CHANGES ALERT - ACTION REQUIRED**

**Date:** 2025-01-19  
**Priority:** ⚠️ **HIGH - BREAKING CHANGES**  
**Target:** Tenant App Agent

### **Table Name Changes in SaaS Admin Database**

The SaaS Admin database has standardized table names. **All SaaS Admin code has been updated.** The Tenant App agent **MUST** update any references to these tables.

**See:** `docs/TABLE_NAME_CHANGES_FOR_TENANT_APP.md` for complete migration guide.

**Quick Summary:**
- `subscription_tenants` → `pricing_subscriptions` ⚠️
- `subscription_plans` → `pricing_tiers` ⚠️
- `subscription_history` → `pricing_subscription_history` ⚠️
- `subscription_plan_features` → `pricing_plan_features` ⚠️
- `tenant_accounts` → `core_tenants` ⚠️
- `notifications` → `system_notifications` ⚠️

**Status:** ✅ SaaS Admin Updated | ⚠️ **Tenant App Action Required**

---

## 🚨 **Before You Start Coding**

### **Ask Yourself:**
1. Does this feature belong in my system?
2. Does it affect other systems?
3. Do API contracts exist?
4. Do I need to coordinate?

### **If Yes to Any:**
1. Run `docs/PRE_IMPLEMENTATION_CHECKLIST.md`
2. Create proposal if needed
3. Get approval
4. Then code

---

## 📋 **Quick Reference**

### **SaaS Admin Owns:**
- ✅ All integrations (CRM, email, calendar)
- ✅ Multi-tenant features
- ✅ Billing & subscriptions
- ✅ Centralized configuration

### **Tenant App Owns:**
- ✅ Per-tenant operations
- ✅ Intake workflows
- ✅ Per-matter data
- ✅ Tenant-specific features

### **Website Owns:**
- ✅ Public-facing content
- ✅ Marketing pages
- ✅ Lead capture

---

## 🔌 **API Contracts**

**Location:** `docs/API_CONTRACTS_SHARED.md`

**Before creating new endpoints:**
1. Check if contract exists
2. If not, create proposal
3. Get approval
4. Update contracts
5. Then implement

---

## 🗄️ **Database Schema**

**Before adding tables/columns:**
1. Check if schema exists
2. If not, create migration
3. Document schema
4. Coordinate with other agents

---

## 📝 **Feature Proposals**

**Location:** `docs/proposals/`

**Template:** `docs/PROPOSAL_TEMPLATE.md`

**When to create:**
- New feature affecting multiple systems
- Architecture decision needed
- Breaking changes
- New integrations

---

## ✅ **Daily Checklist**

- [ ] Check proposals folder
- [ ] Check API contracts
- [ ] Run integration tests
- [ ] Review coordination docs

---

## 🚨 **Red Flags (STOP!)**

- ❌ Building integration in wrong system
- ❌ Creating APIs without contracts
- ❌ Adding tables without migrations
- ❌ Breaking changes without notice
- ⚠️ **Using old table names** (see Breaking Changes Alert above)

**If you see these, STOP and coordinate!**

---

## 📚 **Breaking Changes**

**Current:** Table name standardization in SaaS Admin  
**See:** `docs/BREAKING_CHANGES_TENANT_APP.md` for details

---

## 📚 **Full Documentation**

- **Coordination Framework:** `docs/COORDINATION_FRAMEWORK.md`
- **Pre-Implementation Checklist:** `docs/PRE_IMPLEMENTATION_CHECKLIST.md`
- **Coordination Workflow:** `docs/COORDINATION_WORKFLOW.md`
- **Proposal Template:** `docs/PROPOSAL_TEMPLATE.md`

---

**Remember:** Coordinate early, code confidently!

