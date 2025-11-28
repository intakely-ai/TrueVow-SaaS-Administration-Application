# 📋 Remaining Tasks from Documented Phases

**Date:** 2025-01-19  
**Status:** Comprehensive audit of documented but unimplemented features

---

## 🎯 Phase 2.1: Admin Dashboard (Mostly Complete)

### ✅ **Completed:**
- ✅ Database schema deployed
- ✅ Tenant management UI (list, detail, create, edit)
- ✅ Billing dashboard (invoices, payments, subscriptions)
- ✅ Usage analytics (calls, leads, drafts)
- ✅ Stripe integration (webhooks, subscription creation)
- ✅ Calendar/Appointments integration
- ✅ Settings pages (profile, integrations, compliance, security)
- ✅ Analytics Reports (custom reports, exports)
- ✅ Timesheet tracking
- ✅ CRM integration (FastAPI service)

### ⏳ **Remaining from Phase 2.1:**

#### **1. Module Access Control UI**
- **Location:** Should be in tenant detail page or dedicated modules page
- **Documented in:** `docs/ADMIN_DASHBOARD_TOGGLE_REFERENCE.md` Section 2
- **Required:**
  - Toggle switches for each module (Intake, Draft, Settle, Connect, Verify)
  - Show module status (enabled/disabled) with plan requirements
  - Allow manual override for custom plans
  - Display usage limits per module
- **Tables:** `subscription_plans`, `subscription_tenants`, `tenant_settings`
- **Status:** ⏳ Not implemented

#### **2. Usage Limits Management UI**
- **Location:** Tenant detail page or dedicated usage page
- **Documented in:** `docs/ADMIN_DASHBOARD_TOGGLE_REFERENCE.md` Section 3
- **Required:**
  - Display current usage vs limits (calls, users, storage, API requests)
  - Progress bars for each metric
  - Override limits toggle (unlimited usage)
  - Edit limits functionality
  - Usage alerts when approaching limits
- **Tables:** `usage_metrics`, `subscription_plans`, `tenant_settings`
- **Status:** ⏳ Not implemented

#### **3. Feature Flags Management UI**
- **Location:** Settings or dedicated admin tools page
- **Documented in:** `docs/ADMIN_DASHBOARD_TOGGLE_REFERENCE.md` Section 4
- **Required:**
  - List all feature flags
  - Global enable/disable toggle
  - Percentage-based rollout control
  - Tier-based enablement (Free, Basic, Pro, Enterprise)
  - Tenant-specific enablement (add/remove tenants)
  - Rollout percentage slider
- **Tables:** `system_feature_flags`
- **Status:** ⏳ Not implemented

#### **4. Dashboard Home Page Enhancements**
- **Location:** `app/(dashboard)/page.tsx`
- **Documented in:** `docs/TrueVow-Complete-System-Documentation-Phase2.md` Section 5.1
- **Required:**
  - Real MRR/ARR calculations from `view_revenue_metrics`
  - Tenant growth chart (currently mocked)
  - Recent tenant activity feed
  - Churn risk alerts
  - Trial expiration warnings
  - Quick actions to key tenants
- **Tables:** `view_tenant_overview`, `view_revenue_metrics`, `usage_metrics`
- **Status:** ⏳ Partially implemented (needs real data)

#### **5. Leads & Pipeline Page**
- **Location:** `app/(dashboard)/leads/page.tsx`
- **Documented in:** `docs/TrueVow-Complete-System-Documentation-Phase2.md` Section 5.1
- **Required:**
  - Pipeline columns (New, Qualified, Negotiation, Won, Lost)
  - Lead cards with firm name, ARR estimate, contact info, notes
  - Convert lead to tenant functionality
  - When lead moved to "Won":
    - Create `core_tenants` record
    - Initialize `tenant_settings`, `tenant_compliance`, `tenant_integrations`
    - Create `subscription_tenants` record
- **Tables:** `leads`, `core_tenants`, `tenant_settings`, `tenant_compliance`, `tenant_integrations`, `subscription_tenants`
- **Status:** ⏳ Page exists but needs full implementation

#### **6. Settings → Voice & AI Tab**
- **Location:** `app/(dashboard)/settings/voice-ai/page.tsx` (to be created)
- **Documented in:** `docs/TrueVow-Complete-System-Documentation-Phase2.md` Section 5.1
- **Required:**
  - Voice selection (Benjamin, Carmelo)
  - VAD sensitivity settings
  - Voice pipeline parameters
  - **LLM Toggle** (must be disabled, non-interactive)
  - Tooltip: "LLM disabled for Bar compliance. TrueVow uses deterministic FSM only."
- **Tables:** `tenant_settings`, `tenant_compliance`
- **Status:** ⏳ Not implemented

#### **7. Settings → Notifications Tab**
- **Location:** `app/(dashboard)/settings/notifications/page.tsx` (to be created)
- **Documented in:** `docs/TrueVow-Complete-System-Documentation-Phase2.md` Section 5.1
- **Required:**
  - Email recipients for:
    - New lead alerts
    - Booking confirmations
    - System health alerts
  - SMS recipients configuration
  - Notification preferences per event type
- **Tables:** `tenant_notifications`
- **Status:** ⏳ Not implemented

#### **8. Settings → Billing & Plan Tab**
- **Location:** `app/(dashboard)/settings/billing/page.tsx` (to be created)
- **Documented in:** `docs/TrueVow-Complete-System-Documentation-Phase2.md` Section 5.1
- **Required:**
  - Current plan display
  - Usage meters (calls, minutes, bookings in current period)
  - Upgrade/downgrade controls
  - Payment method management
  - Billing address
- **Tables:** `subscription_tenants`, `subscription_plans`, `billing_invoices`, `billing_payments`
- **Status:** ⏳ Not implemented

#### **9. Contacts & Relationships Page**
- **Location:** `app/(dashboard)/contacts/page.tsx` (exists but needs enhancement)
- **Documented in:** `docs/TrueVow-Complete-System-Documentation-Phase2.md` Section 5.2.1
- **Required:**
  - Contacts Dashboard (overview metrics)
  - All Contacts table with:
    - Add Contact button
    - Hide fields, Filter, Sort, Row height controls
    - Search bar
    - Table columns: Contact (avatar), Phone, Company, Type, Status, Actions
  - Add New Contact modal with tabs:
    - Basic Info, Client Details, Address, Personal Info, Employment, Family/Spouse, Financial Info, Emergency Contact, Communication, Social Media, **Legal Info**
  - Legal Info tab fields:
    - bar_number, law_school, graduation_year, license_status, jurisdiction, years_of_experience, practice_areas, specialization
- **Tables:** `core_contacts` (or future `tenant_contacts`)
- **Status:** ⏳ Partially implemented

#### **10. Calendar Connections & Governance**
- **Location:** `app/(dashboard)/settings/integrations/page.tsx` (needs enhancement)
- **Documented in:** `docs/TrueVow-Complete-System-Documentation-Phase2.md` Section 5.2.3
- **Required:**
  - Calendar Connections tab:
    - Cards per provider (Google, Office 365, Cal.com)
    - Connection status, last synced time
    - Checkboxes for which calendars are connected
    - Actions: Sync, Settings, Add Calendar, Connect Calendar
  - Attorney Assignments tab:
    - Per-attorney row showing assigned calendars
    - Assign Calendar / Set Primary actions
  - Tool Configuration tab:
    - Cards for deterministic scheduling tools (FSM functions)
    - Sync + Configure Tool buttons
  - Sync Settings tab:
    - Global sync configuration (frequency, real-time sync, conflict resolution)
  - User Access tab:
    - Permission matrix per-user and per-role
- **Tables:** `tenant_calendar_connections`, `tenant_calendar_assignments`, `tenant_integrations`
- **Status:** ⏳ Partially implemented (basic connections exist)

---

## 🚀 Phase 2.2: Automation (Not Started)

### **1. Automated Billing Cycles**
- **Documented in:** `README.md` Phase 2.2
- **Required:**
  - Scheduled job to generate invoices at billing cycle start
  - Automatic Stripe invoice creation
  - Payment retry logic for failed payments
  - Billing cycle end date calculations
- **Tables:** `subscription_tenants`, `billing_invoices`, `billing_payments`
- **Status:** ⏳ Not implemented

### **2. Usage Limit Enforcement**
- **Documented in:** `README.md` Phase 2.2, `docs/ADMIN_DASHBOARD_TOGGLE_REFERENCE.md`
- **Required:**
  - Background job to check usage vs limits
  - Automatic blocking when limits exceeded
  - Grace period handling
  - Upgrade prompts when limits reached
  - Usage alerts (email/SMS) at 80%, 90%, 100%
- **Tables:** `usage_metrics`, `subscription_plans`, `system_notifications`
- **Status:** ⏳ Not implemented

### **3. Trial Expiration Notifications**
- **Documented in:** `README.md` Phase 2.2
- **Required:**
  - Scheduled job to check trial end dates
  - Email notifications:
    - 7 days before expiration
    - 3 days before expiration
    - 1 day before expiration
    - On expiration day
  - Automatic status change from `trial` to `suspended` if not converted
  - Conversion tracking
- **Tables:** `core_tenants`, `system_notifications`
- **Status:** ⏳ Not implemented

### **4. Dunning Workflows**
- **Documented in:** `README.md` Phase 2.2
- **Required:**
  - Payment failure detection (from Stripe webhooks)
  - Automatic retry schedule (Day 1, Day 3, Day 7, Day 14)
  - Email notifications for payment failures
  - Account suspension after final retry failure
  - Account reactivation on successful payment
  - Dunning workflow state tracking
- **Tables:** `billing_payments`, `core_tenants`, `system_notifications`
- **Status:** ⏳ Not implemented

---

## 👥 Phase 2.3: Self-Service (Not Started)

### **1. Tenant-Facing Dashboard**
- **Documented in:** `README.md` Phase 2.3
- **Required:**
  - Separate route/domain for tenant access (e.g., `/tenant` or subdomain)
  - Tenant authentication (separate from admin auth)
  - Dashboard showing:
    - Firm overview
    - Current plan and usage
    - Recent activity
    - Quick actions
- **Tables:** `core_tenants`, `subscription_tenants`, `usage_metrics`
- **Status:** ⏳ Not implemented

### **2. Tenant Can Upgrade/Downgrade**
- **Documented in:** `README.md` Phase 2.3
- **Required:**
  - Plan comparison page
  - Upgrade/downgrade buttons
  - Stripe checkout integration for upgrades
  - Proration handling
  - Immediate feature unlock on upgrade
  - Grace period on downgrade
- **Tables:** `subscription_plans`, `subscription_tenants`, `billing_invoices`
- **Status:** ⏳ Not implemented

### **3. Tenant Can View Usage**
- **Documented in:** `README.md` Phase 2.3
- **Required:**
  - Usage dashboard for tenant
  - Current month usage (calls, bookings, storage, etc.)
  - Usage history charts
  - Limit indicators
  - Usage breakdown by type
- **Tables:** `usage_metrics`, `subscription_plans`
- **Status:** ⏳ Not implemented

### **4. Tenant Can Manage Users**
- **Documented in:** `README.md` Phase 2.3
- **Required:**
  - User list for tenant
  - Add user functionality
  - Edit user (name, email, role)
  - Deactivate user
  - Role management (owner, admin, attorney, paralegal, staff, readonly)
  - Invite user via email
- **Tables:** `core_users` (or `tenant_users`)
- **Status:** ⏳ Not implemented

---

## 📧 Shared Inbox (60% Remaining)

### **Remaining Work:**

#### **1. Complete Email Integration**
- ⏳ Set up SendGrid Inbound Parse webhook
- ⏳ Implement actual SendGrid API calls (currently placeholder)
- ⏳ Email threading logic
- ⏳ Attachment handling

#### **2. Enhance UI**
- ⏳ Real-time updates (WebSocket or polling)
- ⏳ Rich text editor for replies
- ⏳ @mention autocomplete
- ⏳ Keyboard shortcuts
- ⏳ Search functionality

#### **3. Complete Channel Integrations**
- ⏳ SMS reply functionality
- ⏳ Chat reply functionality
- ⏳ Facebook reply functionality
- ⏳ Form response handling

#### **4. Notifications & Automation**
- ⏳ Real-time notifications (WebSocket)
- ⏳ Email notifications
- ⏳ Auto-assignment rules
- ⏳ SLA tracking and alerts

#### **5. Polish & Testing**
- ⏳ Mobile responsive design
- ⏳ Performance optimization
- ⏳ Error handling
- ⏳ Testing and bug fixes

---

## 🔧 Additional Components from Documentation

### **1. System Admin Users Management**
- **Location:** Settings or dedicated admin page
- **Documented in:** `docs/TrueVow-Complete-System-Documentation-Phase2.md` Section 4.3.2
- **Required:**
  - List all system admin users
  - Create admin user
  - Edit admin user (role, MFA status)
  - Deactivate admin user
  - Role management (super_admin, admin, support, finance, readonly)
- **Tables:** `system_admin_users`
- **Status:** ⏳ Not implemented

### **2. Audit Log Viewer**
- **Location:** Settings or dedicated admin tools page
- **Documented in:** `docs/TrueVow-Complete-System-Documentation-Phase2.md` Section 4.3.2
- **Required:**
  - Filterable audit log table
  - Show: event_type, event_category, actor, target, old_value, new_value, timestamp
  - Export audit logs
  - Search functionality
- **Tables:** `system_audit_log`
- **Status:** ⏳ Not implemented

### **3. System Health Checks Dashboard**
- **Location:** Dedicated admin tools or dashboard
- **Documented in:** `docs/TrueVow-Complete-System-Documentation-Phase2.md` Section 4.3.1
- **Required:**
  - Health check status for subsystems
  - Last run time for each check
  - Health check details
  - Alert when checks fail
- **Tables:** `system_health_checks`
- **Status:** ⏳ Not implemented

### **4. Tenant App Instances Management**
- **Location:** Tenant detail page or dedicated provisioning page
- **Documented in:** `docs/TrueVow-Complete-System-Documentation-Phase2.md` Section 4.3.1
- **Required:**
  - View deployment target for each tenant
  - View provisioning status
  - View last health check
  - Manual reprovision trigger
  - Instance configuration version
- **Tables:** `tenant_app_instances` (or similar)
- **Status:** ⏳ Not implemented

### **5. Onboarding Progress Tracking**
- **Location:** Tenant detail page
- **Documented in:** `docs/TrueVow-Complete-System-Documentation-Phase2.md` Section 4.3.1
- **Required:**
  - Visual onboarding progress indicator
  - Onboarding steps checklist
  - SLA tracking (6-hour onboarding SLA)
  - Onboarding step completion
  - Time elapsed tracking
- **Tables:** `core_tenants` (onboarding_step, onboarding_completed, onboarding_completed_at)
- **Status:** ⏳ Partially implemented (shows in tenant list, needs detail page)

### **6. Tenant Provisioning Workflow**
- **Location:** When converting lead to tenant or creating new tenant
- **Documented in:** `docs/TrueVow-Complete-System-Documentation-Phase2.md` Section 3.2
- **Required:**
  - Automated tenant app instance provisioning
  - Database creation/setup
  - Initial configuration setup
  - Default settings initialization
  - Provisioning status tracking
- **Tables:** `core_tenants`, `tenant_app_instances`, `config_provisioning_logs`
- **Status:** ⏳ Not implemented

---

## 📊 Summary by Priority

### **High Priority (Core Admin Features):**
1. ⏳ Module Access Control UI
2. ⏳ Usage Limits Management UI
3. ⏳ Feature Flags Management UI
4. ⏳ Dashboard Home Page (real data)
5. ⏳ Leads & Pipeline (convert to tenant)
6. ⏳ Settings → Voice & AI
7. ⏳ Settings → Notifications
8. ⏳ Settings → Billing & Plan

### **Medium Priority (Automation):**
1. ⏳ Automated billing cycles
2. ⏳ Usage limit enforcement
3. ⏳ Trial expiration notifications
4. ⏳ Dunning workflows

### **Lower Priority (Self-Service - Future):**
1. ⏳ Tenant-facing dashboard
2. ⏳ Tenant upgrade/downgrade
3. ⏳ Tenant usage view
4. ⏳ Tenant user management

### **Shared Inbox Completion:**
1. ⏳ Complete email integration (SendGrid)
2. ⏳ Real-time updates
3. ⏳ Rich text editor
4. ⏳ Channel reply functionality
5. ⏳ Auto-assignment rules
6. ⏳ SLA tracking

---

## 📝 Notes

- **Marketing Pages:** Explicitly excluded per user request
- **CRM Integration:** Complete (FastAPI service running)
- **Calendar Integration:** Complete (basic implementation)
- **Settings Pages:** Profile, Integrations, Compliance, Security complete
- **Analytics:** Calls, Leads, Drafts complete with real API endpoints

---

**Last Updated:** 2025-01-19  
**Total Remaining Tasks:** ~25 major features/components

