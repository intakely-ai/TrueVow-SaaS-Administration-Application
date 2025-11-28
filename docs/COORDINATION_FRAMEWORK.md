# 🤝 Multi-Agent Coordination Framework

**Date:** 2025-01-19  
**Purpose:** Coordinate development between SaaS Admin, Tenant App, and Website agents  
**Status:** 🚀 **ACTIVE**

**Note:** This framework is for **cross-repository coordination**. For parallel work within a single repository, use **Cursor's built-in multi-agent feature** (see `docs/CURSOR_MULTI_AGENT_VS_COORDINATION.md`).

---

## 🎯 **The Problem**

When multiple agents work on separate codebases:
- ❌ Features get built in wrong place (CRM in Tenant App instead of SaaS Admin)
- ❌ Duplicate implementations
- ❌ Integration mismatches
- ❌ No visibility into what other agents are building

---

## ✅ **The Solution: Software House Best Practices**

### **1. API-First Design** ✅
- Define API contracts **BEFORE** implementation
- Both agents review and approve contracts
- Contracts are the source of truth

### **2. Shared Type Definitions** ✅
- Shared TypeScript interfaces
- Shared database schemas
- Shared validation rules

### **3. Integration Tests** ✅
- Shared test suite
- Contract validation
- End-to-end integration tests

### **4. Design Documents** ✅
- Architecture decisions documented
- Feature proposals reviewed
- Implementation plans shared

### **5. Pre-Implementation Checklist** ✅
- Check if feature belongs in another system
- Verify API contracts exist
- Confirm database schema alignment

---

## 🏗️ **Coordination Structure**

### **Phase 1: Design (Before Coding)**

#### **Step 1: Feature Proposal**
When starting a new feature, create a proposal document:

```markdown
# Feature Proposal: CRM Integration

**Proposed By:** Tenant App Agent  
**Date:** 2025-01-19

## Feature Description
Sync leads and bookings to CRM systems (Clio, MyCase, etc.)

## Architecture Decision
**Question:** Where should CRM integration live?
- Option A: Tenant App (direct sync)
- Option B: SaaS Admin (centralized)

**Decision:** Option B - SaaS Admin
**Reason:** 
- Centralized management
- Premium tier gating
- Single point of integration
- Better for multi-tenant architecture

## API Contracts Needed
- POST /api/v1/integrations/crm/sync-lead
- POST /api/v1/integrations/crm/sync-booking

## Database Changes
- SaaS Admin: integration_tenant_connections (already exists)
- SaaS Admin: timesheet_entries (new table)

## Implementation Plan
1. SaaS Admin: Create sync endpoints
2. Tenant App: Send data to SaaS Admin
3. SaaS Admin: Route to CRM providers

## Dependencies
- Premium tier subscription check
- CRM provider API keys
```

#### **Step 2: Review & Approval**
- Both agents review proposal
- Approve architecture decision
- Confirm API contracts
- Agree on implementation order

#### **Step 3: Update Shared Contracts**
- Add to `API_CONTRACTS_SHARED.md`
- Create shared TypeScript types
- Update database schema docs

---

### **Phase 2: Implementation**

#### **Step 1: Implement API Contracts First**
- SaaS Admin creates endpoints (even if stubbed)
- Tenant App can start integration
- Both agents test against contracts

#### **Step 2: Parallel Development**
- SaaS Admin: Implement CRM provider integrations
- Tenant App: Implement data sending
- Both: Run integration tests

#### **Step 3: Integration Testing**
- Run shared test suite
- Validate contracts
- Test end-to-end flow

---

### **Phase 3: Validation**

#### **Step 1: Contract Validation**
- Verify API matches contract
- Check request/response formats
- Validate error handling

#### **Step 2: Integration Testing**
- Test full flow: Tenant App → SaaS Admin → CRM
- Test error scenarios
- Test edge cases

#### **Step 3: Documentation**
- Update API contracts
- Update architecture docs
- Create integration guide

---

## 📋 **Pre-Implementation Checklist**

Before starting ANY feature that touches multiple systems:

### **1. Ownership Check**
- [ ] Does this feature belong in my system?
- [ ] Should it be in SaaS Admin (centralized)?
- [ ] Should it be in Tenant App (per-tenant)?
- [ ] Should it be in Website (public-facing)?

### **2. API Contract Check**
- [ ] Does API contract exist in `API_CONTRACTS_SHARED.md`?
- [ ] If not, create proposal first
- [ ] Get approval from other agents

### **3. Database Schema Check**
- [ ] Does table/column exist?
- [ ] If not, create migration proposal
- [ ] Coordinate schema changes

### **4. Integration Check**
- [ ] Will this affect other systems?
- [ ] Do I need to notify other agents?
- [ ] Are there breaking changes?

---

## 🔧 **Tools & Processes**

### **1. Shared Type Definitions**
**Location:** `shared/types/` (to be created)

```typescript
// shared/types/crm.ts
export interface CRMLead {
  tenant_id: string
  lead_id: string
  lead_data: {
    first_name: string
    last_name: string
    email: string
    phone: string
    source: string
    status: string
  }
  action: 'create' | 'update' | 'delete'
}

export interface CRMBooking {
  tenant_id: string
  booking_id: string
  booking_data: {
    client_id: string
    matter_id: string
    start_time: string
    end_time: string
    attorney_id: string
  }
  action: 'create' | 'update' | 'delete'
}
```

### **2. Contract Validation**
**Location:** `tests/contracts/` (to be created)

```typescript
// tests/contracts/crm-sync.test.ts
describe('CRM Sync Contract', () => {
  it('should match API contract for sync-lead', async () => {
    const response = await fetch('/api/v1/integrations/crm/sync-lead', {
      method: 'POST',
      body: JSON.stringify({
        tenant_id: 'test-tenant',
        lead_id: 'test-lead',
        lead_data: { /* ... */ },
        action: 'create'
      })
    })
    
    // Validate against contract
    expect(response.status).toBe(200)
    const data = await response.json()
    expect(data).toMatchSchema(CRMLeadResponseSchema)
  })
})
```

### **3. Integration Test Suite**
**Location:** `tests/integration/` (to be created)

```typescript
// tests/integration/crm-flow.test.ts
describe('CRM Integration Flow', () => {
  it('should sync lead from Tenant App to CRM', async () => {
    // 1. Tenant App creates lead
    // 2. Tenant App sends to SaaS Admin
    // 3. SaaS Admin routes to CRM
    // 4. Verify in CRM system
  })
})
```

### **4. Feature Proposal Template**
**Location:** `docs/proposals/` (to be created)

```markdown
# Feature Proposal: [Feature Name]

**Proposed By:** [Agent/Team Name]  
**Date:** [Date]  
**Status:** [Draft | Review | Approved | Rejected]

## Overview
[Brief description]

## Architecture Decision
[Where should this live? Why?]

## API Contracts
[What APIs are needed?]

## Database Changes
[What schema changes?]

## Implementation Plan
[Step-by-step plan]

## Dependencies
[What needs to be done first?]

## Review
- [ ] SaaS Admin Agent reviewed
- [ ] Tenant App Agent reviewed
- [ ] Website Agent reviewed (if applicable)
- [ ] Approved for implementation
```

---

## 📊 **Coordination Workflow**

```
New Feature Idea
    ↓
Create Feature Proposal
    ↓
Post in Coordination Channel
    ↓
All Agents Review
    ↓
Approve/Reject/Modify
    ↓
If Approved:
    ↓
Update API Contracts
    ↓
Create Shared Types
    ↓
Update Database Schema Docs
    ↓
Implement (SaaS Admin first, then Tenant App)
    ↓
Run Integration Tests
    ↓
Validate Contracts
    ↓
Document & Deploy
```

---

## 🎯 **Best Practices**

### **1. SaaS Admin Owns:**
- ✅ All integrations (CRM, email, calendar, etc.)
- ✅ Multi-tenant features
- ✅ Billing & subscriptions
- ✅ Cross-tenant analytics
- ✅ Centralized configuration

### **2. Tenant App Owns:**
- ✅ Per-tenant operations
- ✅ Intake workflows
- ✅ Per-matter data
- ✅ Per-interaction data
- ✅ Tenant-specific features

### **3. Website Owns:**
- ✅ Public-facing content
- ✅ Marketing pages
- ✅ Lead capture forms
- ✅ Public blog/content

### **4. Shared:**
- ✅ API contracts
- ✅ Type definitions
- ✅ Integration tests
- ✅ Database schema docs

---

## 🚨 **Red Flags (Stop & Coordinate)**

If you see these, **STOP** and coordinate:

1. ❌ Building integration code in Tenant App
2. ❌ Creating new API endpoints without updating contracts
3. ❌ Adding database tables without migration docs
4. ❌ Implementing features that belong in another system
5. ❌ Making breaking changes without notice

---

## 📝 **Daily Coordination**

### **Morning Check:**
1. Review `docs/proposals/` for new proposals
2. Check `API_CONTRACTS_SHARED.md` for updates
3. Review integration test results

### **Before Starting Work:**
1. Run pre-implementation checklist
2. Check if feature proposal exists
3. Verify API contracts

### **After Completing Work:**
1. Update API contracts if changed
2. Run integration tests
3. Update documentation

---

## 🔄 **Weekly Sync**

### **What to Review:**
1. Completed features
2. In-progress features
3. Blockers
4. Upcoming features
5. Integration issues

### **What to Coordinate:**
1. Breaking changes
2. Schema migrations
3. New integrations
4. Feature dependencies

---

## ✅ **Success Metrics**

- ✅ Zero duplicate implementations
- ✅ All features in correct system
- ✅ All API contracts documented
- ✅ All integration tests passing
- ✅ Zero breaking changes without notice

---

## 🎯 **Next Steps**

1. **Create Shared Types Directory**
   - `shared/types/` - Shared TypeScript interfaces

2. **Create Proposal System**
   - `docs/proposals/` - Feature proposals
   - Template for proposals

3. **Create Contract Tests**
   - `tests/contracts/` - API contract validation

4. **Create Integration Tests**
   - `tests/integration/` - End-to-end tests

5. **Create Coordination Checklist**
   - Pre-implementation checklist
   - Daily coordination checklist

---

**Status:** 🚀 **Coordination Framework - READY**

**This framework ensures all agents work together like a real software house team.**

