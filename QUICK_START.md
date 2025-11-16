# 🚀 Quick Start Guide - SaaS Admin Application

**Get the application running in 5 minutes!**

---

## Prerequisites

- Node.js 18+ installed
- npm or yarn package manager
- Supabase account with SaaS Admin database set up
- Environment variables configured

---

## Step 1: Install Dependencies

```bash
npm install
```

This will install all required packages:
- Next.js 14
- React 18
- Supabase client
- React Query
- Tailwind CSS
- And all other dependencies

---

## Step 2: Configure Environment Variables

Create a `.env.local` file in the root directory:

```bash
# Supabase Admin Database
ADMIN_SUPABASE_URL=https://your-project-id.supabase.co
ADMIN_SUPABASE_ANON_KEY=your-anon-key-here
ADMIN_SUPABASE_SERVICE_KEY=your-service-role-key-here

# Optional: For API routes that need service role
NEXT_PUBLIC_ADMIN_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_ADMIN_SUPABASE_ANON_KEY=your-anon-key-here
```

**Where to find these values:**
1. Go to your Supabase project dashboard
2. Click on "Settings" → "API"
3. Copy:
   - **Project URL** → `ADMIN_SUPABASE_URL`
   - **anon/public key** → `ADMIN_SUPABASE_ANON_KEY`
   - **service_role key** → `ADMIN_SUPABASE_SERVICE_KEY` (keep this secret!)

---

## Step 3: Verify Database Schema

Make sure your Supabase database has the required tables:

- `core_tenants`
- `subscriptions`
- `pricing_tiers`
- `invoices`
- `payment_transactions`
- `usage_events`

If you haven't run the migrations yet, see `docs/SAAS_ADMIN_IMPLEMENTATION_GUIDE.md` for schema setup.

---

## Step 4: Create Admin User

You need at least one admin user in Supabase Auth:

1. Go to Supabase Dashboard → Authentication → Users
2. Click "Add User" → "Create new user"
3. Enter email and password
4. This user will be able to log into the admin dashboard

**Or use SQL:**
```sql
-- Create admin user via Supabase Auth (use Supabase Dashboard instead)
-- Or use the Supabase Auth API
```

---

## Step 5: Run Development Server

```bash
npm run dev
```

The application will start on **http://localhost:3000**

---

## Step 6: Access the Application

1. Open http://localhost:3000
2. You'll be redirected to `/login`
3. Sign in with your admin user credentials
4. You'll be redirected to `/dashboard`

---

## Step 7: Test the Application

### Test Authentication
- ✅ Login with valid credentials
- ✅ Try accessing `/dashboard` without logging in (should redirect)
- ✅ Sign out functionality

### Test Tenant Management
- ✅ View tenants list (`/dashboard/tenants`)
- ✅ View tenant detail (`/dashboard/tenants/[id]`)
- ✅ Create new tenant (`/dashboard/tenants/new`)
- ✅ Change tenant status (using toggle)
- ✅ Toggle module access

### Test Other Pages
- ✅ Dashboard home (stats overview)
- ✅ Billing dashboard
- ✅ Analytics dashboard
- ✅ Settings page

---

## Troubleshooting

### Error: "Missing ADMIN_SUPABASE_URL"
- Make sure `.env.local` exists in the root directory
- Check that variable names match exactly (case-sensitive)
- Restart the dev server after changing `.env.local`

### Error: "Unauthorized" or "Invalid API key"
- Verify your Supabase credentials are correct
- Make sure you're using the **anon key** (not service role) for client-side
- Check that your Supabase project is active

### Error: "Table does not exist"
- Run the database migrations from `supabase/migrations/`
- Check that you're connected to the correct database
- Verify table names match the schema (e.g., `core_tenants` not `tenants`)

### Error: "Cannot find module"
- Run `npm install` again
- Delete `node_modules` and `.next` folders, then reinstall:
  ```bash
  rm -rf node_modules .next
  npm install
  ```

### Port 3000 already in use
- Use a different port:
  ```bash
  PORT=3001 npm run dev
  ```
- Or kill the process using port 3000

---

## Production Deployment

### Build for Production

```bash
npm run build
```

### Start Production Server

```bash
npm start
```

### Environment Variables for Production

Make sure to set environment variables in your hosting platform:
- Vercel: Project Settings → Environment Variables
- Netlify: Site Settings → Environment Variables
- Other platforms: Check their documentation

**Important:** Never commit `.env.local` to git!

---

## Available Scripts

```bash
# Development
npm run dev          # Start dev server

# Production
npm run build        # Build for production
npm start            # Start production server

# Database
npm run deploy-schema    # Deploy database schema
npm run inspect-schema   # Inspect database schema
npm run test-connection  # Test database connection

# Linting
npm run lint         # Run ESLint
```

---

## Project Structure

```
app/
├── (auth)/          # Authentication pages
├── (dashboard)/     # Dashboard pages (protected)
├── api/             # API routes
└── layout.tsx       # Root layout

components/
├── admin/           # Admin components (toggles, forms)
├── layout/          # Layout components (sidebar, header)
└── ui/              # Reusable UI components

lib/
├── supabaseClient.ts    # Supabase client
├── auth.ts              # Auth utilities
├── queries/             # React Query hooks
└── utils/               # Utility functions
```

---

## Next Steps

1. **Customize the UI:** Modify Tailwind classes in components
2. **Add Features:** See `docs/SAAS_ADMIN_APPLICATION_BUILD_STATUS.md` for enhancement ideas
3. **Set up Monitoring:** Add error tracking (Sentry, etc.)
4. **Add Tests:** Set up Jest/React Testing Library
5. **Deploy:** Deploy to Vercel, Netlify, or your preferred platform

---

## Support

For issues or questions:
- Check `docs/SAAS_ADMIN_APPLICATION_BUILD_STATUS.md` for feature documentation
- Check `docs/SAAS_ADMIN_IMPLEMENTATION_GUIDE.md` for architecture details
- Review Supabase documentation for database/auth issues

---

**Happy coding! 🎉**

