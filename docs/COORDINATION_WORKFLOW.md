# 🔄 Coordination Workflow

**How agents work together like a real software house team**

---

## 📋 **Daily Workflow**

### **Morning (Before Starting Work)**

1. **Check Proposals**
   ```
   Review: docs/proposals/
   - Any new proposals?
   - Any proposals need my review?
   - Any proposals approved for implementation?
   ```

2. **Check API Contracts**
   ```
   Review: docs/API_CONTRACTS_SHARED.md
   - Any new endpoints?
   - Any contract changes?
   - Do I need to update my implementation?
   ```

3. **Check Integration Tests**
   ```
   Run: tests/integration/
   - Are all tests passing?
   - Any new test failures?
   - Do I need to fix something?
   ```

---

### **Before Starting a Feature**

1. **Run Pre-Implementation Checklist**
   ```
   Use: docs/PRE_IMPLEMENTATION_CHECKLIST.md
   - Ownership check
   - API contract check
   - Database schema check
   - Integration check
   ```

2. **If Feature Needs Coordination:**
   ```
   1. Create proposal: docs/proposals/[feature-name].md
   2. Post in coordination channel
   3. Wait for reviews
   4. Get approval
   5. Update contracts
   6. Start implementation
   ```

3. **If Feature Is Isolated:**
   ```
   1. Verify it's truly isolated
   2. Start implementation
   3. Document when done
   ```

---

### **During Implementation**

1. **Follow Contracts**
   ```
   - Use shared types from shared/types/
   - Match API contracts exactly
   - Follow database schema
   ```

2. **Update Documentation**
   ```
   - Update API contracts if changed
   - Update architecture docs
   - Document any deviations
   ```

3. **Run Tests**
   ```
   - Run contract tests
   - Run integration tests
   - Fix any failures
   ```

---

### **After Completing a Feature**

1. **Update Documentation**
   ```
   - Update API_CONTRACTS_SHARED.md
   - Update architecture docs
   - Create integration guide (if needed)
   ```

2. **Notify Other Agents**
   ```
   - Feature completed
   - API endpoints ready
   - Database migrations ready
   - Integration tests passing
   ```

3. **Run Full Test Suite**
   ```
   - Contract tests
   - Integration tests
   - End-to-end tests
   ```

---

## 🚨 **When to Stop & Coordinate**

### **Red Flags (STOP Immediately):**

1. **Building Integration Code in Wrong System**
   ```
   ❌ Tenant App building CRM sync
   ✅ SaaS Admin handles all integrations
   ```

2. **Creating APIs Without Contracts**
   ```
   ❌ Creating endpoint without updating API_CONTRACTS_SHARED.md
   ✅ Create proposal first, get approval, then implement
   ```

3. **Adding Database Tables Without Migrations**
   ```
   ❌ Adding columns directly
   ✅ Create migration file, document schema
   ```

4. **Making Breaking Changes**
   ```
   ❌ Changing API without notice
   ✅ Create proposal, get approval, coordinate migration
   ```

5. **Implementing Features That Belong Elsewhere**
   ```
   ❌ Building centralized feature in Tenant App
   ✅ Check ownership first
   ```

---

## 📊 **Weekly Coordination**

### **What to Review:**

1. **Completed Features**
   - What was built this week?
   - Any integration issues?
   - Any lessons learned?

2. **In-Progress Features**
   - What's being built?
   - Any blockers?
   - Need help from other agents?

3. **Upcoming Features**
   - What's planned for next week?
   - Any dependencies?
   - Need coordination?

4. **Integration Issues**
   - Any test failures?
   - Any contract mismatches?
   - Any breaking changes?

---

## 🎯 **Best Practices**

### **1. Communicate Early**
- Propose features before implementing
- Share architecture decisions
- Coordinate breaking changes

### **2. Follow Contracts**
- Use shared types
- Match API contracts exactly
- Follow database schema

### **3. Test Integration**
- Run contract tests
- Run integration tests
- Test end-to-end flows

### **4. Document Everything**
- Update API contracts
- Update architecture docs
- Create integration guides

### **5. Be Proactive**
- Check proposals daily
- Review contracts before changes
- Coordinate before implementing

---

## ✅ **Success Criteria**

- ✅ Zero duplicate implementations
- ✅ All features in correct system
- ✅ All API contracts documented
- ✅ All integration tests passing
- ✅ Zero breaking changes without notice
- ✅ All agents aligned on architecture

---

**Remember:** Coordination upfront saves time later!

