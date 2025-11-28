# Feature Proposal Template

**Copy this template when proposing a new feature that affects multiple systems.**

---

# Feature Proposal: [Feature Name]

**Proposed By:** [Agent/Team Name]  
**Date:** [YYYY-MM-DD]  
**Status:** [Draft | Under Review | Approved | Rejected | Implemented]

---

## 📋 Overview

**Brief Description:**
[One paragraph describing the feature]

**Business Value:**
[Why is this feature needed?]

---

## 🏗️ Architecture Decision

### **Question:**
Where should this feature live?

### **Options:**
- **Option A:** [System Name] - [Reason]
- **Option B:** [System Name] - [Reason]
- **Option C:** [System Name] - [Reason]

### **Decision:**
[Selected option]

### **Reasoning:**
[Why this option? What are the trade-offs?]

### **Impact:**
- Affects: [List affected systems]
- Breaking Changes: [Yes/No]
- Migration Required: [Yes/No]

---

## 🔌 API Contracts

### **New Endpoints Needed:**
- `[METHOD] /api/v1/[endpoint]` - [Description]
- `[METHOD] /api/v1/[endpoint]` - [Description]

### **Request/Response Formats:**
```typescript
// Request
interface RequestType {
  // ...
}

// Response
interface ResponseType {
  // ...
}
```

### **Error Handling:**
- `400` - [Error scenario]
- `401` - [Error scenario]
- `500` - [Error scenario]

---

## 🗄️ Database Changes

### **New Tables:**
- `table_name` - [Description]

### **New Columns:**
- `table_name.column_name` - [Description]

### **Migrations:**
- `XXX_description.sql` - [What it does]

---

## 📦 Dependencies

### **Requires:**
- [ ] Feature X to be completed first
- [ ] API contract Y to be approved
- [ ] Database migration Z to be run

### **Blocks:**
- [Feature that depends on this]

---

## 🚀 Implementation Plan

### **Phase 1: [Phase Name]**
- [ ] Task 1
- [ ] Task 2
- [ ] Task 3

### **Phase 2: [Phase Name]**
- [ ] Task 1
- [ ] Task 2

### **Phase 3: [Phase Name]**
- [ ] Task 1

---

## ✅ Review Checklist

### **SaaS Admin Agent:**
- [ ] Reviewed architecture decision
- [ ] Approved API contracts
- [ ] Confirmed database changes
- [ ] No conflicts with existing features

### **Tenant App Agent:**
- [ ] Reviewed architecture decision
- [ ] Approved API contracts
- [ ] Confirmed integration points
- [ ] No conflicts with existing features

### **Website Agent (if applicable):**
- [ ] Reviewed architecture decision
- [ ] Approved API contracts
- [ ] No conflicts with existing features

---

## 📝 Notes

[Any additional notes, concerns, or questions]

---

## 🔄 Status Updates

- **[Date]:** Proposal created
- **[Date]:** Under review
- **[Date]:** Approved/Rejected
- **[Date]:** Implementation started
- **[Date]:** Implementation completed

---

**Once approved, update:**
- `docs/API_CONTRACTS_SHARED.md`
- `shared/types/` (if new types needed)
- Database schema docs

