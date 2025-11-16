-- =====================================================
-- Create Admin Record for SaaS Admin Dashboard
-- =====================================================
-- 
-- INSTRUCTIONS:
-- 1. Replace the values below with your actual information
-- 2. Copy this entire script
-- 3. Go to Supabase Dashboard → SQL Editor
-- 4. Paste and click RUN
-- 5. Sign in at http://localhost:3000/login
--
-- =====================================================

-- Replace these values with your information:
-- - 'your-email@example.com' → Your email from Supabase Auth
-- - 'YourFirstName' → Your first name
-- - 'YourLastName' → Your last name
-- - 'super_admin' → Role (or 'admin', 'support', 'finance', 'readonly')
-- - 'CEO' → Your title (optional, can be NULL)

INSERT INTO system_admin_users (
    email,
    first_name,
    last_name,
    role,
    title,
    is_active,
    auth_provider,
    mfa_enabled
) VALUES (
    'your-email@example.com',  -- ⚠️ CHANGE THIS to your email
    'YourFirstName',            -- ⚠️ CHANGE THIS
    'YourLastName',             -- ⚠️ CHANGE THIS
    'super_admin',              -- ⚠️ Can be: super_admin, admin, support, finance, readonly
    'CEO',                      -- ⚠️ Optional, can be NULL
    true,
    'email',
    false
)
ON CONFLICT (email) 
DO UPDATE SET
    first_name = EXCLUDED.first_name,
    last_name = EXCLUDED.last_name,
    role = EXCLUDED.role,
    title = EXCLUDED.title,
    is_active = EXCLUDED.is_active,
    updated_at = NOW();

-- Verify the record was created
SELECT 
    admin_id,
    email,
    first_name,
    last_name,
    role,
    is_active,
    created_at
FROM system_admin_users
WHERE email = 'your-email@example.com';  -- ⚠️ CHANGE THIS to your email

