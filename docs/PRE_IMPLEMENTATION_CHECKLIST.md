# ✅ Pre-Implementation Checklist

**Use this checklist BEFORE starting any feature that touches multiple systems.**

---

## 🎯 **Step 1: Ownership Check**

### **Question: Where should this feature live?**

- [ ] **SaaS Admin** - Centralized, multi-tenant, integrations
- [ ] **Tenant App** - Per-tenant operations, per-matter data
- [ ] **Website** - Public-facing, marketing, lead capture
- [ ] **Shared** - Used by multiple systems

### **Decision:**
[ ] SaaS Admin  
[ ] Tenant App  
[ ] Website  
[ ] Shared

### **Reasoning:**
[Why this system?]

---

## 🔌 **Step 2: API Contract Check**

### **Does API contract exist?**
- [ ] Yes - Contract exists in `API_CONTRACTS_SHARED.md`
- [ ] No - Need to create proposal first

### **If No:**
- [ ] Created feature proposal in `docs/proposals/`
- [ ] Got approval from other agents
- [ ] Updated `API_CONTRACTS_SHARED.md`
- [ ] Created shared types in `shared/types/`

### **API Endpoints:**
- [ ] Endpoint 1: `[METHOD] /api/v1/[path]`
- [ ] Endpoint 2: `[METHOD] /api/v1/[path]`

---

## 🗄️ **Step 3: Database Schema Check**

### **Does table/column exist?**
- [ ] Yes - Schema exists
- [ ] No - Need migration

### **If No:**
- [ ] Created migration file
- [ ] Documented schema changes
- [ ] Coordinated with other agents
- [ ] No breaking changes

### **Schema Changes:**
- [ ] New table: `table_name`
- [ ] New column: `table.column`
- [ ] Migration: `XXX_description.sql`

---

## 🔗 **Step 4: Integration Check**

### **Will this affect other systems?**
- [ ] Yes - Affects [System Name]
- [ ] No - Isolated feature

### **If Yes:**
- [ ] Notified other agents
- [ ] Coordinated implementation order
- [ ] Created integration tests
- [ ] Documented integration points

### **Breaking Changes:**
- [ ] No breaking changes
- [ ] Breaking changes - Notified all agents
- [ ] Breaking changes - Created migration plan

---

## 📋 **Step 5: Dependencies Check**

### **What needs to be done first?**
- [ ] Feature X needs to be completed
- [ ] API contract Y needs approval
- [ ] Database migration Z needs to run
- [ ] No dependencies

### **What blocks this?**
- [ ] Nothing blocks this
- [ ] Waiting on [Feature/Agent]

---

## ✅ **Step 6: Final Check**

### **Before Starting Implementation:**
- [ ] Ownership confirmed
- [ ] API contracts approved
- [ ] Database schema ready
- [ ] Integration points coordinated
- [ ] Dependencies resolved
- [ ] Other agents notified

### **Ready to Start?**
- [ ] ✅ YES - All checks passed
- [ ] ❌ NO - Resolve issues above first

---

## 🚨 **Red Flags (STOP if you see these)**

- ❌ Building integration code in wrong system
- ❌ Creating APIs without contracts
- ❌ Adding database tables without migrations
- ❌ Making breaking changes without notice
- ❌ Implementing features that belong elsewhere

**If you see any red flags, STOP and coordinate first!**

---

## 📝 **After Implementation**

- [ ] Updated API contracts (if changed)
- [ ] Ran integration tests
- [ ] Updated documentation
- [ ] Notified other agents of completion
- [ ] Created integration guide (if needed)

---

**Remember:** It's better to coordinate upfront than to refactor later!

