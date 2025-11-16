# 🔗 How to Get Supabase Database Connection String

**For:** TrueVow-Saas-Admin Database Inspection

---

## 📋 Steps to Get Connection String

### **Method 1: From Supabase Dashboard (Recommended)**

1. **Go to Supabase Dashboard:**
   - https://supabase.com/dashboard
   - Select project: **TrueVow-Saas-Admin** (or your admin project)

2. **Navigate to Database Settings:**
   - Click **Settings** (gear icon) in left sidebar
   - Click **Database** in settings menu

3. **Get Connection String:**
   - Scroll down to **Connection string** section
   - Select **URI** tab
   - Copy the connection string
   - It looks like: `postgresql://postgres:[YOUR-PASSWORD]@db.[PROJECT-ID].supabase.co:5432/postgres`

4. **Replace Password:**
   - Replace `[YOUR-PASSWORD]` with your actual database password
   - If you don't know the password, click **Reset database password** to set a new one

5. **Use Connection String:**
   - Add to `.env.local` as `ADMIN_DATABASE_URL`
   - Or provide it when the script prompts

---

### **Method 2: From Environment Variables**

If you already have it in `.env.local`:
- Look for `ADMIN_DATABASE_URL` or `DATABASE_URL`
- Make sure it's for the **SaaS Admin** database, not Marketing database

---

## 🚀 Quick Test

Once you have the connection string, run:

```bash
npm run inspect-schema
```

The script will:
- ✅ Connect to database
- ✅ List all existing tables (you mentioned 44 tables)
- ✅ Show all columns and relationships
- ✅ Save detailed report to `docs/EXISTING_SCHEMA_REPORT.json`

---

## ⚠️ Important Notes

- **Different databases have different connection strings**
- Marketing database ≠ SaaS Admin database
- Make sure you're using the **SaaS Admin** database connection string
- Password is case-sensitive and may need URL encoding

---

**After getting the connection string, we'll compare what exists vs what's in the schema file!**

