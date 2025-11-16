# ✅ Quick Setup After Creating Auth User

You've created a user in Supabase Auth Dashboard. Now you need to create the admin record.

---

## 🚀 Option 1: Run the Script (Easiest)

Open your terminal and run:

```bash
node scripts/link-auth-user-to-admin.js
```

**What it will ask:**
1. **Email** - The email you used in Supabase Auth
2. **First name** - Your first name
3. **Last name** - Your last name
4. **Role** - Choose `1` for `super_admin` (full access)
5. **Title** - Optional (e.g., "CEO", "CTO")

**That's it!** Then you can sign in.

---

## 📋 Option 2: Manual Setup in Supabase Dashboard

### Step 1: Open Table Editor

1. Go to [Supabase Dashboard](https://app.supabase.com)
2. Select your **SaaS Admin** project
3. Click **Table Editor** in the left sidebar

### Step 2: Find the Table

1. Look for **`system_admin_users`** table
2. Click on it to open

### Step 3: Insert Row

1. Click **Insert Row** button (or the `+` icon)
2. Fill in these fields:

| Field | Value | Notes |
|-------|-------|-------|
| `email` | `your-email@example.com` | **Must match** the email from Auth |
| `first_name` | `Your First Name` | Required |
| `last_name` | `Your Last Name` | Required |
| `role` | `super_admin` | Choose: `super_admin`, `admin`, `support`, `finance`, or `readonly` |
| `is_active` | `true` | Check this box |
| `auth_provider` | `email` | Type: `email` |
| `mfa_enabled` | `false` | Uncheck or leave false |
| `title` | `CEO` (optional) | Optional field |

3. Click **Save**

### Step 4: Verify

- ✅ The row should appear in the table
- ✅ `is_active` should be `true`
- ✅ `email` should match your Auth user email

---

## ✅ Test Login

After completing either option:

1. Go to: **http://localhost:3000/login**
2. Enter your **email** and **password** (the one you set in Supabase Auth)
3. Click **Sign in**
4. You should be redirected to the dashboard!

---

## 🐛 Troubleshooting

### "Invalid login credentials"
- Double-check your email and password
- Make sure the email matches exactly (case-sensitive)

### "Unauthorized" after login
- The `system_admin_users` record might be missing
- Check that `is_active = true`
- Verify the email matches your Auth user email

### Can't find `system_admin_users` table
- The database schema hasn't been deployed
- Run migrations first

---

## 🎯 That's It!

Once you've created the admin record, you're ready to use the application!

