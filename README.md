# 🎛️ TrueVow Phase 2: SaaS Administration

**Project:** Admin Dashboard & Tenant Management  
**Database:** TrueVow-Saas-Admin (Centralized)  
**Created:** November 7, 2025

---

## 🚨 **BREAKING CHANGES ALERT**

**Date:** 2025-01-19  
**Priority:** ⚠️ **HIGH**

### **Table Name Standardization**

The SaaS Admin database has standardized table names. **All SaaS Admin code has been updated.**

**Tenant App Agent:** See `docs/BREAKING_CHANGES_TENANT_APP.md` for required updates.

**Quick Summary:**
- `subscription_tenants` → `pricing_subscriptions`
- `subscription_plans` → `pricing_tiers`
- `tenant_accounts` → `core_tenants`
- `notifications` → `system_notifications`

**Status:** ✅ SaaS Admin Updated | ⚠️ Tenant App Action Required

---

## 📋 Overview

This is the **centralized SaaS administration platform** for TrueVow - where you manage:
- ✅ Tenant accounts (law firms)
- ✅ Subscriptions & billing
- ✅ Module access control
- ✅ Usage monitoring
- ✅ System health

**This is NOT customer-facing** - this is TrueVow internal staff use only.

---

## 🏗️ Architecture

### **3-Database System:**

```
┌─────────────────────────────────────────────────────────┐
│                                                         │
│  Database 1: TrueVow-Marketing-Website                 │
│  • Public website content                              │
│  • Blog posts & media                                  │
│  • Lead capture forms                                  │
│  • ONE centralized database                            │
│                                                         │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  Database 2: TrueVow-Tenant-App-{firm-slug}            │
│  • Per-tenant operational data                         │
│  • Intake calls, cases, contacts                       │
│  • ONE database per law firm                           │
│  • Complete data isolation                             │
│                                                         │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  Database 3: TrueVow-Saas-Admin  ◄── YOU ARE HERE     │
│  • Tenant management                                   │
│  • Billing & subscriptions                             │
│  • Usage metrics                                       │
│  • ONE centralized admin database                      │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

---

## 📦 What's Inside

```
2025-TrueVow-Phase2-SaaS-Administration/
├── supabase/
│   └── migrations/
│       └── 003_saas_admin_schema.sql    ← Database schema (17 tables + 2 views)
│
├── scripts/
│   └── deploy-saas-admin-schema.js      ← Automated deployment
│
├── lib/
│   └── supabaseClient.ts                ← Database connection
│
├── docs/
│   ├── SAAS_ADMIN_IMPLEMENTATION_GUIDE.md
│   └── ADMIN_DASHBOARD_TOGGLE_REFERENCE.md
│
├── pages/                                ← (To be built: Admin dashboard UI)
│   ├── api/
│   ├── tenants/
│   ├── billing/
│   └── analytics/
│
├── components/                           ← (To be built: React components)
│   ├── admin/
│   ├── charts/
│   └── forms/
│
├── package.json
├── .env.local.TEMPLATE
└── README.md                             ← You are here
```

---

## 🚀 Quick Start

### **Step 1: Deploy Database Schema**

**Option A: Automated (Recommended)**
```bash
# Install dependencies
npm install

# Run deployment script
node scripts/deploy-saas-admin-schema.js

# When prompted, enter:
# - Admin Database URL (from Supabase)
# - Service Role Key (from Supabase)
```

**Option B: Manual**
1. Open Supabase Dashboard → SQL Editor
2. Copy contents of `supabase/migrations/003_saas_admin_schema.sql`
3. Paste and click RUN
4. Wait 10-15 seconds

### **Step 2: Configure Environment**

```bash
# Copy template
cp .env.local.TEMPLATE .env.local

# Edit .env.local and add your credentials:
ADMIN_SUPABASE_URL=https://your-project.supabase.co
ADMIN_SUPABASE_ANON_KEY=your-anon-key
ADMIN_SUPABASE_SERVICE_KEY=your-service-role-key
```

### **Step 3: Build Admin Dashboard**

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Open http://localhost:3000
```

---

## 📊 Database Schema Summary

### **17 Tables:**

**Tenant Management (3 tables)**
- `tenant_accounts` - Master registry of law firms
- `tenant_users` - Staff & attorneys at each firm
- `tenant_settings` - Firm-specific configuration

**Subscription Management (2 tables)**
- `subscription_plans` - Product catalog (Free Trial, Basic, Pro, Enterprise)
- `subscription_tenants` - Active subscriptions

**Billing & Payments (2 tables)**
- `billing_invoices` - Customer invoices
- `billing_payments` - Payment transactions

**Usage Metering (1 table)**
- `usage_metrics` - Daily consumption tracking

**System Administration (4 tables)**
- `system_admin_users` - TrueVow staff
- `system_audit_log` - Compliance audit trail
- `system_feature_flags` - Gradual rollout control
- `system_health_checks` - Uptime monitoring

**Reporting Views (2 views)**
- `view_tenant_overview` - Complete tenant snapshot
- `view_revenue_metrics` - MRR analytics

---

## 🎯 Key Features

### **Tenant Status Control**

Toggle account status:
- `onboarding` → Setting up account
- `trial` → 14-day free trial
- `active` → Paying customer
- `suspended` → Payment failed
- `cancelled` → Service terminated

### **Module Access Control**

Enable/disable features per tenant:
- `module_intake_enabled` - Intake module (all plans)
- `module_draft_enabled` - Draft module (Pro+)
- `module_settle_enabled` - Settle module (Enterprise)
- `module_connect_enabled` - Connect module (Enterprise)
- `module_verify_enabled` - Verify module (Enterprise)

### **Usage Limits**

Track and enforce:
- Monthly intake calls
- Active users
- Storage (GB)
- API requests

### **Feature Flags**

Gradual rollout control:
- Enable features for specific tenants
- Enable features for specific tiers
- Enable features globally
- Percentage-based rollouts

---

## 🔐 Security

### **Access Levels:**

1. **Super Admin** - Full platform access (CEO, CTO)
2. **Admin** - Most administrative tasks (Senior Engineers)
3. **Support** - Customer support tasks (Support Team)
4. **Finance** - Billing & invoicing (Billing Department)
5. **Readonly** - View-only access (Auditors, Investors)

### **Row Level Security (RLS)**

Enabled on all core tables with policies:
- System admins can access everything
- Tenants can only see their own data (for future tenant-facing views)

---

## 📚 Documentation

- **Implementation Guide:** `docs/SAAS_ADMIN_IMPLEMENTATION_GUIDE.md`
- **Toggle Reference:** `docs/ADMIN_DASHBOARD_TOGGLE_REFERENCE.md`
- **Database Schema:** `supabase/migrations/003_saas_admin_schema.sql`

---

## 🛠️ Technology Stack

- **Frontend:** Next.js 14 (React 18)
- **Backend:** Next.js API Routes
- **Database:** Supabase (PostgreSQL)
- **Authentication:** Supabase Auth
- **Billing:** Stripe
- **UI Framework:** Tailwind CSS + shadcn/ui
- **Charts:** Recharts
- **State Management:** React Query

---

## 📈 Roadmap

### **Phase 2.1: Admin Dashboard (Current)**
- ✅ Database schema deployed
- ⏳ Build tenant management UI
- ⏳ Build billing dashboard
- ⏳ Build usage analytics
- ⏳ Integrate Stripe

### **Phase 2.2: Automation**
- ⏳ Automated billing cycles
- ⏳ Usage limit enforcement
- ⏳ Trial expiration notifications
- ⏳ Dunning workflows

### **Phase 2.3: Self-Service**
- ⏳ Tenant-facing dashboard
- ⏳ Tenant can upgrade/downgrade
- ⏳ Tenant can view usage
- ⏳ Tenant can manage users

---

## 🤝 Contributing

This is a private TrueVow internal project. Contact:
- **Yasha Ullah Khan** - yasha@truevow.law

---

## 📄 License

Proprietary - TrueVow Global Technologies FZ-LLC  
All Rights Reserved © 2025

---

**Last Updated:** November 7, 2025  
**Version:** 1.0.0  
**Status:** In Development 🚧

