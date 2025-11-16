# 🚀 Quick Start: Deploy Schema to Supabase

**Issue:** Unable to connect / Need to deploy schema  
**Time:** 5-10 minutes

---

## ✅ Method 1: Manual Deployment (Easiest - Recommended)

### **Step 1: Get Your Supabase Credentials**

1. Go to: https://supabase.com/dashboard
2. Select project: **TrueVow-Saas-Admin**
3. Go to **Settings** → **Database**
4. Under **Connection string**, select **URI**
5. Copy the connection string (looks like: `postgresql://postgres:[PASSWORD]@db.xxx.supabase.co:5432/postgres`)

### **Step 2: Open SQL Editor**

1. In Supabase Dashboard, click **SQL Editor** (left sidebar)
2. Click **New query** button

### **Step 3: Copy and Paste Schema**

1. Open file: `supabase/migrations/004_saas_admin_schema_improved.sql`
2. Select all (Ctrl+A)
3. Copy (Ctrl+C)
4. Paste into SQL Editor (Ctrl+V)

### **Step 4: Run Query**

1. Click **RUN** button (or press F5)
2. Wait 20-30 seconds
3. Check for errors (should see "Success" message)

### **Step 5: Verify Tables**

1. Click **Table Editor** (left sidebar)
2. You should see 20 tables:
   - `tenant_accounts`
   - `tenant_addresses`
   - `tenant_contacts`
   - `tenant_users`
   - `tenant_bar_associations`
   - `tenant_settings`
   - `tenant_integrations`
   - `subscription_plans`
   - `subscription_plan_features`
   - `subscription_tenants`
   - `subscription_history`
   - `billing_invoices`
   - `billing_invoice_line_items`
   - `billing_payments`
   - `usage_metrics`
   - `system_admin_users`
   - `system_audit_log`
   - `system_feature_flags`
   - `system_health_checks`
   - `system_notifications`

**✅ Done!** Your schema is deployed.

---

## 🔧 Method 2: Test Connection First (If Method 1 Fails)

### **Step 1: Install Dependencies**

```bash
npm install
```

### **Step 2: Create Environment File**

```bash
copy env.example .env.local
```

### **Step 3: Fill in Credentials**

Edit `.env.local` and add:

```env
ADMIN_SUPABASE_URL=https://your-project-id.supabase.co
ADMIN_SUPABASE_ANON_KEY=your-anon-key
ADMIN_SUPABASE_SERVICE_KEY=your-service-role-key
ADMIN_DATABASE_URL=postgresql://postgres:your-password@db.your-project-id.supabase.co:5432/postgres
```

**Where to find these:**
- **ADMIN_SUPABASE_URL**: Settings → API → Project URL
- **ADMIN_SUPABASE_ANON_KEY**: Settings → API → anon public key
- **ADMIN_SUPABASE_SERVICE_KEY**: Settings → API → service_role key
- **ADMIN_DATABASE_URL**: Settings → Database → Connection string (URI)

### **Step 4: Test Connection**

```bash
npm run test-connection
```

This will:
- ✅ Test database connection
- ✅ Verify credentials
- ✅ Check existing tables
- ✅ Show helpful error messages if connection fails

### **Step 5: Deploy Schema**

If connection test succeeds:

```bash
npm run deploy-schema
```

Or use Method 1 (Manual) above.

---

## 🆘 Troubleshooting

### **"Unable to connect" Error**

1. **Check Internet Connection:**
   - Open browser: https://supabase.com
   - Try accessing your project dashboard

2. **Check Credentials:**
   - Verify project name: **TrueVow-Saas-Admin**
   - Verify connection string format
   - Check password is correct

3. **Try Manual Deployment:**
   - Use Method 1 above (bypasses connection issues)

4. **Check Firewall:**
   - Windows Firewall might block Node.js
   - Allow Node.js through firewall

### **"Invalid URL format" Error**

- **ADMIN_DATABASE_URL** should start with: `postgresql://`
- Format: `postgresql://postgres:[PASSWORD]@db.[PROJECT-ID].supabase.co:5432/postgres`
- Replace `[PASSWORD]` with your actual database password
- Replace `[PROJECT-ID]` with your project ID

### **"Password authentication failed" Error**

- Check database password in connection string
- Get fresh password from: Settings → Database → Reset database password

### **Still Having Issues?**

See detailed guide: `docs/CONNECTION_TROUBLESHOOTING.md`

---

## 📋 Quick Checklist

Before deploying:

- [ ] Supabase project exists: **TrueVow-Saas-Admin**
- [ ] You have admin access to project
- [ ] Internet connection is working
- [ ] Supabase dashboard is accessible
- [ ] Schema file exists: `supabase/migrations/004_saas_admin_schema_improved.sql`

---

## ✅ Success Indicators

After deployment, you should see:

1. **In SQL Editor:**
   - "Success. No rows returned" message
   - No error messages

2. **In Table Editor:**
   - 20 tables listed
   - Can click on tables to see structure

3. **In Subscription Plans:**
   - 4 plans pre-populated (Free Trial, Basic, Pro, Enterprise)

---

**Last Updated:** January 2025

