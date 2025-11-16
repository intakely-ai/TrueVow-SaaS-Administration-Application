# Environment Variables Setup Guide

## Current Status

Your `.env.local` file currently has variables for the **Marketing Database**, but the **SaaS Admin Application** needs different variables.

## Required Variables for SaaS Admin

Add these three variables to your `.env.local` file:

```bash
# SaaS Admin Database (Required)
ADMIN_SUPABASE_URL=https://jahhqcypxjkxwrfzpyxd.supabase.co
ADMIN_SUPABASE_ANON_KEY=your-anon-key-here
ADMIN_SUPABASE_SERVICE_KEY=your-service-role-key-here
```

## How to Get These Values

1. **Go to Supabase Dashboard**
   - https://supabase.com/dashboard
   - Select your **SaaS Admin** project (project ID: `jahhqcypxjkxwrfzpyxd`)

2. **Get the URL and Keys**
   - Go to **Settings** → **API**
   - Copy:
     - **Project URL** → `ADMIN_SUPABASE_URL`
     - **anon/public key** → `ADMIN_SUPABASE_ANON_KEY`
     - **service_role key** → `ADMIN_SUPABASE_SERVICE_KEY`

3. **Add to .env.local**
   - Open `.env.local` in the root directory
   - Add the three variables above
   - Save the file

## Verify Configuration

After adding the variables, run:

```bash
node scripts/verify-env.js
```

You should see:
```
✅ All required environment variables are configured!
```

## Important Notes

- **Keep these keys secret** - Never commit `.env.local` to git
- **Different databases**: Marketing DB and SaaS Admin DB are separate
- **Service Role Key**: This is sensitive - only use server-side
- **Anon Key**: Safe for client-side use (respects RLS policies)

## Your .env.local Should Look Like:

```bash
# Marketing Database (existing)
MARKETING_DATABASE_URL=postgresql://...
NEXT_PUBLIC_SUPABASE_URL=https://napwpkagxzqf...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_SECRET=...

# SaaS Admin Database (ADD THESE)
ADMIN_SUPABASE_URL=https://jahhqcypxjkxwrfzpyxd.supabase.co
ADMIN_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
ADMIN_SUPABASE_SERVICE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

## After Setup

Once configured, you can:
1. Run `npm run dev` to start the application
2. Test the connection with `node scripts/test-connection.js`
3. Access the app at http://localhost:3000

