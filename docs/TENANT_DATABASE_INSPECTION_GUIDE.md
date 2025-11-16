# 🔍 Tenant Database Inspection Guide

**Purpose:** Inspect and compare Tenant Application database with SaaS Admin database to ensure naming consistency and proper mapping.

---

## 🎯 Why This Matters

The SaaS Admin database and Tenant Application databases work together:
- **SaaS Admin** manages tenant accounts, billing, subscriptions
- **Tenant App** manages operational data (cases, contacts, intake calls)
- They need **consistent naming conventions** for easy developer tracking
- They need **proper field mappings** for data synchronization

---

## 📋 Prerequisites

1. ✅ SaaS Admin database inspected (run `npm run inspect-schema`)
2. ✅ Tenant database connection URL or tenant slug
3. ✅ Access to both databases

---

## 🚀 Step 1: Inspect Tenant Database

### **Option A: Using Tenant Slug**

If you know the tenant slug (e.g., `smith-associates`):

```bash
npm run inspect-tenant-db smith-associates
```

The script will:
1. Connect to SaaS Admin database
2. Look up the tenant's database URL
3. Connect to tenant database
4. Inspect all tables and fields
5. Save report to `docs/TENANT_DATABASE_SCHEMA_REPORT.json`

### **Option B: Using Connection URL**

If you have the tenant database connection URL directly:

```bash
npm run inspect-tenant-db "postgresql://postgres:[PASSWORD]@[HOST]:5432/postgres"
```

---

## 🔄 Step 2: Compare Both Databases

After inspecting both databases, run the comparison:

```bash
npm run compare-databases
```

This will:
1. Load SaaS Admin schema report
2. Load Tenant database schema report
3. Compare naming patterns
4. Identify inconsistencies
5. Find redundant fields
6. Map relationships
7. Generate recommendations

**Output:** `docs/CROSS_DATABASE_COMPARISON_REPORT.json`

---

## 📊 What Gets Analyzed

### **1. Naming Patterns:**
- Table prefixes (`core_*`, `pricing_*`, `billing_*`, etc.)
- Field naming conventions (`*_id`, `*_at`, `is_*`, etc.)
- Consistency across both databases

### **2. Redundant Tables:**
- Tables with same name in both databases
- Tables with similar purpose but different names
- Master data source identification

### **3. Field Mappings:**
- Common fields between related tables
- Field name differences
- Data type mismatches

### **4. Relationships:**
- Cross-database relationships
- Foreign key patterns
- Reference consistency

---

## 🎯 Expected Findings

### **Tables That May Overlap:**

| SaaS Admin | Tenant App | Relationship |
|------------|------------|--------------|
| `core_users` | `users` or `user_profiles` | May be redundant |
| `core_contacts` | `contacts` or `client_contacts` | Different purposes (admin vs client) |
| `core_addresses` | `addresses` | Different purposes (firm vs client) |

### **Tables Unique to Each:**

**SaaS Admin Only:**
- `pricing_*` tables (subscription management)
- `billing_*` tables (billing management)
- `config_*` tables (system configuration)
- `system_*` tables (system administration)

**Tenant App Only:**
- `cases` or `matters` (legal cases)
- `intake_calls` (intake call records)
- `documents` (case documents)
- `notes` (case notes)
- `tasks` (tasks/reminders)
- `calendar_events` (scheduling)

---

## ✅ Next Steps After Inspection

1. **Review Comparison Report**
   - Check naming inconsistencies
   - Review redundant fields
   - Identify mapping opportunities

2. **Standardize Naming**
   - Align table prefixes
   - Standardize field names
   - Update documentation

3. **Define Sync Strategy**
   - User data sync (if needed)
   - Usage metrics aggregation
   - Address/contact sync (if needed)

4. **Create Migration Plan**
   - Rename tables/fields if needed
   - Add missing fields
   - Update foreign keys

---

## 📝 Example Workflow

```bash
# 1. Inspect SaaS Admin (already done)
npm run inspect-schema

# 2. Inspect Tenant Database
npm run inspect-tenant-db smith-associates

# 3. Compare Both
npm run compare-databases

# 4. Review Reports
# - docs/EXISTING_SCHEMA_REPORT.json (SaaS Admin)
# - docs/TENANT_DATABASE_SCHEMA_REPORT.json (Tenant App)
# - docs/CROSS_DATABASE_COMPARISON_REPORT.json (Comparison)
```

---

## ⚠️ Important Notes

1. **No Data Modification:** Inspection scripts are read-only
2. **Connection Required:** Need valid database credentials
3. **Tenant Slug:** Must match `slug` field in `core_tenants` table
4. **Separate Databases:** Cannot use foreign keys across databases

---

**Ready to inspect? Run: `npm run inspect-tenant-db [tenant-slug]`**

