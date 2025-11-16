# 🔐 How to Create Your First Admin User

The SaaS Admin application uses **Supabase Auth** for authentication. You need to create an admin user before you can log in.

---

## 🚀 Method 1: Automated Script (Recommended)

### Step 1: Run the Script

```bash
node scripts/create-admin-user.js
```

### Step 2: Follow the Prompts

The script will ask you for:
- **Email address** - Your admin email (e.g., `admin@truevow.law`)
- **Password** - Must be at least 6 characters
- **First name** - Your first name
- **Last name** - Your last name
- **Role** - Choose from:
  - `super_admin` - Full platform access (recommended for first user)
  - `admin` - Most administrative tasks
  - `support` - Customer support tasks
  - `finance` - Billing & invoicing
  - `readonly` - View-only access
- **Title** - Optional (e.g., "CEO", "CTO")

### Step 3: Sign In

After the script completes, you can sign in at:
```
http://localhost:3000/login
```

---

## 📋 Method 2: Via Supabase Dashboard

### Step 1: Open Supabase Dashboard

1. Go to [Supabase Dashboard](https://app.supabase.com)
2. Select your **SaaS Admin** project (`jahhqcypxjkxwrfzpyxd`)

### Step 2: Create User in Auth

1. Navigate to **Authentication** → **Users**
2. Click **Add User** → **Create New User**
3. Fill in:
   - **Email**: Your admin email
   - **Password**: Your password (min 6 characters)
   - **Auto Confirm User**: ✅ Check this box
4. Click **Create User**

### Step 3: Create Admin Record

1. Navigate to **Table Editor** → **system_admin_users**
2. Click **Insert Row**
3. Fill in:
   - **email**: Same email as above
   - **first_name**: Your first name
   - **last_name**: Your last name
   - **role**: `super_admin` (or your preferred role)
   - **is_active**: `true`
   - **auth_provider**: `email`
   - **mfa_enabled**: `false`
4. Click **Save**

### Step 4: Sign In

Go to `http://localhost:3000/login` and sign in with your credentials.

---

## 🔧 Method 3: Using SQL (Advanced)

If you prefer SQL, you can run this in Supabase SQL Editor:

```sql
-- Step 1: Create user in auth (replace values)
DO $$
DECLARE
  new_user_id UUID;
BEGIN
  -- Create user in auth.users
  INSERT INTO auth.users (
    instance_id,
    id,
    aud,
    role,
    email,
    encrypted_password,
    email_confirmed_at,
    created_at,
    updated_at,
    raw_app_meta_data,
    raw_user_meta_data,
    is_super_admin,
    confirmation_token,
    recovery_token
  ) VALUES (
    '00000000-0000-0000-0000-000000000000',
    gen_random_uuid(),
    'authenticated',
    'authenticated',
    'admin@truevow.law',  -- CHANGE THIS
    crypt('YourPassword123!', gen_salt('bf')),  -- CHANGE THIS
    NOW(),
    NOW(),
    NOW(),
    '{"provider": "email", "providers": ["email"]}',
    '{"first_name": "Admin", "last_name": "User"}',
    false,
    '',
    ''
  )
  RETURNING id INTO new_user_id;

  -- Step 2: Create admin record
  INSERT INTO system_admin_users (
    email,
    first_name,
    last_name,
    role,
    is_active,
    auth_provider,
    mfa_enabled
  ) VALUES (
    'admin@truevow.law',  -- CHANGE THIS
    'Admin',
    'User',
    'super_admin',
    true,
    'email',
    false
  );

  RAISE NOTICE 'User created with ID: %', new_user_id;
END $$;
```

**Note:** This method is more complex and requires understanding of Supabase's auth schema. Use Method 1 or 2 instead.

---

## ✅ Verification

After creating your user, verify it works:

1. **Check Auth User**:
   - Supabase Dashboard → Authentication → Users
   - Your email should appear in the list

2. **Check Admin Record**:
   - Supabase Dashboard → Table Editor → system_admin_users
   - Your email should appear with `is_active = true`

3. **Test Login**:
   - Go to `http://localhost:3000/login`
   - Enter your email and password
   - You should be redirected to `/dashboard`

---

## 🐛 Troubleshooting

### "User already registered"
- The email is already in Supabase Auth
- **Solution**: Use a different email, or reset the password in Supabase Dashboard

### "Invalid login credentials"
- Wrong email or password
- **Solution**: Double-check your credentials, or reset password in Supabase Dashboard

### "Unauthorized" after login
- User exists in Auth but not in `system_admin_users` table
- **Solution**: Create the admin record manually (Method 2, Step 3)

### Can't find `system_admin_users` table
- Database schema not deployed
- **Solution**: Run the migration scripts first:
  ```bash
  # Check if migrations have been run
  # If not, deploy the schema
  ```

---

## 🔒 Security Notes

1. **First User**: Should be `super_admin` role
2. **Password**: Use a strong password (min 12 characters recommended)
3. **Service Role Key**: Never expose `ADMIN_SUPABASE_SERVICE_KEY` in client-side code
4. **MFA**: Consider enabling MFA for production (currently disabled for testing)

---

## 📝 Default Test Credentials (Development Only)

For local development, you can use:
- **Email**: `admin@truevow.law`
- **Password**: `Admin123!` (or your chosen password)

**⚠️ WARNING**: Change these in production!

---

## 🎯 Next Steps

After creating your admin user:

1. ✅ Sign in at `http://localhost:3000/login`
2. ✅ Explore the dashboard
3. ✅ Create your first tenant
4. ✅ Test all features

---

**Need Help?** Check the main documentation or create an issue.

