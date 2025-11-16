# 🔧 Connection Troubleshooting Guide

**Issue:** Unable to connect to Supabase  
**Purpose:** Diagnose and fix connection issues

---

## 🔍 Common Connection Issues

### **1. Missing Environment Variables**

**Symptoms:**
- Error: "Missing ADMIN_SUPABASE_URL environment variable"
- Error: "Database credentials are required"

**Solution:**
1. Create `.env.local` file from `env.example`:
   ```bash
   copy env.example .env.local
   ```

2. Fill in your Supabase credentials:
   ```env
   ADMIN_SUPABASE_URL=https://your-project-id.supabase.co
   ADMIN_SUPABASE_ANON_KEY=your-anon-key-here
   ADMIN_SUPABASE_SERVICE_KEY=your-service-role-key-here
   ADMIN_DATABASE_URL=postgresql://postgres:your-password@db.your-project-id.supabase.co:5432/postgres
   ```

3. **Where to find credentials:**
   - Go to Supabase Dashboard
   - Select your project: **TrueVow-Saas-Admin**
   - Go to **Settings** → **API**
     - Copy **Project URL** → `ADMIN_SUPABASE_URL`
     - Copy **anon public** key → `ADMIN_SUPABASE_ANON_KEY`
     - Copy **service_role** key → `ADMIN_SUPABASE_SERVICE_KEY`
   - Go to **Settings** → **Database**
     - Copy **Connection string** → `ADMIN_DATABASE_URL`
     - Use **Connection pooling** or **Direct connection**

---

### **2. Invalid Database URL Format**

**Symptoms:**
- Error: "Invalid Supabase URL format"
- Error: "Connection refused"

**Solution:**

**For ADMIN_SUPABASE_URL:**
- ✅ Correct: `https://abcdefghijklmnop.supabase.co`
- ❌ Wrong: `https://supabase.co/project/abcdefghijklmnop`
- ❌ Wrong: `postgresql://...` (this is for ADMIN_DATABASE_URL)

**For ADMIN_DATABASE_URL (Direct PostgreSQL connection):**
- ✅ Correct: `postgresql://postgres:[PASSWORD]@db.abcdefghijklmnop.supabase.co:5432/postgres`
- ✅ Correct (Connection Pooling): `postgresql://postgres:[PASSWORD]@db.abcdefghijklmnop.supabase.co:6543/postgres?pgbouncer=true`
- ❌ Wrong: Missing password
- ❌ Wrong: Wrong port (use 5432 for direct, 6543 for pooling)

**To get the correct connection string:**
1. Supabase Dashboard → Settings → Database
2. Under **Connection string**, select **URI**
3. Copy the connection string
4. Replace `[YOUR-PASSWORD]` with your actual database password

---

### **3. Network/Firewall Issues**

**Symptoms:**
- Error: "Connection timeout"
- Error: "ECONNREFUSED"
- Error: "Network error"

**Solution:**

1. **Check Internet Connection:**
   ```bash
   ping supabase.co
   ```

2. **Check if Supabase is accessible:**
   - Open browser: `https://supabase.com`
   - Try accessing your project dashboard

3. **Check Firewall:**
   - Windows Firewall might be blocking Node.js
   - Allow Node.js through firewall
   - Check corporate firewall/VPN settings

4. **Check Proxy Settings:**
   - If behind corporate proxy, configure proxy:
   ```bash
   set HTTP_PROXY=http://proxy.company.com:8080
   set HTTPS_PROXY=http://proxy.company.com:8080
   ```

---

### **4. SSL/TLS Certificate Issues**

**Symptoms:**
- Error: "self signed certificate"
- Error: "certificate verify failed"

**Solution:**

The deployment script already handles this with:
```javascript
ssl: { rejectUnauthorized: false }
```

If you still get SSL errors, check:
1. System date/time is correct
2. No antivirus interfering with SSL
3. Try using connection pooling (port 6543) instead of direct (port 5432)

---

### **5. Wrong Project/Database**

**Symptoms:**
- Connection succeeds but tables don't exist
- Wrong data appears

**Solution:**

1. **Verify you're using the correct Supabase project:**
   - Project name should be: **TrueVow-Saas-Admin**
   - Check project URL matches your `.env.local`

2. **Verify database name:**
   - Should be: `postgres` (default Supabase database)
   - Check connection string uses `/postgres` at the end

---

## 🚀 Alternative Deployment Methods

### **Method 1: Manual SQL Editor (Recommended if script fails)**

1. **Open Supabase Dashboard:**
   - Go to: https://supabase.com/dashboard
   - Select project: **TrueVow-Saas-Admin**

2. **Open SQL Editor:**
   - Click **SQL Editor** in left sidebar
   - Click **New query**

3. **Copy and Paste Schema:**
   - Open file: `supabase/migrations/004_saas_admin_schema_improved.sql`
   - Copy entire contents (Ctrl+A, Ctrl+C)
   - Paste into SQL Editor (Ctrl+V)

4. **Run Query:**
   - Click **RUN** button (or press F5)
   - Wait 20-30 seconds
   - Check for errors in output

5. **Verify Tables:**
   - Go to **Table Editor** in left sidebar
   - Should see 20 tables listed

---

### **Method 2: Supabase CLI (If installed)**

```bash
# Install Supabase CLI (if not installed)
npm install -g supabase

# Login to Supabase
supabase login

# Link to your project
supabase link --project-ref your-project-ref

# Run migration
supabase db push
```

---

### **Method 3: Test Connection First**

Create a simple connection test:

```bash
node scripts/test-connection.js
```

---

## 🧪 Connection Test Script

I'll create a test script to diagnose connection issues.

---

## 📋 Quick Checklist

Before deploying, verify:

- [ ] `.env.local` file exists
- [ ] `ADMIN_SUPABASE_URL` is set (starts with `https://`)
- [ ] `ADMIN_SUPABASE_ANON_KEY` is set (long JWT token)
- [ ] `ADMIN_SUPABASE_SERVICE_KEY` is set (long JWT token)
- [ ] `ADMIN_DATABASE_URL` is set (starts with `postgresql://`)
- [ ] Database password is correct in `ADMIN_DATABASE_URL`
- [ ] Project name is **TrueVow-Saas-Admin**
- [ ] Internet connection is working
- [ ] Supabase dashboard is accessible

---

## 🆘 Still Having Issues?

1. **Check Supabase Status:**
   - https://status.supabase.com

2. **Check Error Message:**
   - Copy full error message
   - Check Supabase logs: Dashboard → Logs

3. **Try Manual Deployment:**
   - Use Method 1 (SQL Editor) above
   - This bypasses connection script issues

4. **Verify Project Access:**
   - Make sure you have admin access to the project
   - Check project settings → Team members

---

**Last Updated:** January 2025

