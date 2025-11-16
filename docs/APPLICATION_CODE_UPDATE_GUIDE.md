# 🔧 Application Code Update Guide

**After Migration 008: Standardize Tenant App Fields**

This guide provides step-by-step instructions for updating Tenant App application code to work with the standardized database schema.

---

## 📋 Overview

After executing Migration 008, the Tenant App database will have:
- ✅ No `is_deleted` column (use only `deleted_at`)
- ✅ No `modified_by` column (use only `updated_by`)

**You MUST update application code to match these changes.**

---

## 🔍 Step 1: Find All References

### **Option A: Use the Helper Script**

Run this script in your Tenant App repository:

```bash
node scripts/find-tenant-code-references.js
```

This will:
- Scan all `.ts`, `.tsx`, `.js`, `.jsx`, `.sql` files
- Find all references to `is_deleted` and `modified_by`
- Generate a report: `code-update-report.json`

### **Option B: Manual Search**

Use your IDE's search feature to find:
- `is_deleted` (case-insensitive)
- `modified_by` (case-insensitive)
- `modifiedBy` (camelCase)

---

## 🔄 Step 2: Update Soft Delete Queries

### **SQL Queries**

**Before:**
```sql
SELECT * FROM contacts WHERE is_deleted = FALSE;
SELECT * FROM contacts WHERE is_deleted = TRUE;
SELECT * FROM contacts WHERE is_deleted IS NULL;
```

**After:**
```sql
SELECT * FROM contacts WHERE deleted_at IS NULL;
SELECT * FROM contacts WHERE deleted_at IS NOT NULL;
-- Note: deleted_at IS NULL means NOT deleted
```

### **TypeScript/JavaScript Queries**

**Before:**
```typescript
const { data } = await supabase
  .from('contacts')
  .select('*')
  .eq('is_deleted', false);

const { data } = await supabase
  .from('contacts')
  .select('*')
  .eq('is_deleted', true);
```

**After:**
```typescript
const { data } = await supabase
  .from('contacts')
  .select('*')
  .is('deleted_at', null);

const { data } = await supabase
  .from('contacts')
  .select('*')
  .not('deleted_at', 'is', null);
```

### **Prisma ORM**

**Before:**
```typescript
const contacts = await prisma.contact.findMany({
  where: {
    is_deleted: false
  }
});
```

**After:**
```typescript
const contacts = await prisma.contact.findMany({
  where: {
    deleted_at: null
  }
});
```

### **Raw Database Queries**

**Before:**
```typescript
const query = `
  SELECT * FROM contacts 
  WHERE is_deleted = FALSE 
  ORDER BY created_at DESC
`;
```

**After:**
```typescript
const query = `
  SELECT * FROM contacts 
  WHERE deleted_at IS NULL 
  ORDER BY created_at DESC
`;
```

---

## 🔄 Step 3: Update Modified By References

### **TypeScript/JavaScript Objects**

**Before:**
```typescript
interface Contact {
  id: string;
  name: string;
  modified_by: string;
  modified_at: Date;
}

const updateContact = {
  name: 'New Name',
  modified_by: userId,
  modified_at: new Date()
};
```

**After:**
```typescript
interface Contact {
  id: string;
  name: string;
  updated_by: string;
  updated_at: Date;
}

const updateContact = {
  name: 'New Name',
  updated_by: userId,
  updated_at: new Date()
};
```

### **Supabase Queries**

**Before:**
```typescript
const { data } = await supabase
  .from('contacts')
  .update({
    name: 'New Name',
    modified_by: userId
  })
  .eq('id', contactId);
```

**After:**
```typescript
const { data } = await supabase
  .from('contacts')
  .update({
    name: 'New Name',
    updated_by: userId
  })
  .eq('id', contactId);
```

### **Prisma ORM**

**Before:**
```typescript
await prisma.contact.update({
  where: { id: contactId },
  data: {
    name: 'New Name',
    modified_by: userId
  }
});
```

**After:**
```typescript
await prisma.contact.update({
  where: { id: contactId },
  data: {
    name: 'New Name',
    updated_by: userId
  }
});
```

---

## 🔄 Step 4: Update Type Definitions

### **TypeScript Interfaces**

**Before:**
```typescript
interface User {
  id: string;
  email: string;
  is_deleted: boolean;
  modified_by?: string;
  modified_at: Date;
}
```

**After:**
```typescript
interface User {
  id: string;
  email: string;
  deleted_at: Date | null;
  updated_by?: string;
  updated_at: Date;
}
```

### **API Response Types**

**Before:**
```typescript
type ContactResponse = {
  id: string;
  name: string;
  is_deleted: boolean;
  modified_by: string | null;
};
```

**After:**
```typescript
type ContactResponse = {
  id: string;
  name: string;
  deleted_at: string | null;
  updated_by: string | null;
};
```

---

## 🔄 Step 5: Update Conditional Logic

### **Checking if Record is Deleted**

**Before:**
```typescript
if (contact.is_deleted) {
  // Handle deleted contact
}

if (!contact.is_deleted) {
  // Handle active contact
}
```

**After:**
```typescript
if (contact.deleted_at !== null) {
  // Handle deleted contact
}

if (contact.deleted_at === null) {
  // Handle active contact
}
```

### **Filtering Arrays**

**Before:**
```typescript
const activeContacts = contacts.filter(c => !c.is_deleted);
const deletedContacts = contacts.filter(c => c.is_deleted);
```

**After:**
```typescript
const activeContacts = contacts.filter(c => c.deleted_at === null);
const deletedContacts = contacts.filter(c => c.deleted_at !== null);
```

---

## 🔄 Step 6: Update Form Components

### **React Forms**

**Before:**
```tsx
const [formData, setFormData] = useState({
  name: '',
  modified_by: userId
});

<input
  type="hidden"
  name="modified_by"
  value={userId}
/>
```

**After:**
```tsx
const [formData, setFormData] = useState({
  name: '',
  updated_by: userId
});

<input
  type="hidden"
  name="updated_by"
  value={userId}
/>
```

---

## 🔄 Step 7: Update API Routes

### **Next.js API Routes**

**Before:**
```typescript
// app/api/contacts/route.ts
export async function GET() {
  const { data } = await supabase
    .from('contacts')
    .select('*')
    .eq('is_deleted', false);
  
  return Response.json(data);
}

export async function PUT(request: Request) {
  const body = await request.json();
  const { data } = await supabase
    .from('contacts')
    .update({
      ...body,
      modified_by: userId
    })
    .eq('id', body.id);
  
  return Response.json(data);
}
```

**After:**
```typescript
// app/api/contacts/route.ts
export async function GET() {
  const { data } = await supabase
    .from('contacts')
    .select('*')
    .is('deleted_at', null);
  
  return Response.json(data);
}

export async function PUT(request: Request) {
  const body = await request.json();
  const { data } = await supabase
    .from('contacts')
    .update({
      ...body,
      updated_by: userId
    })
    .eq('id', body.id);
  
  return Response.json(data);
}
```

---

## 🔄 Step 8: Update Database Migrations (If Any)

If you have application-level migrations that reference these fields:

**Before:**
```sql
CREATE TABLE IF NOT EXISTS contacts (
  id UUID PRIMARY KEY,
  name TEXT,
  is_deleted BOOLEAN DEFAULT FALSE,
  modified_by UUID
);
```

**After:**
```sql
CREATE TABLE IF NOT EXISTS contacts (
  id UUID PRIMARY KEY,
  name TEXT,
  deleted_at TIMESTAMPTZ,
  updated_by UUID
);
```

---

## ✅ Step 9: Testing Checklist

After updating code, test the following:

- [ ] **List Queries:** Verify active records are returned correctly
- [ ] **Soft Delete:** Verify soft delete sets `deleted_at` correctly
- [ ] **Restore:** Verify restore sets `deleted_at` to NULL correctly
- [ ] **Update Operations:** Verify `updated_by` is set on updates
- [ ] **Create Operations:** Verify `created_by` is set on creates
- [ ] **Filtering:** Verify filters by `deleted_at` work correctly
- [ ] **Type Safety:** Verify TypeScript types compile without errors
- [ ] **API Responses:** Verify API responses include correct fields

---

## 🐛 Common Issues & Solutions

### **Issue 1: TypeScript Type Errors**

**Problem:** TypeScript complains about missing `is_deleted` property.

**Solution:** Update all type definitions to use `deleted_at: Date | null`.

### **Issue 2: Queries Return Wrong Results**

**Problem:** Queries still filtering by `is_deleted` return no results.

**Solution:** Update all WHERE clauses to use `deleted_at IS NULL` or `deleted_at IS NOT NULL`.

### **Issue 3: Forms Submit Wrong Field Names**

**Problem:** Forms still sending `modified_by` instead of `updated_by`.

**Solution:** Update all form field names and state objects.

### **Issue 4: API Returns Old Field Names**

**Problem:** API responses still include `is_deleted` and `modified_by`.

**Solution:** Update API route handlers and response transformations.

---

## 📝 Find & Replace Patterns

Use these patterns for bulk find & replace (be careful!):

### **Pattern 1: is_deleted = false**
```
Find: is_deleted\s*=\s*false
Replace: deleted_at IS NULL
```

### **Pattern 2: is_deleted = true**
```
Find: is_deleted\s*=\s*true
Replace: deleted_at IS NOT NULL
```

### **Pattern 3: .is_deleted**
```
Find: \.is_deleted
Replace: .deleted_at
```

### **Pattern 4: modified_by**
```
Find: modified_by
Replace: updated_by
```

### **Pattern 5: modifiedBy (camelCase)**
```
Find: modifiedBy
Replace: updatedBy
```

---

## 🎯 Quick Reference

| Old | New |
|-----|-----|
| `is_deleted = FALSE` | `deleted_at IS NULL` |
| `is_deleted = TRUE` | `deleted_at IS NOT NULL` |
| `.is_deleted` | `.deleted_at` |
| `modified_by` | `updated_by` |
| `modifiedBy` | `updatedBy` |
| `!record.is_deleted` | `record.deleted_at === null` |
| `record.is_deleted` | `record.deleted_at !== null` |

---

## 📚 Additional Resources

- **Migration File:** `supabase/migrations/008_standardize_tenant_fields.sql`
- **Verification Script:** `npm run verify-migration-008`
- **Code Reference Finder:** `scripts/find-tenant-code-references.js`

---

**Ready to update? Start with Step 1 and work through each step systematically!**

