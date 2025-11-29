# 📊 Database Tables Created - Summary

**Date:** 2025-01-19  
**Status:** ⚠️ **MIGRATION FILES CREATED - NEED TO RUN MIGRATIONS**

---

## 🗄️ Migration 040: Security Remediation Tables

**File:** `supabase/migrations/040_security_remediation_tables.sql`

### **Tables Created (6 tables):**

1. **`security_llm_remediation_rules`**
   - Stores remediation rule definitions
   - Columns: rule_id, name, description, conditions (JSONB), actions (JSONB), priority, enabled
   - Indexes: enabled, priority

2. **`security_llm_remediation_actions`**
   - Logs all remediation actions executed
   - Columns: action_id, threat_event_id, action_type, status, parameters, executed_at, result, error
   - Foreign key: References `security_llm_threat_events(event_id)`
   - Indexes: threat_event_id, status, action_type, created_at

3. **`security_llm_blocked_ips`**
   - Stores blocked IP addresses
   - Columns: block_id, ip_address, blocked_at, expires_at, reason, is_active
   - Indexes: is_active, expires_at

4. **`security_llm_blocked_users`**
   - Stores blocked user IDs
   - Columns: block_id, user_id, blocked_at, expires_at, reason, is_active
   - Indexes: user_id, is_active, expires_at

5. **`security_llm_blocked_tenants`**
   - Stores blocked tenant IDs
   - Columns: block_id, tenant_id, blocked_at, expires_at, reason, is_active
   - Indexes: tenant_id, is_active, expires_at

6. **`security_llm_quarantined_users`**
   - Stores quarantined users
   - Columns: quarantine_id, user_id, quarantined_at, reason, is_active, released_at
   - Indexes: user_id, is_active

### **Default Rules Inserted:**
- Rule 1: Block IP on Critical Prompt Injection
- Rule 2: Alert on High Threat Score
- Rule 3: Rate Limit on Repeated Violations

---

## 🗄️ Migration 041: Immediate Response Rules

**File:** `supabase/migrations/041_immediate_response_rules.sql`

### **Tables Created (1 table):**

1. **`security_llm_immediate_response_rules`**
   - Stores rules for deterministic immediate threat response
   - Columns: rule_id, name, description, conditions (JSONB), action (JSONB), priority, enabled
   - Indexes: enabled, priority

### **Default Rules Inserted:**
- Rule 1: Block Critical Prompt Injection (IP block, 1 hour)
- Rule 2: Block High/Critical Threats (User block, 30 min)
- Rule 3: Rate Limit on Violations (5 req/min after 5 violations)
- Rule 4: Alert on Critical Threats (Email to security team)

---

## 📋 Total Tables Created

**Migration 040:** 6 tables  
**Migration 041:** 1 table  
**Total:** **7 new tables**

---

## ⚠️ Important: Migrations Not Yet Executed

**Status:** The migration **files** are created, but the tables have **NOT** been created in the database yet.

### **To Create the Tables:**

**Option 1: Run via Supabase Dashboard (Recommended)**
1. Go to Supabase Dashboard → SQL Editor
2. Open `supabase/migrations/040_security_remediation_tables.sql`
3. Copy entire contents
4. Paste into SQL Editor
5. Click RUN
6. Repeat for `supabase/migrations/041_immediate_response_rules.sql`

**Option 2: Run via Supabase CLI**
```bash
supabase db push
```

**Option 3: Run via Script**
```bash
# If you have a migration runner script
node scripts/run-migrations.js
```

---

## ✅ Verification

After running migrations, verify tables exist:

```sql
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name LIKE 'security_llm%'
ORDER BY table_name;
```

Should return:
- security_llm_blocked_ips
- security_llm_blocked_tenants
- security_llm_blocked_users
- security_llm_immediate_response_rules
- security_llm_quarantined_users
- security_llm_remediation_actions
- security_llm_remediation_rules

---

**Last Updated:** 2025-01-19  
**Status:** ⚠️ **MIGRATIONS READY - NEED TO EXECUTE**

