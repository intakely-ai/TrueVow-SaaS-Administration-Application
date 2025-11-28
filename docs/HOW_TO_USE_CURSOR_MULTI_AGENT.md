# 🚀 How to Use Cursor's Multi-Agent Feature

**Date:** 2025-01-19  
**Purpose:** Guide for using Cursor's built-in multi-agent feature within each repository

---

## ✅ **What is Cursor Multi-Agent?**

Cursor 2.0 allows you to run **up to 8 agents in parallel** on a single prompt, with each agent working in an isolated copy of the codebase to prevent file conflicts.

**Best For:**
- Parallel feature development
- Code review + implementation simultaneously
- Testing + documentation in parallel
- Multiple components at once

**Not For:**
- Cross-repository coordination (use our coordination framework)
- Different codebases (use our coordination framework)

---

## 🎯 **How to Enable Multi-Agent Mode**

### **Step 1: Open Cursor Settings**
1. Click **Settings** (gear icon)
2. Go to **Features** or **AI** section
3. Look for **"Multi-Agent Mode"** or **"Parallel Agents"**

### **Step 2: Enable Multi-Agent**
- Toggle **"Enable Multi-Agent"** ON
- Set **Number of Agents** (2-8 recommended)
- Start with 2-3 agents, increase as needed

### **Step 3: Use in Composer**
Open Composer (`Cmd/Ctrl + I`) and use multi-agent syntax:

```
@composer
Create CRM integration with 3 agents:
- Agent 1: Build API endpoints in app/api/v1/integrations/crm/
- Agent 2: Build frontend UI in app/(dashboard)/tools/crm/
- Agent 3: Write integration tests in tests/integration/crm/
```

---

## 📋 **Example Use Cases**

### **1. Feature Development (3 Agents)**
```
@composer
Build billing dashboard with 3 agents:
- Agent 1: Create API routes (app/api/v1/billing/)
- Agent 2: Create React components (app/(dashboard)/billing/)
- Agent 3: Write tests (tests/integration/billing/)
```

### **2. Code Review + Implementation (2 Agents)**
```
@composer
Review and refactor CRM integration with 2 agents:
- Agent 1: Review existing code and suggest improvements
- Agent 2: Implement the improvements
```

### **3. Documentation + Testing (2 Agents)**
```
@composer
Document and test shared inbox with 2 agents:
- Agent 1: Write documentation (docs/SHARED_INBOX.md)
- Agent 2: Write tests (tests/integration/inbox/)
```

---

## ⚠️ **Limitations**

### **What Multi-Agent CAN'T Do:**
- ❌ Coordinate across separate repositories
- ❌ Share context between different Cursor instances
- ❌ Handle cross-repo integration
- ❌ Prevent duplicate work in different repos

### **What Multi-Agent CAN Do:**
- ✅ Parallel work within same repo
- ✅ Faster feature development
- ✅ Automatic conflict prevention
- ✅ Simultaneous testing/documentation

---

## 🎯 **Best Practices**

### **1. Start Small**
- Begin with 2 agents
- Increase to 3-4 as you get comfortable
- Don't use all 8 unless necessary

### **2. Clear Task Separation**
- Give each agent distinct, non-overlapping tasks
- Avoid agents working on same files
- Use clear boundaries

### **3. Review Results**
- Check each agent's work
- Merge carefully
- Test integration

### **4. Use for Speed**
- Multi-agent = faster completion
- Use for parallel tasks
- Don't use for sequential dependencies

---

## 📊 **When to Use What:**

| Scenario | Use This |
|----------|----------|
| Building 3 features in SaaS Admin | **Cursor Multi-Agent** |
| Coordinating SaaS Admin ↔ Tenant App | **Our Coordination Framework** |
| Parallel testing + documentation | **Cursor Multi-Agent** |
| API contract changes | **Our Coordination Framework** |
| Multiple components in same repo | **Cursor Multi-Agent** |
| Cross-repo integration | **Our Coordination Framework** |

---

## 🚀 **Quick Start**

### **Enable Multi-Agent:**
1. Settings → Features → Enable Multi-Agent
2. Set to 2-3 agents
3. Use in Composer

### **Example Prompt:**
```
@composer
Build email integration with 2 agents:
- Agent 1: Backend API (app/api/v1/integrations/email/)
- Agent 2: Frontend UI (app/(dashboard)/tools/email/)
```

---

**Status:** ✅ **Ready to Use!**

**Remember:** Use Cursor multi-agent within repos, our framework between repos!


