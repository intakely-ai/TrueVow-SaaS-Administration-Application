# ✅ Complete Admin Setup - Step by Step

You've created a user in Supabase Auth. Now complete the setup in **2 minutes**:

---

## 🚀 Method 1: SQL Script (Fastest - 30 seconds)

### Step 1: Edit the SQL Script

1. Open: `scripts/create-admin-record.sql`
2. Replace these values:
   - `'your-email@example.com'` → **Your email** (the one you created in Supabase Auth)
   - `'YourFirstName'` → **Your first name**
   - `'YourLastName'` → **Your last name**
   - `'CEO'` → **Your title** (optional, or leave as is)

### Step 2: Run in Supabase

1. Go to [Supabase Dashboard](https://app.supabase.com)
2. Select your **SaaS Admin** project (`jahhqcypxjkxwrfzpyxd`)
3. Click **SQL Editor** in the left sidebar
4. Click **New Query**
5. **Copy and paste** the entire SQL script (with your values)
6. Click **RUN** (or press `Ctrl+Enter`)

### Step 3: Verify

You should see a result showing your admin record with:
- ✅ Your email
- ✅ Your name
- ✅ Role: `super_admin`
- ✅ `is_active: true`

### Step 4: Sign In!

Go to: **http://localhost:3000/login**

Enter:
- **Email**: The email you used
- **Password**: The password you set in Supabase Auth

---

## 📋 Method 2: Table Editor (Visual - 1 minute)

### Step 1: Open Table Editor

1. Go to [Supabase Dashboard](https://app.supabase.com)
2. Select your **SaaS Admin** project
3. Click **Table Editor** in the left sidebar

### Step 2: Find the Table

1. Look for **`system_admin_users`** in the table list
2. Click on it to open

### Step 3: Insert Row

1. Click the **Insert Row** button (or `+` icon at the top)
2. Fill in these fields:

| Field | Value | Required? |
|-------|-------|-----------|
| `email` | **Your email** (from Supabase Auth) | ✅ Yes |
| `first_name` | Your first name | ✅ Yes |
| `last_name` | Your last name | ✅ Yes |
| `role` | `super_admin` | ✅ Yes |
| `title` | Your title (e.g., "CEO") | ❌ Optional |
| `is_active` | ✅ **Check this box** | ✅ Yes |
| `auth_provider` | Type: `email` | ✅ Yes |
| `mfa_enabled` | ❌ Leave unchecked | ❌ No |

3. Click **Save** (or press `Ctrl+S`)

### Step 4: Verify

- ✅ The row appears in the table
- ✅ `is_active` shows as `true`
- ✅ `email` matches your Auth user email

### Step 5: Sign In!

Go to: **http://localhost:3000/login**

---

## 🎯 Quick Checklist

After completing either method, verify:

- [ ] Admin record exists in `system_admin_users` table
- [ ] `email` matches your Supabase Auth user email
- [ ] `is_active` is `true`
- [ ] `role` is `super_admin` (or your chosen role)
- [ ] Can sign in at http://localhost:3000/login

---

## 🐛 Troubleshooting

### "Invalid login credentials"
- ✅ Email and password are correct
- ✅ Email matches exactly (case-sensitive)
- ✅ User exists in Supabase Auth → Authentication → Users

### "Unauthorized" after login
- ✅ Admin record exists in `system_admin_users`
- ✅ `is_active = true`
- ✅ Email matches Auth user email exactly

### Can't find `system_admin_users` table
- ❌ Database schema not deployed
- **Solution**: Run migrations first (should already be done)

### SQL Error: "duplicate key value"
- ✅ The record already exists
- ✅ You can update it or use the existing one
- ✅ Just sign in - it should work!

---

## ✅ Success!

Once you can sign in, you'll see:
- 🏠 Dashboard home
- 👥 Tenants management
- 💰 Billing dashboard
- 📊 Analytics
- ⚙️ Settings

**Happy testing!** 🎉

