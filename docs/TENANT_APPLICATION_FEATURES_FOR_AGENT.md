# 🏢 Tenant Application Features - For Tenant Cursor Agent

**Date:** 2025-01-19  
**Purpose:** Document features that belong in the Tenant Application (not SaaS Admin) for the tenant cursor agent to implement

---

## 📋 Overview

These features are **tenant-facing** and should be built in the **Tenant Application** repository, not the SaaS Admin. The SaaS Admin manages these features at the platform level, but the actual user-facing interfaces live in the Tenant App.

---

## 🎯 Features to Build in Tenant Application

### **1. Tenant-Facing Dashboard** ⏳

**Location:** Tenant App - Main dashboard route (e.g., `/dashboard` or `/`)

**Purpose:** Provide law firm users with their own dashboard showing:
- Firm overview and key metrics
- Current plan and usage
- Recent activity (calls, leads, bookings)
- Quick actions

**Required:**
- Separate route/domain for tenant access (e.g., `/tenant` or subdomain)
- Tenant authentication (separate from admin auth)
- Dashboard showing:
  - Firm overview
  - Current plan and usage
  - Recent activity
  - Quick actions

**Database Tables (SaaS Admin):**
- `core_tenants` - Firm identity
- `subscription_tenants` - Current subscription
- `usage_metrics` - Usage data

**API Endpoints Needed:**
- `GET /api/v1/tenant/dashboard` - Fetch dashboard data
- `GET /api/v1/tenant/usage` - Fetch usage metrics
- `GET /api/v1/tenant/subscription` - Fetch subscription details

**Status:** ⏳ Not implemented

---

### **2. Tenant Can Upgrade/Downgrade** ⏳

**Location:** Tenant App - Settings or Billing page

**Purpose:** Allow law firm users to change their subscription plan themselves

**Required:**
- Plan comparison page showing:
  - Current plan
  - Available plans (Free, Basic, Pro, Enterprise)
  - Feature comparison matrix
  - Pricing information
- Upgrade/downgrade buttons
- Stripe checkout integration for upgrades
- Proration handling
- Immediate feature unlock on upgrade
- Grace period on downgrade

**Database Tables (SaaS Admin):**
- `subscription_plans` - Available plans
- `subscription_tenants` - Current subscription
- `billing_invoices` - Invoice history

**API Endpoints Needed:**
- `GET /api/v1/tenant/plans` - Fetch available plans
- `POST /api/v1/tenant/subscription/upgrade` - Upgrade subscription
- `POST /api/v1/tenant/subscription/downgrade` - Downgrade subscription
- `POST /api/v1/tenant/subscription/checkout` - Create Stripe checkout session

**Integration Points:**
- SaaS Admin API: `POST /api/v1/billing/stripe/create-subscription`
- SaaS Admin API: `PATCH /api/v1/tenants/[tenant_id]` - Update subscription

**Status:** ⏳ Not implemented

---

### **3. Tenant Can View Usage** ⏳

**Location:** Tenant App - Usage or Analytics page

**Purpose:** Show law firm users their current usage and limits

**Required:**
- Usage dashboard for tenant showing:
  - Current month usage (calls, bookings, storage, etc.)
  - Usage history charts
  - Limit indicators
  - Usage breakdown by type
- Visual progress bars
- Alerts when approaching limits
- Usage trends over time

**Database Tables (SaaS Admin):**
- `usage_metrics` - Usage data
- `subscription_plans` - Plan limits

**API Endpoints Needed:**
- `GET /api/v1/tenant/usage` - Fetch usage metrics
- `GET /api/v1/tenant/usage/limits` - Fetch usage limits
- `GET /api/v1/tenant/usage/history` - Fetch usage history

**Integration Points:**
- SaaS Admin API: `GET /api/v1/tenants/[tenant_id]/usage-limits`

**Status:** ⏳ Not implemented

---

### **4. Tenant Can Manage Users** ⏳

**Location:** Tenant App - Settings → Users or Team page

**Purpose:** Allow law firm admins to manage their own team members

**Required:**
- User list for tenant showing:
  - Name, email, role
  - Status (active/inactive)
  - Last login
- Add user functionality:
  - Invite user via email
  - Set role (owner, admin, attorney, paralegal, staff, readonly)
- Edit user:
  - Update name, email, role
  - Activate/deactivate
- Remove user:
  - Deactivate user
  - Transfer ownership if removing owner

**Database Tables (SaaS Admin):**
- `core_users` (or `tenant_users`) - User records
- `system_audit_log` - Audit trail

**API Endpoints Needed:**
- `GET /api/v1/tenant/users` - Fetch tenant users
- `POST /api/v1/tenant/users` - Create/invite user
- `PATCH /api/v1/tenant/users/[user_id]` - Update user
- `DELETE /api/v1/tenant/users/[user_id]` - Deactivate user

**Integration Points:**
- SaaS Admin API: `GET /api/v1/tenants/[tenant_id]/users`
- SaaS Admin API: `POST /api/v1/tenants/[tenant_id]/users`
- SaaS Admin API: `PATCH /api/v1/tenants/[tenant_id]/users/[user_id]`

**Status:** ⏳ Not implemented

---

## 🔗 Integration with SaaS Admin

All tenant-facing features should read data from the **SaaS Admin database** via API endpoints. The Tenant App should:

1. **Authenticate** using tenant-specific credentials
2. **Read** configuration from SaaS Admin (plan, limits, modules)
3. **Write** usage events back to SaaS Admin (for billing/analytics)
4. **Request** subscription changes via SaaS Admin API

---

## 📝 Implementation Notes

### **Authentication:**
- Tenant App should have its own authentication system
- Users authenticate as law firm staff (not TrueVow admins)
- Each tenant has isolated user accounts

### **Data Access:**
- Tenant App can only access data for its own `tenant_id`
- SaaS Admin enforces this via API authentication and filtering
- No cross-tenant data access

### **API Communication:**
- Tenant App → SaaS Admin API (read config, write usage)
- SaaS Admin → Tenant App (provisioning, webhooks)

---

## ✅ Checklist for Tenant Agent

- [ ] Build tenant-facing dashboard
- [ ] Implement plan upgrade/downgrade UI
- [ ] Create usage viewing interface
- [ ] Build user management UI
- [ ] Set up tenant authentication
- [ ] Integrate with SaaS Admin APIs
- [ ] Add Stripe checkout for upgrades
- [ ] Implement usage tracking and reporting

---

**Last Updated:** 2025-01-19  
**Status:** Ready for Tenant Application Agent Implementation

