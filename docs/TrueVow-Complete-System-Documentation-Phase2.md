## TrueVow – Complete System Documentation (Phase 2: SaaS Admin Platform)

> **Audience:** Junior and mid‑level engineers working on the TrueVow SaaS Admin Platform (Phase 2)  
> **Scope:** This document complements the existing Phase 1 / Tenant Application documentation (`TRUEVOW_COMPLETE_SYSTEM_DOCUMENTATION.txt`) and focuses on **System 2: SaaS Admin Platform**. It is the **single source of truth** for architecture, responsibilities, and integration points between the SaaS Admin platform and the Tenant application.

---

## 1. System Overview

TrueVow consists of **two major systems**:

- **System 1 – Tenant Application (Phase 1 – Already Built)**
  - One logical container / environment per law firm.
  - Runs the **deterministic intake FSM** (roughly 110 states: 23 core system states + ~87 JSON‑driven states).
  - Handles call flow, intake dialogs, booking, lead scoring, CRM sync, and notifications for a **single firm**.
  - Implements strict **zero‑knowledge** and **Bar‑compliant** architecture (no long‑term storage of raw audio, no LLMs in the decision path).

- **System 2 – SaaS Admin Platform (Phase 2 – This Document)**
  - A **shared multi‑tenant control plane** for TrueVow, Inc.
  - Single shared database: `saas_admin_db`.
  - Manages **law firms as customers**: registration, onboarding, provisioning, plan & subscription, cross‑tenant analytics, and platform‑wide compliance controls.
  - Provides:
    - **Internal admin console** (for TrueVow staff).
    - **Customer portal** (for law firms to manage firm‑level settings, integrations, billing).

> **Key Principle:**  
> **SaaS Admin is the source of truth for firms and plans; the Tenant App is the execution engine for intake and workflows.**

---

## 2. Core Responsibilities By System

### 2.1 Tenant Application (System 1 – Summary Only)

The tenant app documentation already lives in `TRUEVOW_COMPLETE_SYSTEM_DOCUMENTATION.txt`. At a high level it is responsible for:

- **Intake Experience**
  - Phone‑first, FSM‑driven conversation flow (voice + optional chat).
  - Multi‑channel: Phone, Web Chat, Web Voice, SMS (and potentially social).
  - Multi‑jurisdiction & multi‑practice support (23 jurisdictions, 9 practice areas, 68 sub‑areas).
  - Bilingual voices (Benjamin, Carmelo).

- **Core Capabilities**
  - Booking and calendar integration.
  - Blocklist and spam protection.
  - Lead scoring and qualification.
  - CRM sync (e.g., Clio).
  - Notifications to firm staff.
  - Deterministic, JSON‑driven FSM configuration.

- **Data & Compliance**
  - Per‑tenant DB (or logical schema) such as `intake_oakwood_law`.
  - Zero‑knowledge audio handling: raw audio deleted, no long‑term transcripts unless explicitly configured.
  - No LLMs in the execution path for legal intake (FSM‑only).

> For detailed FSM design, voice pipeline, and booking logic, see the Phase 1 documentation: `TRUEVOW_COMPLETE_SYSTEM_DOCUMENTATION.txt`.

---

### 2.2 SaaS Admin Platform (System 2 – This Doc’s Focus)

The SaaS Admin Platform is a **separate system** that:

- Manages **firms as tenants**:
  - Registration and onboarding.
  - Tenant provisioning and lifecycle.
  - Firm‑wide configuration and compliance.

- Manages **subscriptions and billing**:
  - Plans, pricing tiers, add‑ons.
  - Stripe‑based payments and invoicing.
  - Usage tracking and metered billing (e.g., calls, minutes, bookings).

- Provides **internal visibility and control**:
  - Cross‑tenant dashboards and analytics.
  - Alerts and operational health views.
  - Tools for support (view tenant status, lock/unlock, etc.).

- Provides a **customer portal** for firms:
  - Firm profile and branding.
  - Integrations (Twilio, Google Calendar, Clio).
  - Compliance settings (TCPA, HIPAA, UPL, engagement letter).
  - Notifications and routing.
  - Billing and plan management.

> **Guiding Rule:**  
> Tenant app owns **per‑matter and per‑interaction** data.  
> SaaS Admin owns **per‑firm, per‑plan, and cross‑tenant** data.

---

## 3. High‑Level Architecture (Phase 2)

### 3.1 Logical Components

1. **SaaS Admin Web App**
   - **Front‑end**: Next.js 14, TypeScript, Tailwind CSS.
   - Design system: **Saaste v2.0.0** implemented via `tv-*` CSS tokens.
   - Major surface areas:
     - Dashboard.
     - Leads & Pipeline.
     - Tenants (firms).
     - Billing.
     - Analytics.
     - Settings (with multiple tabs: Profile, Integrations, Compliance, Voice & AI, Notifications, Billing & Plan).

2. **SaaS Admin API Layer**
   - Next.js server routes / API handlers (and/or Supabase RPC).
   - Responsible for:
     - Creating and updating tenant records.
     - Managing subscriptions and calling Stripe.
     - Exposing read‑only views to the SaaS Admin UI.
     - Providing configuration endpoints for the Tenant App to read.

3. **SaaS Admin Database – `saas_admin_db` (Shared)**
   - Core tables (high‑level – see Section 4):
     - `system_admin_users` – internal admin users of TrueVow.
     - `core_tenants` – law firms as SaaS customers.
     - `tenant_plans` / `subscriptions` – active and historical subscriptions.
     - `invoices` – invoice records.
     - `payment_transactions` – Stripe and related payment events.
     - `tenant_settings` / `tenant_integrations` / `tenant_compliance` – configuration tables.
     - `usage_events` or `tenant_usage_daily` – usage metrics per tenant.
     - `leads` / `pipeline_opportunities` – pre‑tenant sales tracking.

4. **Tenant Application(s)**
   - Each firm’s tenant app instance (or schema) reads:
     - The firm’s **SaaS Admin configuration** (plan, feature flags, compliance settings).
     - Integration credentials (or tokens/aliases) configured in SaaS Admin.
   - Writes **usage events** back to `saas_admin_db` for billing and analytics.

---

### 3.2 Data Flow Between Systems

**1. Lead → Tenant Conversion**

1. Marketing and sales create a **lead** in SaaS Admin (`leads` table).
2. Lead progresses through pipeline stages (e.g., New → Qualified → Proposal → Won).
3. When a deal is won:
   - SaaS Admin creates a `core_tenants` record.
   - SaaS Admin provisions a tenant app instance (or tenant schema) for the firm.
   - A **subscription** is created and initial plan is assigned.

**2. Tenant App Reads Configuration From SaaS Admin**

1. Tenant App requests configuration for its `tenant_id` (e.g., via secure API).
2. SaaS Admin returns:
   - Plan and feature flags.
   - Enabled channels (Phone, Web Chat, Web Voice, SMS).
   - Integrations configuration (Twilio numbers, calendar, CRM).
   - Compliance settings (TCPA text, HIPAA redaction toggle, UPL disclaimers).
3. Tenant App configures its FSM and UI based on these settings.

**3. Usage and Billing**

1. Tenant App emits **usage events** back to SaaS Admin:
   - Example: `CALL_COMPLETED`, `BOOKING_CREATED`, `LEAD_QUALIFIED`, `SMS_SENT`.
2. SaaS Admin aggregates usage per tenant per billing cycle.
3. Billing engine (Stripe + custom logic) produces:
   - Invoices (`invoices`).
   - Payment attempts & statuses (`payment_transactions`).
4. SaaS Admin UI shows:
   - Current balance, usage, and invoices to the firm.
   - MRR/ARR, churn, delinquency to TrueVow staff.

---

## 4. Data Model – SaaS Admin vs Tenant App

### 4.1 Core SaaS Admin Tables (Conceptual)

> Note: Names are conceptual; the actual schema lives in the migration files and `saas_admin_db` documentation.

- **`system_admin_users`**
  - TrueVow internal users and privileged admins.
  - Linked to Supabase Auth users.
  - Fields (high‑level):
    - `id` (PK), `auth_user_id` (Supabase), `email`, `role` (`super_admin`, `support`, `sales`, etc.), status flags.

- **`core_tenants`**
  - Represents a law firm (organization) as a SaaS customer.
  - Fields:
    - `id` (PK).
    - `firm_name`.
    - `slug` (for URLs / tenant identification).
    - `primary_contact_email`.
    - `status` (`trial`, `active`, `at_risk`, `suspended`, `cancelled`).
    - `jurisdictions` (array / join table).
    - `practice_areas` (array / join table).
    - `created_at`, `updated_at`.

- **`subscriptions` / `tenant_plans`**
  - Current and historical subscription records per tenant.
  - Fields:
    - `id`, `tenant_id`.
    - `plan_id` or `plan_code` (e.g., `FREE`, `STANDARD`, `BUSINESS`).
    - `billing_cycle` (`monthly`, `annual`).
    - `status` (`trialing`, `active`, `past_due`, `canceled`).
    - `start_date`, `end_date`, `canceled_at`.

- **`invoices`**
  - One record per invoice issued to a tenant.
  - Fields:
    - `id`, `tenant_id`, `subscription_id`.
    - `stripe_invoice_id` (if applicable).
    - `amount`, `currency`.
    - `status` (`draft`, `open`, `paid`, `void`, `uncollectible`).
    - `issued_at`, `due_at`, `paid_at`.

- **`payment_transactions`**
  - Individual payment attempts and events.
  - Fields:
    - `id`, `tenant_id`, `invoice_id`.
    - `provider` (`stripe`).
    - `provider_payment_id`.
    - `amount`, `status` (`succeeded`, `failed`, `refunded`).
    - `created_at`, `failure_reason`.

- **`tenant_settings` (Firm Profile & General Settings)**
  - Firm‑level configuration that the tenant app consumes.
  - Fields (grouped):
    - Identity: `firm_name`, `logo_url`, `address`, `bar_number`, `website`.
    - Preferences: time zone, default language, default practice areas.

- **`tenant_integrations`**
  - External integrations per tenant.
  - Fields:
    - `tenant_id`.
    - `twilio_sid`, `twilio_auth_token`, `primary_phone_number`.
    - `clio_api_key` / OAuth tokens.
    - `google_calendar_credentials`.
    - `enabled_channels` (phone, web chat, web voice, SMS).

- **`tenant_compliance`**
  - Compliance settings per firm:
    - `tenant_id`.
    - `tcpa_consent_text`.
    - `hipaa_redaction_enabled` (boolean).
    - `upl_disclaimer_text`.
    - `engagement_letter_url` (stored in secure storage, e.g., S3 or Supabase storage).
    - `llm_enabled` (hardcoded/forced `false` – see compliance section).

- **`tenant_notifications`**
  - Notification routing:
    - `tenant_id`.
    - `new_lead_emails`, `booking_emails`, `system_alert_emails`.
    - `new_lead_sms_numbers`, etc.

- **`usage_events` / `tenant_usage_daily`**
  - Aggregated usage from the tenant app:
    - `tenant_id`, `date`.
    - `calls_handled`, `minutes`, `bookings`, `qualified_leads`, etc.

- **`leads` / `pipeline_opportunities`**
  - Sales pipeline before a firm becomes a full tenant:
    - `id`, `firm_name`, `contact_email`, `source`, `pipeline_stage`, `estimated_arr`.
    - When converted, linked to `core_tenants.id`.

---

### 4.2 Division of Responsibility – Table Mapping

| Concern                    | Lives In                          | Notes                                                                 |
|---------------------------|-----------------------------------|-----------------------------------------------------------------------|
| Firm identity & tenancy   | `saas_admin_db.core_tenants`      | Single source of truth for all firms.                                 |
| Subscription & billing    | `saas_admin_db.subscriptions` / `invoices` / `payment_transactions` | Centralized across all tenants.                                       |
| Firm‑level settings       | `saas_admin_db.tenant_settings`   | Tenant app reads from here.                                          |
| Integrations (Twilio, etc.) | `saas_admin_db.tenant_integrations` | Tenant app uses these to configure channels.                          |
| Compliance settings       | `saas_admin_db.tenant_compliance` | Controls how the tenant app must behave (TCPA, HIPAA, UPL).           |
| Notifications routing     | `saas_admin_db.tenant_notifications` | Where alerts are sent.                                                |
| Usage metrics             | `saas_admin_db.usage_events`      | Written by tenant app, read by SaaS Admin billing/analytics.          |
| Calls, leads, bookings, FSM state | Tenant app DB (`intake_<firm>`) | Per‑firm operational data; **not** stored in `saas_admin_db`.         |

---

### 4.3 Database Architecture Overview (Entities, Relationships, Page Mapping)

This section gives a **logical ER‑style view** of the SaaS Admin database and connects each table to the UI pages/features that use it. When you add a new feature, you should be able to point to one of these tables (or define a new one here and in the migrations).

#### 4.3.1 Core Entities & Relationships (High Level)

- **Tenants & Users**
  - `tenant_accounts` (≈ `core_tenants`)
    - **PK:** `tenant_id`
    - **Key fields:** `firm_name`, `firm_slug`, `primary_contact_email`, `account_status`, `trial_start_date`, `trial_end_date`, `tenant_database_url`, `onboarding_step`, `region`, `practice_areas[]`.
    - **Relations:**
      - `tenant_users.tenant_id` → `tenant_accounts.tenant_id`
      - `subscription_tenants.tenant_id` → `tenant_accounts.tenant_id`
      - `billing_invoices.tenant_id` → `tenant_accounts.tenant_id`
      - `usage_metrics.tenant_id` → `tenant_accounts.tenant_id`
      - `tenant_settings.tenant_id` → `tenant_accounts.tenant_id`
      - `tenant_integrations.tenant_id` → `tenant_accounts.tenant_id`
      - `tenant_compliance.tenant_id` → `tenant_accounts.tenant_id`
      - `tenant_notifications.tenant_id` → `tenant_accounts.tenant_id`
  - `tenant_users`
    - **PK:** `user_id`
    - **FK:** `tenant_id` → `tenant_accounts.tenant_id`
    - **Key fields:** `email`, `first_name`, `last_name`, `role` (`owner`, `admin`, `attorney`, etc.), `is_active`.

- **Plans, Subscriptions, Billing**
  - `subscription_plans`
    - **PK:** `plan_id`
    - **Key fields:** `plan_slug`, `plan_name`, `price_monthly`, `price_annual`, module flags (`module_intake_enabled`, etc.), limits (`max_monthly_calls`, `max_users`, `max_storage_gb`).
  - `subscription_tenants`
    - **PK:** `subscription_id`
    - **FKs:** `tenant_id` → `tenant_accounts.tenant_id`, `plan_id` → `subscription_plans.plan_id`
    - **Key fields:** `status`, `billing_cycle_start`, `billing_cycle_end`, `actual_price_monthly`, `cancelled_at`.
  - `billing_invoices`
    - **PK:** `invoice_id`
    - **FK:** `tenant_id` → `tenant_accounts.tenant_id`
    - **Key fields:** `total_amount`, `amount_paid`, `amount_due`, `status`, `due_date`, `issued_at`, `paid_at`.
  - `billing_payments`
    - **PK:** `payment_id`
    - **FK:** `invoice_id` → `billing_invoices.invoice_id`
    - **Key fields:** `payment_method`, `status`, Stripe IDs (`stripe_payment_intent_id`, etc.).

- **Usage & Analytics**
  - `usage_metrics`
    - **PK:** composite of (`tenant_id`, `metric_type`, `date`) or explicit `usage_id`.
    - **FK:** `tenant_id` → `tenant_accounts.tenant_id`
    - **Key fields:** `metric_type`, `metric_value`, `limit_value`, `limit_exceeded`.

- **Configuration & Compliance**
  - `tenant_settings`
    - **PK:** `settings_id`
    - **FK:** `tenant_id` → `tenant_accounts.tenant_id`
    - **Key fields:** `firm_name`, `logo_url`, `address`, `bar_number`, `website`, `timezone`, `default_language`, `practice_areas`.
  - `tenant_integrations`
    - **PK:** `integration_id`
    - **FK:** `tenant_id` → `tenant_accounts.tenant_id`
    - **Key fields:** `twilio_sid`, `twilio_auth_token`, `primary_phone_number`, `clio_api_key`, `google_calendar_credentials`, `enabled_channels`.
  - `tenant_compliance`
    - **PK:** `compliance_id`
    - **FK:** `tenant_id` → `tenant_accounts.tenant_id`
    - **Key fields:** `tcpa_consent_text`, `hipaa_redaction_enabled`, `upl_disclaimer_text`, `engagement_letter_url`, `llm_enabled` (forced `FALSE`).
  - `tenant_notifications`
    - **PK:** `notification_settings_id`
    - **FK:** `tenant_id` → `tenant_accounts.tenant_id`
    - **Key fields:** `new_lead_emails`, `booking_emails`, `system_alert_emails`, `new_lead_sms_numbers`.

- **System Administration**
  - `system_admin_users`
    - **PK:** `admin_id`
    - **Key fields:** `email`, `role` (`super_admin`, `admin`, `support`, `finance`, `readonly`), `mfa_enabled`, `last_login_at`.
  - `system_audit_log`
    - **PK:** `audit_id`
    - **Key fields:** `event_type`, `event_category`, `actor_type`, `actor_email`, `target_type`, `target_id`, `old_value`, `new_value`, `created_at`.
  - `system_feature_flags`
    - **PK:** `flag_id`
    - **Key fields:** `flag_key`, `flag_name`, `is_enabled_globally`, `enabled_for_tiers[]`, `enabled_for_tenants[]`, `is_active`.
  - `system_health_checks`
    - **PK:** `check_id`
    - **Key fields:** subsystem name, status, last_run_at, details.

- **Sales & Provisioning**
  - `leads`
    - **PK:** `lead_id`
    - **Key fields:** `firm_name`, `contact_name`, `email`, `phone`, `pipeline_stage`, `expected_arr`, `qualified_at`, `converted_to_tenant_id`.
  - `tenant_app_instances`
    - **PK:** `instance_id`
    - **FK:** `tenant_id` → `tenant_accounts.tenant_id`
    - **Key fields:** `deployment_target`, `config_version`, `status`, `last_health_check_at`.

- **Views**
  - `view_tenant_overview`
    - Combines `tenant_accounts`, `subscription_tenants`, `subscription_plans`, `usage_metrics` into a single reporting row per tenant.
  - `view_revenue_metrics`
    - Monthly revenue aggregates by plan/tier for reporting and MRR charts.

#### 4.3.2 Table ↔ Page / Feature Mapping

This mapping ensures **every page we code maps cleanly to underlying tables**. When you design a new page, you should be able to list exactly which tables it reads/writes.

- **Dashboard Page**
  - Reads:
    - `view_tenant_overview` (tenant counts, plan mix, high‑level usage).
    - `view_revenue_metrics` (MRR, ARR).
    - `usage_metrics` (for trend charts).
  - Writes:
    - None (read‑only analytics).

- **Leads & Pipeline Page**
  - Reads:
    - `leads` (pipeline columns and cards).
  - Writes:
    - `leads` (create/update stages, notes).
    - `tenant_accounts`, `subscription_tenants`, `tenant_settings` (when converting a lead to a tenant).

- **Tenants Page (Tenant Overview/List)**
  - Reads:
    - `tenant_accounts` (basic tenant info and status).
    - `subscription_tenants` + `subscription_plans` (current plan and tier).
    - `tenant_app_instances` (provisioning status).
  - Writes:
    - `tenant_accounts` (status changes: trial/active/at_risk/suspended).
    - Potentially `tenant_app_instances` (manual reprovision triggers).

- **Billing Page**
  - Reads:
    - `subscription_plans` (to render plan cards and feature matrices).
    - `subscription_tenants` (tenant’s current subscription).
    - `billing_invoices` (invoice history).
    - `billing_payments` (recent payments).
  - Writes:
    - `subscription_tenants` (plan changes, overrides).
    - `billing_invoices` / `billing_payments` (admin adjustments, manual marking as paid).

- **Analytics Page**
  - Reads:
    - `usage_metrics` (event counts, funnel metrics).
    - `view_tenant_overview` (for cross‑tenant breakdowns).
  - Writes:
    - None (analytics only).

- **Settings → Profile**
  - Reads/Writes:
    - `tenant_settings` (identity, address, Bar number, practice areas, timezone).

- **Settings → Integrations**
  - Reads/Writes:
    - `tenant_integrations` (Twilio, calendar, CRM, enabled channels).

- **Settings → Compliance**
  - Reads/Writes:
    - `tenant_compliance` (TCPA text, HIPAA toggle, UPL disclaimer, engagement letter URL).

- **Settings → Voice & AI**
  - Reads/Writes:
    - `tenant_settings` (voice preferences and related fields).
    - `tenant_compliance.llm_enabled` (display only, locked `FALSE`).

- **Settings → Notifications**
  - Reads/Writes:
    - `tenant_notifications` (email/SMS recipients for alerts).

- **Settings → Billing & Plan**
  - Reads:
    - `subscription_tenants`, `subscription_plans`, `billing_invoices`, `billing_payments`.
  - Writes:
    - `subscription_tenants` (plan changes, cancellations).

- **Settings → Admin Users (internal)**
  - Reads/Writes:
    - `system_admin_users` (create/update internal admin accounts, roles, MFA status).

- **Feature Flags / Internal Tools**
  - Reads/Writes:
    - `system_feature_flags` (gradual rollout, tenant/tier targeting).
  - Reads:
    - `system_audit_log` for change logs.

When you need a new field for a page:

1. Identify the table above that best matches the concern (tenant identity, billing, compliance, etc.).
2. Add the column in the schema/migration file and update:
   - Section **4.3.1** (entity description),
   - Section **10.x** (detailed schema if needed),
   - And the relevant pages/components to read/write that field.

---

## 5. UI / UX – SaaS Admin Application

The SaaS Admin UI is built using:

- **Next.js 14 + TypeScript**
- **Tailwind CSS** with `darkMode: 'class'`
- **Saaste v2.0.0‑inspired design system**, implemented via:
  - CSS custom properties in `app/globals.css` (e.g., `--tv-bg-primary`, `--tv-accent-primary`).
  - Tailwind configuration mapping to `tv-*` semantic classes (e.g., `bg-tv-bg-secondary`, `text-tv-text-primary`).
  - Light/dark theme support via a `ThemeContext` and `useTheme` hook.

### 5.1 Major Pages & Their Responsibilities

**1. Dashboard**

- Global overview for TrueVow staff:
  - Active tenants, trials, churn risk.
  - Revenue overview (MRR/ARR placeholder, later wired to `subscriptions` and `invoices`).
  - Recent tenant activity and shortcuts to key tenants.
- Visual design:
  - Saaste‑style stat cards with gradients and pill‑shaped elements.
  - Tenant growth chart (currently mocked) to later be driven by `usage_events`.

**2. Leads & Pipeline**

- Manages **pre‑tenant** law firm leads:
  - Columns such as `New`, `Qualified`, `Negotiation`, `Won`, `Lost`.
  - Each lead card holds firm name, ARR estimate, contact info, and notes.
- When a lead is moved to **Won**, SaaS Admin should:
  - Create a record in `core_tenants`.
  - Initialize default `tenant_settings`, `tenant_compliance`, and `tenant_integrations`.
  - Create a `subscriptions` record with the selected plan.

**3. Tenants**

- Table view of **all firms**:
  - Name, status, plan, created date, last activity.
  - Status tags (`trial`, `active`, `at_risk`, `suspended`) with pill‑shaped chips.
- Actions:
  - View tenant detail.
  - Edit tenant settings / plan.
  - Suspend / reactivate tenant (which must be enforced in the tenant app).

**4. Billing**

- Aggregated financial view:
  - Stat cards: total MRR, active subscriptions, delinquent accounts, upcoming renewals.
  - `Invoices` table: status, amount, tenant, due date.
  - `Recent Payments` table: successful payments and failures with pill status chips.
- Long‑term goal:
  - Direct synchronization with Stripe invoices and payment events.

**5. Analytics**

- Platform‑wide analytics:
  - Event counts (calls, bookings, leads) and funnel metrics.
  - Breakdown by tenant, practice area, or jurisdiction.
  - A/B test performance summaries (future: read from FSM experiment configs and usage).

**6. Settings**

The **Settings page is central** to the SaaS Admin platform. It functions as the **customer portal** where a law firm configures how their tenant app behaves.

Recommended tabs:

1. **Profile**
   - Firm name, logo, address, Bar number.
   - Practice areas and jurisdictions (multi‑select).
   - Time zone and locale.

2. **Integrations**
   - Twilio configuration: SID, auth token, phone numbers.
   - Google Calendar connection status and settings.
   - Clio (or other CRM) API keys / OAuth.
   - Channel toggles: enable/disable Phone, Web Chat, Web Voice, SMS.

3. **Compliance**
   - **TCPA**: editable consent text shown in call flows / SMS.
   - **HIPAA**: toggle to enable PHI redaction in logs/derived artifacts.
   - **UPL**: disclaimer text for non‑lawyer / non‑advice warnings.
   - **Engagement**: upload storage link for firm’s engagement letter template.

4. **Voice & AI**
   - Voice selection (Benjamin, Carmelo).
   - VAD sensitivity and other voice pipeline parameters (as surfaced from Phase 1).
   - **LLM Toggle**:
     - Must remain **disabled by default and non‑interactive**.
     - Tooltip: _“LLM disabled for Bar compliance. TrueVow uses deterministic FSM only.”_
     - Reflects foundational architectural decision: **no LLM in intake decisions**.

5. **Notifications**
   - Email and SMS recipients for:
     - New lead alerts.
     - Booking confirmations.
     - System health alerts (e.g., call failures, integration failures).

6. **Billing & Plan**
   - Current plan (Free / Standard / Business or similar).
   - Usage meters (calls, minutes, bookings in current period).
   - Upgrade / downgrade controls.
   - Payment method management and billing address.

All these settings map directly into `tenant_settings`, `tenant_integrations`, `tenant_compliance`, and `tenant_notifications` tables.

---

### 5.2 Replit Prototype UI Patterns to Reuse (Contacts, Scheduling, Tools)

The earlier Replit CRM prototypes are now treated as **canonical design references**. For Phase 2 (SaaS Admin) we **reuse their visual patterns**, but carefully scope **which parts belong in the SaaS Admin control plane vs. the per‑firm Tenant app**.

#### 5.2.1 Contacts & Relationships (Dashboard, All Contacts, Add Contact Modal)

- **Surfaces reused in SaaS Admin**
  - `Contacts & Relationships → Overview` (future): high‑level metrics and cards inspired by:
    - Total contacts, active leads, communications, follow‑ups due.
    - Contact distribution and upcoming follow‑ups/tasks.
  - `Contacts & Relationships → All Contacts`:
    - Toolbar: **Add Contact**, **Hide fields**, **Filter**, **Sort**, **Row height** (full Airtable‑style control bar).
    - Search bar: “Search contacts by name, email, phone, or organization…”.
    - Table columns: Contact (avatar + initials), Phone, Company, Type, Status, Actions.
    - All styling implemented with `tv-*` tokens (no legacy utility classes).
  - **Add New Contact modal** (used by the SaaS Admin Contacts page):
    - Header: “Add New Contact” + subheader “Create a comprehensive contact profile for your law firm’s CRM system.”
    - Tabs (all present, even if some are lightly used initially):
      - `Basic Info`
      - `Client Details`
      - `Address`
      - `Personal Info`
      - `Employment`
      - `Family/Spouse`
      - `Financial Info`
      - `Emergency Contact`
      - `Communication`
      - `Social Media`
      - `Legal Info` (**TrueVow‑critical**)
    - **Legal Info tab fields** (mapped into the SaaS Admin data model for attorneys and law‑firm contacts):
      - `bar_number` (string)
      - `law_school` (string)
      - `graduation_year` (string)
      - `license_status` (`active` | `inactive` | `suspended` | etc.)
      - `jurisdiction` (string)
      - `years_of_experience` (number)
      - `practice_areas` (string array; entered as comma‑separated text)
      - `specialization` (string)
    - In code, this is represented by a nested `legal_info` object on the mock contact type and later maps to tenant‑ or firm‑specific contact tables.

- **Scoped to Tenant App / future phases (not SaaS Admin v2 control plane)**
  - Conflict‑check‑only panels and any heavy “conflicts” logic – these remain in the Tenant CRM / intake workflow.
  - Smart insights / AI‑labeled recommendations – re‑cast later as deterministic scores; **no LLM/AI copy** in SaaS Admin.

#### 5.2.2 Calendar & Scheduling (Day/Week/Month, Scheduled Appointments, Pending Events)

- **Used as layout/reference for a future `Appointments & Schedule` area in SaaS Admin and Tenant app**
  - Top‑level tabs: `Calendar View`, `Scheduled Appointments`, `Pending Events`, `Scheduling Settings`.
  - Calendar view:
    - Day/Week/Month toggles.
    - Staff filter (All Staff / specific attorney).
    - Scrollable grid with colored event blocks and staff‑calendar toggles.
  - Scheduled appointments view:
    - Card layout for each appointment: title, status pill, date/time, location, attendees, brief description.
  - Edit Appointment modal:
    - Fields: Title, Client (Existing/New), Attendees (staff + custom contacts), Type, Date, Start Time.
  - Pending Events + Event Auto‑Detection:
    - Layout is kept as a **visual reference only**.
    - In SaaS Admin, we expose configuration toggles (e.g., “Enable event auto‑detection”, thresholds) but do **not** run AI/LLM‑based extraction; any future detection pipeline must be deterministic and auditable.

- **Control‑plane vs. tenant split**
  - **Tenant app**:
    - Owns the live calendar grid and per‑appointment editing UI surfaced to firm staff.
  - **SaaS Admin**:
    - Owns tenant‑level scheduling configuration, defaults, and analytics (e.g., appointment volume, no‑show rates).

#### 5.2.3 Calendar Connections & Governance (Settings → Integrations → Calendar)

The Replit “Calendar Connections” flow maps almost directly to **SaaS Admin → Settings → Integrations → Calendar**:

- **Calendar Connections tab**
  - Cards per provider (Google, Office 365, Cal.com, etc.) with:
    - Connection status (`Connected`, `Setup required`).
    - Last synced time.
    - Checkboxes for which calendars are connected (Primary, Work, Team, etc.).
    - Actions: `Sync`, `Settings`, `Add Calendar`, `Connect Calendar`.
- **Attorney Assignments tab**
  - “Attorney Calendar Assignments” list:
    - Per‑attorney row showing assigned calendars, provider, and primary flag.
    - `Assign Calendar` / `Set Primary` actions.
- **Tool Configuration tab**
  - Cards for deterministic scheduling tools (FSM functions), e.g.:
    - Check availability, Book appointment, Cancel appointment, Reschedule, Send calendar invite, Check Cal.com availability.
  - Each card has `Sync` + `Configure Tool` buttons and is documented as a **non‑LLM, FSM‑backed action**.
- **Sync Settings tab**
  - Global sync configuration:
    - Sync frequency, real‑time sync for upcoming events.
    - Conflict resolution strategy (e.g., “Newest modification wins”, auto‑resolve thresholds).
    - Sync direction & data flags (events, reminders, meeting links, participant information, attachments, private notes).
- **User Access tab**
  - Permission matrix:
    - Per‑user and per‑role checkboxes for: View, Add/Edit, Delete, Manage Connections.

> **Rule:** All of the above live on the **SaaS Admin side** as configuration/governance surfaces and map to `tenant_integrations`, `tenant_settings` (calendar preferences), and future `scheduling_*` tables. The actual event data continues to live in tenant‑level stores.

#### 5.2.4 Agent Builder, Agent Functions, and Tenant Workspaces

- **Agent Builder / Workflow Editor**
  - Used as a visual reference for a future **deterministic Agent Functions catalog** in SaaS Admin:
    - Node types (Intent, Action, Decision, Integration) map to FSM node types, **not** LLM prompts.
    - Tools panel (Send SMS, Transfer Call, Send DTMF, End Call, calendar tools, etc.) will appear under:
      - `Settings → Integrations → Agent Functions` or
      - A dedicated “Agent Functions” section in a future module configuration page.
  - Any references to “model selection”, “GPT”, or “LLM testing” are removed or rewritten as **FSM configuration** only.

- **Law Firm Spaces / Workspaces**
  - The “Law Firm Spaces” cards (Active firms, Total clients, Active cases, Pending documents, Recently accessed firms) are reused conceptually for:
    - A **Tenants / Workspaces** overview in the SaaS Admin dashboard.
    - Quick links to “Manage” / “Configure CRM” per firm.
  - These cards map to `tenant_accounts`, `subscription_tenants`, and aggregate usage metrics.

> **Implementation note:** When building any new page, engineers should first check whether a similar layout already exists in these Replit prototypes and mirror the **structure and hierarchy** while using `tv-*` tokens and the deterministic, compliance‑first copy from this document.

---

### 5.3 Phase 2 UI Priorities (A–F, Intake‑First, No Case Management)

The earlier working list of high‑leverage UI surfaces (A–F) is now formalized here. These are **Phase 2 priorities** for the SaaS Admin platform and are explicitly **intake/support tools**, **not** full matter or case‑management screens.

- **A) Settings → Profile**
  - Purpose: Capture firm identity for intake (name, Bar number, address, practice areas, jurisdictions, timezone, language).
  - Maps to: `tenant_settings`, `tenant_accounts`.
  - Notes: No case/matter fields; profile is always firm‑level, not client/matter‑level.

- **B) Settings → Integrations (incl. Calendar Connections)**
  - Purpose: Configure Twilio, calendars, CRM, and channel toggles used by the intake FSM.
  - Includes:
    - Calendar Connections, Attorney Assignments, Tool Configuration, Sync Settings, User Access (from the Replit scheduling prototypes).
  - Maps to: `tenant_integrations`, future `scheduling_*` tables.

- **C) Settings → Security / Governance (future tab)**
  - Purpose: Manage space admins, RBAC, and change‑history/audit views for critical settings.
  - Maps to: `system_admin_users`, `system_audit_log`, `system_feature_flags`.
  - Scope: Platform and tenant governance only; **no case‑level permissions UI**.

- **D) Tenants Grid (Airtable‑style view)**
  - Purpose: Cross‑tenant operational overview for TrueVow staff (status, plan, onboarding SLA, provisioning health).
  - Implemented: `app/(dashboard)/tenants/page.tsx` already uses this pattern with `tv-*` tokens.
  - Maps to: `tenant_accounts`, `subscription_tenants`, `tenant_app_instances`, `usage_metrics` (via views).

- **E) Contacts & Relationships**
  - Purpose: Manage people and organizations relevant to intake and operations (attorneys, firm admins, experts, referral sources), not case‑level parties.
  - Includes:
    - Contacts Dashboard (overview metrics – future).
    - All Contacts table with Add Contact / Hide fields / Filter / Sort.
    - Full Add New Contact modal with **Legal Info** tab (bar number, law school, jurisdiction, practice areas, specialization).
  - Maps to: future `tenant_contacts` / `tenant_contact_tags` tables (firm‑level contacts only).
  - Explicitly **excludes**: matter/case timelines, task lists, document vault, billing‑per‑matter, or any case‑management UX from the Replit era.

- **F) Appointments & Schedule**
  - Purpose: Provide scheduling configuration and high‑level appointment analytics for intake outcomes (e.g., initial consultations), not a full calendar client.
  - Includes:
    - Scheduling settings, appointment types, staff availability (from Replit Calendar & Scheduling designs).
    - Read‑only or summary views for scheduled appointments & trends within SaaS Admin.
  - Maps to: `usage_metrics` (appointment metrics) and future `scheduling_*` configuration tables.
  - Live calendar management and detailed appointment editing **remain tenant‑app responsibilities**.

> **Important de‑scope:** All **case/matter management**, **document workflows**, and **AI/LLM‑labeled features** from the old Replit CRM prototypes are **not part of the SaaS Admin Phase 2 scope**. They may inform future Tenant‑app features, but engineers must not reintroduce case‑management fields or LLM language into this repo.

---

## 6. Compliance & Zero‑Knowledge Architecture (Phase 2)

TrueVow’s competitive advantage is **provable privacy and Bar‑compliant architecture**. Phase 2 must **not** compromise the guarantees established in Phase 1.

Key guardrails:

1. **No LLMs in Legal Intake Decisions**
   - Tenant app uses deterministic FSM only.
   - Any “AI” settings in SaaS Admin are strictly:
     - Presentation‑layer controls (e.g., voice style, phrasing options).
     - Explicitly **not** introducing LLM logic into the intake decision path.
   - SaaS Admin must surface this clearly in the UI (e.g., disabled LLM toggle with explanation).

2. **Data Separation**
   - `saas_admin_db` must **not** store raw call audio or full transcripts.
   - `saas_admin_db` stores:
     - Firm identity and configuration.
     - Aggregated usage metrics.
     - Billing records.
     - Compliance and notification settings.
   - Tenant app databases store operational data only as permitted by the zero‑knowledge model described in Phase 1 docs.

3. **Jurisdiction & Practice‑Area Awareness**
   - SaaS Admin must store which jurisdictions and practice areas each tenant operates in.
   - Configuration must ensure the tenant app:
     - Uses the correct scripts and disclaimers.
     - Applies the correct logic around multi‑jurisdiction limits and UPL concerns.

4. **Auditability**
   - All changes to critical settings (compliance, billing, integrations) should be auditable:
     - Who changed what, and when.
   - This is important for internal reviews and for responding to regulatory or Bar inquiries.

---

## 7. Roadmap Alignment (Phase 2 & Beyond)

From the original PRD and roadmap:

- **Phase 1:** Tenant Application (System 1)
  - ✅ Implemented and documented separately.

- **Phase 2:** SaaS Admin Platform (System 2)
  - This document. Key milestones:
    - MVP SaaS Admin UI (Dashboard, Leads, Tenants, Billing, Analytics, Settings).
    - Solidified `saas_admin_db` schema and migrations.
    - Integration between SaaS Admin and Tenant App for provisioning and configuration.
    - Stripe billing and usage metering.

- **Phase 3+ (Future)**
  - Deeper analytics: lead conversion funnels, A/B testing dashboards based on FSM experiments.
  - Partner/Referral portal (for agencies and referral partners).
  - More advanced alerting and SRE‑style monitoring for call flows and integrations.

---

## 8. Guidelines for Junior Engineers

When contributing to the SaaS Admin Platform:

1. **Decide which system owns the feature**
   - If it is about **one firm’s internal matter workflows**, it belongs to the Tenant App.
   - If it is about **TrueVow managing firms, plans, billing, or cross‑tenant analytics**, it belongs to SaaS Admin.

2. **Respect the Data Boundaries**
   - Do not put call‑level PII, audio, or transcripts into `saas_admin_db`.
   - Use `tenant_id` as the foreign key to link SaaS Admin data to tenant app instances.

3. **Follow the Design System**
   - Use `tv-*` Tailwind classes and Saaste v2.0.0 patterns for all UI.
   - Prefer pill‑shaped chips, card‑based layouts, and gradient calls‑to‑action consistent with existing pages.

4. **Think in Terms of Provisioning and Configuration**
   - SaaS Admin’s job is to **configure and orchestrate** tenant apps.
   - For any new feature:
     - Ask: “Does this change how a firm’s intake behaves?”  
       - If yes, it needs a **SaaS Admin setting** that is read by the tenant app.

5. **Preserve Compliance Guarantees**
   - Never introduce LLMs into the intake path.
   - Make any experiment or A/B testing deterministic and auditable.
   - Ensure settings pages expose and enforce TCPA, HIPAA, and UPL‑related fields.

---

## 9. How to Extend This Document

This file (`TrueVow-Complete-System-Documentation-Phase2.md`) is intended to be **append‑only and evolving**:

- When you introduce:
  - A new table in `saas_admin_db`.
  - A new major Settings tab or page.
  - A new cross‑tenant analytics feature.
- You should:
  - Add a short section under the appropriate heading (e.g., Data Model, UI/UX, Roadmap).
  - Keep descriptions high‑level, focused on **responsibility and integration**, not just field lists.

Over time, this document should let a new engineer:

- Understand the **purpose and boundaries** of the SaaS Admin Platform.
- Know **where each piece of data lives**.
- See **how System 1 (Tenant App) and System 2 (SaaS Admin) interact**.

---

## 10. Detailed SaaS Admin Schema & Implementation (Consolidated)

This section consolidates the previous **“TrueVow SaaS Admin Database – Implementation Guide”** into this Phase 2 master document. For full SQL, always refer to the actual migration files (for example, `003_saas_admin_schema.sql`).

### 10.1 Schema Overview (Physical Layout)

Logical grouping of tables and views:

```text
TrueVow-Saas-Admin/
├── Tenant Management (8 tables)
│   ├── tenant_accounts          ← Core tenant registry
│   ├── tenant_users             ← Staff/attorneys at law firm
│   └── tenant_settings          ← Firm-specific configuration
│
├── Subscription Management (2 tables)
│   ├── subscription_plans       ← Product catalog
│   └── subscription_tenants     ← Active subscriptions
│
├── Billing & Payments (2 tables)
│   ├── billing_invoices         ← Customer invoices
│   └── billing_payments         ← Payment transactions
│
├── Usage Metering (1 table)
│   └── usage_metrics            ← Daily consumption tracking
│
├── System Administration (4 tables)
│   ├── system_admin_users       ← TrueVow staff
│   ├── system_audit_log         ← Compliance audit trail
│   ├── system_feature_flags     ← Gradual rollout control
│   └── system_health_checks     ← Uptime monitoring
│
└── Views (2 reporting views)
    ├── view_tenant_overview     ← Complete tenant snapshot
    └── view_revenue_metrics     ← MRR analytics
```

> **Object Count:** 17 tables + 2 views = **19 database objects**.

These concrete table names map onto the conceptual model described earlier in Section 4 (e.g., `tenant_accounts` ≈ `core_tenants`, `subscription_tenants` ≈ `subscriptions`, etc.).

### 10.2 Naming Conventions

**Prefixes by category:**

| Prefix          | Category             | Examples                                     |
|-----------------|----------------------|----------------------------------------------|
| `tenant_*`      | Tenant / firm data   | `tenant_accounts`, `tenant_users`, `tenant_settings` |
| `subscription_*`| Subscription & plans | `subscription_plans`, `subscription_tenants` |
| `billing_*`     | Billing & payments   | `billing_invoices`, `billing_payments`       |
| `usage_*`       | Usage tracking       | `usage_metrics`                              |
| `system_*`      | Platform admin       | `system_admin_users`, `system_audit_log`     |
| `view_*`        | Reporting views      | `view_tenant_overview`, `view_revenue_metrics` |

**Field naming patterns:**

- Primary keys: `{entity}_id` (`tenant_id`, `plan_id`).
- Foreign keys: same as referenced PK (`tenant_id` referencing `tenant_accounts.tenant_id`).
- Timestamps: `*_at` (`created_at`, `cancelled_at`).
- Dates: `*_date` (`trial_end_date`, `due_date`).
- Booleans: `is_*` / `has_*` (`is_active`, `has_mfa_enabled`).
- Arrays: plural form (`practice_areas`, `bar_associations`).

### 10.3 Standard Compliance Fields & Triggers

Every core table follows the standard audit pattern:

- Common columns:
  - `created_at TIMESTAMPTZ DEFAULT NOW()`
  - `updated_at TIMESTAMPTZ DEFAULT NOW()`
  - `created_by UUID` (who created this record)
  - `updated_by UUID` (who last modified this record)
- Auto‑update trigger (pattern):
  - `trg_{table_name}_updated` calls `update_timestamp()` on each update to keep `updated_at` fresh.

Result: every record has **who/when** for creation and last update, aligning with Phase 1 auditability.

### 10.4 Table Category Details (Highlights)

- **Tenant Management**
  - `tenant_accounts` – master registry of firms, including:
    - `account_status` (`onboarding` → `trial` → `active` → `suspended` / `cancelled`).
    - `trial_start_date`, `trial_end_date` (with helpers like `is_trial_expired`).
    - `tenant_database_url` (pointer to per‑firm tenant DB/instance).
    - `onboarding_step` to track setup progress.
  - `tenant_users` – law firm staff / attorneys with roles:
    - `owner`, `admin`, `attorney`, `paralegal`, `staff`, `readonly`.

- **Subscription Management**
  - `subscription_plans` – product catalog with module flags:
    - Pre‑populated plans (e.g., Free Trial, Basic, Pro, Enterprise).
    - Boolean flags per module: `module_intake_enabled`, `module_draft_enabled`, etc.
  - `subscription_tenants` – active subscriptions linking `tenant_id` to `plan_id` and cycle dates.

- **Billing & Payments**
  - `billing_invoices` – invoice headers with `amount_due` computed as `total_amount - amount_paid` and a simple status flow: `draft → sent → paid` (or `overdue → cancelled`).
  - `billing_payments` – payment attempts, including Stripe fields like:
    - `stripe_payment_intent_id`, `stripe_charge_id`, `stripe_refund_id`.

- **Usage Metering**
  - `usage_metrics` – daily rollups per `tenant_id`, `metric_type`, and `date`.
  - Metric examples:
    - `calls_intake`, `calls_outbound`, `api_requests`, `storage_gb`, `users_active`, `documents_generated`, `sms_sent`, `emails_sent`.
  - Generated column `limit_exceeded` to flag overages when `metric_value > limit_value`.

- **System Administration**
  - `system_admin_users` – TrueVow staff roles:
    - `super_admin`, `admin`, `support`, `finance`, `readonly`.
    - `mfa_enabled BOOLEAN DEFAULT TRUE` enforced for admins.
  - `system_audit_log` – compliance trail for actions like:
    - `authentication`, `tenant_management`, `billing`, `subscription`, `security`, `configuration`, `data_access`.
  - `system_feature_flags` – gradual rollout:
    - Flags with `is_enabled_globally`, `enabled_for_tiers`, `enabled_for_tenants`.
  - `system_health_checks` – basic uptime and health tracking for core subsystems.

### 10.5 Implementation Workflow (Summary)

Canonical high‑level workflow to bring up SaaS Admin:

1. **Deploy schema to Supabase**
   - Run the `003_saas_admin_schema.sql` migration in the Supabase SQL editor.
   - Verify all tables and views are present.
2. **Configure environment variables**
   - In `.env.local` for the appropriate repo:
     - `ADMIN_SUPABASE_URL`
     - `ADMIN_SUPABASE_ANON_KEY`
     - `ADMIN_SUPABASE_SERVICE_KEY` (server‑side only).
3. **Update Supabase client(s)**
   - Ensure `adminSupabase` client points at the SaaS Admin project using the admin URL/key.
4. **Create the first tenant (scripted)**
   - Use a script like `scripts/create-tenant.ts` to:
     - Insert a row into `tenant_accounts`.
     - Attach a `subscription_tenants` row for the chosen plan.
     - Create an initial `tenant_users` owner record.
     - Insert an entry into `system_audit_log`.
5. **Build admin dashboard features**
   - Tenant status toggles, module access controls, usage limits dashboard, etc., using the tables and views above.

### 10.6 Security & Access Control (SaaS Admin)

- **Row Level Security (RLS)**
  - Enabled for key tables:
    - `tenant_accounts`, `tenant_users`, `tenant_settings`,
      `subscription_tenants`, `billing_invoices`, `billing_payments`, `usage_metrics`.
  - Example policies:
    - System admins: broad access (for internal console).
    - Tenants: limited to their own rows when building tenant‑facing views.
- **API Key Strategy**
  - Public (anon) key:
    - Very limited read‑only (e.g., `subscription_plans` for pricing pages).
  - Service role key:
    - Full read/write, used only by backend and secure scripts.
  - Tenant‑scoped keys (future):
    - Stored per tenant (e.g., hashed) for exposing tenant‑only APIs.

### 10.7 Reporting & Analytics Examples

Common queries (implemented as views or used in analytics pages):

- Monthly recurring revenue (MRR) from `view_revenue_metrics`.
- Trial conversion rate using `tenant_accounts` statuses and dates.
- Churn analysis based on `subscription_tenants` with `status = 'cancelled'`.

These reporting patterns feed directly into the **Billing** and **Analytics** pages of the SaaS Admin UI.

### 10.8 Usage Metrics & Event Types (Intake, Draft, Settle, Connect)

To support both current **Intake** workflows and future **Draft / Settle / Connect** modules, we treat `usage_metrics` (and/or `usage_events`) as a **typed event stream + daily aggregates**.

At a high level:

- **Raw events** (optional table, e.g. `usage_events`):
  - Columns: `event_id`, `tenant_id`, `event_type`, `occurred_at`, `metadata JSONB`.
  - Used for recent events tables and debugging.
- **Daily aggregates** (existing `usage_metrics` table):
  - Columns: `tenant_id`, `date`, `metric_type`, `metric_value`, `limit_value`, `limit_exceeded`.
  - Used for billing and high‑level analytics.

Recommended `event_type` / `metric_type` values by module:

- **Intake (Phase 1 – live today)**
  - `calls_intake_started`, `calls_intake_completed`
  - `intake_transfer_to_human`
  - `intake_lead_qualified`, `intake_lead_disqualified`
  - `intake_booking_created`, `intake_booking_no_show`
  - `intake_error_pipeline`, `intake_error_integration`
- **Draft (future)**
  - `draft_document_created`
  - `draft_document_accepted`, `draft_document_edited`
  - `draft_template_used:{template_code}`
- **Settle (future)**
  - `settle_offer_generated`
  - `settle_offer_accepted`, `settle_offer_rejected`
  - `settle_negotiation_cycle_completed`
- **Connect (future)**
  - `connect_referral_created`
  - `connect_referral_accepted`, `connect_referral_declined`
  - `connect_partner_payout_recorded`

These types should be used consistently:

- In the **tenant app**, when emitting usage events back to SaaS Admin.
- In **SaaS Admin analytics pages**, when grouping/filtering by module or funnel stage.
- In **billing logic**, when counting module‑specific usage for metered or add‑on pricing.

By defining these canonical event names up front, Intake analytics are immediately useful, and the Draft/Settle/Connect modules can plug into the same reporting and billing pipelines when they come online.

---

## 11. Complete SaaS Admin Feature Map & Navigation Structure

This section provides the **master feature inventory** for the SaaS Admin Platform, organized by functional area. Each item maps to:
- **Navigation location** (primary nav, secondary nav, or settings tab)
- **Database tables** (existing or to be created)
- **Implementation status** (✅ implemented, 🚧 in progress, 📋 planned)
- **Page/component path** (where it lives in the codebase)

> **Principle**: This is an **additive-only** map. Items are organized and expanded, never reduced or deleted unless explicitly redundant.

---

### 11.1 Contacts & Relationships

**Navigation**: Primary nav item → `/contacts`

**Sub-sections**:

- **a) TrueVow Staff Contacts**
  - **Purpose**: Internal TrueVow employees, admins, support staff
  - **Table**: `system_admin_users` (existing) + `contacts` (new, with `contact_type = 'truevow_staff'`)
  - **Page**: `/contacts?type=truevow-staff`
  - **Status**: 📋 Planned (Contacts page exists, needs filtering by type)

- **b) Law Firm Staff Contacts**
  - **Purpose**: Attorneys, partners, paralegals, staff at law firm tenants
  - **Table**: `tenant_users` (existing) + `contacts` (new, with `contact_type = 'law_firm_staff'`)
  - **Page**: `/contacts?type=law-firm-staff`
  - **Status**: 📋 Planned (needs integration with `tenant_users`)

- **c) Other Contacts**
  - **Purpose**: Expert witnesses, opposing counsel, referral sources, vendors, etc.
  - **Table**: `contacts` (new, with `contact_type IN ('expert_witness', 'opposing_counsel', 'referral_source', 'vendor', 'other')`)
  - **Page**: `/contacts?type=other`
  - **Status**: ✅ Implemented (Contacts page with Add Contact modal, Legal Info tab)

**Current Implementation**:
- ✅ `/contacts` page with All Contacts grid
- ✅ Add New Contact modal (Basic Info, Legal Info tabs)
- 📋 Remaining tabs: Client Details, Address, Personal Info, Employment, Family/Spouse, Financial Info, Emergency Contact, Communication, Social Media

---

### 11.2 Marketing

**Navigation**: Primary nav item → `/marketing`

**Sub-sections**:

- **a) Outreach**
  - **i) LinkedIn**
    - **Purpose**: Track LinkedIn campaigns, posts, engagement
    - **Table**: `marketing_campaigns` (new, with `channel = 'linkedin'`)
    - **Page**: `/marketing/outreach/linkedin`
    - **Status**: 📋 Planned

  - **ii) Facebook**
    - **Table**: `marketing_campaigns` (new, with `channel = 'facebook'`)
    - **Page**: `/marketing/outreach/facebook`
    - **Status**: 📋 Planned

  - **iii) Google**
    - **Table**: `marketing_campaigns` (new, with `channel = 'google'`)
    - **Page**: `/marketing/outreach/google`
    - **Status**: 📋 Planned

  - **iv) Instagram**
    - **Table**: `marketing_campaigns` (new, with `channel = 'instagram'`)
    - **Page**: `/marketing/outreach/instagram`
    - **Status**: 📋 Planned

- **b) Emails**
  - **Purpose**: Email campaigns, newsletters, drip sequences
  - **Table**: `marketing_email_campaigns` (new)
  - **Page**: `/marketing/emails`
  - **Status**: 📋 Planned

- **c) SMS**
  - **Purpose**: SMS marketing campaigns (TCPA-compliant)
  - **Table**: `marketing_sms_campaigns` (new)
  - **Page**: `/marketing/sms`
  - **Status**: 📋 Planned

- **d) WhatsApp**
  - **Table**: `marketing_whatsapp_campaigns` (new)
  - **Page**: `/marketing/whatsapp`
  - **Status**: 📋 Planned

- **e) Blogs**
  - **Purpose**: Blog post management, SEO tracking
  - **Table**: `marketing_blog_posts` (new)
  - **Page**: `/marketing/blogs`
  - **Status**: 📋 Planned

- **f) Videos**
  - **Purpose**: Video content library, YouTube/Vimeo integration
  - **Table**: `marketing_videos` (new)
  - **Page**: `/marketing/videos`
  - **Status**: 📋 Planned

**Database Schema (to be created)**:
```sql
-- marketing_campaigns
CREATE TABLE marketing_campaigns (
  campaign_id UUID PRIMARY KEY,
  campaign_name TEXT,
  channel TEXT, -- 'linkedin', 'facebook', 'google', 'instagram'
  status TEXT, -- 'draft', 'active', 'paused', 'completed'
  start_date DATE,
  end_date DATE,
  budget_amount DECIMAL,
  spend_amount DECIMAL,
  impressions INTEGER,
  clicks INTEGER,
  conversions INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

---

### 11.3 Leads & Sales

**Navigation**: Primary nav item → `/leads`

**Sub-sections**:

- **a) Leads**
  - **Purpose**: CRM module for law firm prospects (pre-tenant)
  - **Table**: `leads` (existing in `saas_admin_db`)
  - **Page**: `/leads` (✅ exists)
  - **Status**: ✅ Implemented (basic pipeline view exists)

- **b) Pipeline**
  - **Purpose**: Visual pipeline stages (New → Qualified → Negotiation → Won → Lost)
  - **Table**: `leads` (existing, `pipeline_stage` column)
  - **Page**: `/leads/pipeline` (Kanban view)
  - **Status**: 📋 Planned (enhance existing `/leads` page)

- **c) Sales**
  - **Purpose**: Inbound/outbound lead approval workflow to convert to TrueVow tenant
  - **Table**: `leads` + `tenant_accounts` (when converted)
  - **Page**: `/leads/sales`
  - **Status**: 📋 Planned

- **d) Partners**
  - **Purpose**: Partner law firms, referral networks
  - **Table**: `partners` (new)
  - **Page**: `/leads/partners`
  - **Status**: 📋 Planned

- **e) Founder Members**
  - **Purpose**: Founding member cohort management (eligibility, activity tracking, pricing)
  - **Table**: `tenant_accounts.founder_active`, `tenant_accounts.founder_start_date` (add columns)
  - **Page**: `/leads/founder-members`
  - **Status**: 📋 Planned (see Section 10.8 for billing logic)

- **f) Affiliates**
  - **Purpose**: Affiliate program management (referral tracking, payouts)
  - **Table**: `affiliates` (new)
  - **Page**: `/leads/affiliates`
  - **Status**: 📋 Planned

- **g) Territory**
  - **Purpose**: Territory-based lead/sales team distribution
  - **Table**: `territories` (new), `leads.territory_id` (FK)
  - **Page**: `/leads/territory`
  - **Status**: 📋 Planned

**Database Schema (additions needed)**:
```sql
-- Add to tenant_accounts
ALTER TABLE tenant_accounts ADD COLUMN IF NOT EXISTS founder_active BOOLEAN DEFAULT FALSE;
ALTER TABLE tenant_accounts ADD COLUMN IF NOT EXISTS founder_start_date DATE;
ALTER TABLE tenant_accounts ADD COLUMN IF NOT EXISTS founder_intro_end_date DATE;

-- partners
CREATE TABLE partners (
  partner_id UUID PRIMARY KEY,
  partner_name TEXT,
  partner_type TEXT, -- 'referral_network', 'strategic_partner', etc.
  contact_email TEXT,
  status TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- affiliates
CREATE TABLE affiliates (
  affiliate_id UUID PRIMARY KEY,
  affiliate_name TEXT,
  referral_code TEXT UNIQUE,
  commission_rate DECIMAL,
  status TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- territories
CREATE TABLE territories (
  territory_id UUID PRIMARY KEY,
  territory_name TEXT,
  region TEXT,
  assigned_team_id UUID,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

---

### 11.4 Account Settings (Tenant Configuration)

**Navigation**: Primary nav → `/tenants/[id]` or Settings → Profile/Integrations tabs

**Sub-sections**:

- **a) Law Firm Details**
  - **Purpose**: Company details for approved law firm tenants
  - **Table**: `tenant_accounts` + `tenant_settings` (existing)
  - **Page**: `/settings` → Profile tab (✅ exists)
  - **Status**: ✅ Implemented

- **b) Law Firm Timings**
  - **Purpose**: Business hours, time zones, availability windows
  - **Table**: `tenant_settings.business_hours` (JSONB, add column)
  - **Page**: `/settings` → Profile tab (add section)
  - **Status**: 📋 Planned

- **c) Law Firm Staff**
  - **Purpose**: List of attorneys, partners, staff
  - **Table**: `tenant_users` (existing)
  - **Page**: `/tenants/[id]/staff` or `/settings` → Staff tab
  - **Status**: 📋 Planned

- **d) Law Firm Staff Users**
  - **Purpose**: User accounts for staff (auth, login)
  - **Table**: `tenant_users` (existing, linked to Supabase Auth)
  - **Page**: `/tenants/[id]/staff/users`
  - **Status**: 📋 Planned

- **e) Law Firm Staff Roles**
  - **Purpose**: Role definitions (owner, admin, attorney, paralegal, staff)
  - **Table**: `tenant_user_roles` (new, or use enum in `tenant_users.role`)
  - **Page**: `/tenants/[id]/staff/roles`
  - **Status**: 📋 Planned

- **f) Law Firm Staff Permissions**
  - **Purpose**: RBAC permissions per role
  - **Table**: `tenant_user_permissions` (new)
  - **Page**: `/tenants/[id]/staff/permissions`
  - **Status**: 📋 Planned

- **g) Practice Areas**
  - **Purpose**: Practice area selection (multi-select)
  - **Table**: `tenant_settings.practice_areas` (array, existing)
  - **Page**: `/settings` → Profile tab (✅ exists)
  - **Status**: ✅ Implemented

- **h) Specialization**
  - **Purpose**: Sub-specializations within practice areas
  - **Table**: `tenant_settings.specializations` (array, add column)
  - **Page**: `/settings` → Profile tab (add field)
  - **Status**: 📋 Planned

- **i) Branches**
  - **Purpose**: Multi-location law firms (offices, practice groups)
  - **Table**: `tenant_companies` (existing, see `/companies` page)
  - **Page**: `/companies` (✅ exists)
  - **Status**: ✅ Implemented

---

### 11.5 Customer Success & Support

**Navigation**: Primary nav item → `/customer-success`

**Sub-sections**:

- **a) Customer Success**
  - **Purpose**: Health scores, onboarding progress, adoption metrics, churn risk
  - **Table**: `customer_success_metrics` (new), `tenant_accounts` (existing)
  - **Page**: `/customer-success`
  - **Status**: 📋 Planned

- **b) Customer Support**
  - **Purpose**: Support tickets, knowledge base, help center
  - **Table**: `support_tickets` (new)
  - **Page**: `/customer-success/support`
  - **Status**: 📋 Planned

**Database Schema (to be created)**:
```sql
-- customer_success_metrics
CREATE TABLE customer_success_metrics (
  metric_id UUID PRIMARY KEY,
  tenant_id UUID REFERENCES tenant_accounts(tenant_id),
  metric_date DATE,
  health_score INTEGER, -- 0-100
  onboarding_progress_pct INTEGER,
  adoption_score INTEGER,
  churn_risk_score INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- support_tickets
CREATE TABLE support_tickets (
  ticket_id UUID PRIMARY KEY,
  tenant_id UUID REFERENCES tenant_accounts(tenant_id),
  ticket_number TEXT UNIQUE,
  subject TEXT,
  status TEXT, -- 'open', 'in_progress', 'resolved', 'closed'
  priority TEXT, -- 'low', 'medium', 'high', 'urgent'
  assigned_to UUID REFERENCES system_admin_users(admin_id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);
```

---

### 11.6 Calendaring & Scheduling

**Navigation**: Primary nav item → `/scheduling` or Settings → Integrations → Calendar Connections

> **Architectural Note**:  
> **SaaS Admin owns calendar configuration** (connections, assignments, sync settings, permissions).  
> **Tenant App owns operational calendar data** (appointments, events, availability).  
> SaaS Admin may read appointment aggregates via API for monitoring, but does not store appointment records.

**Sub-sections**:

- **a) Staff Calendar**
  - **Purpose**: Per-attorney/staff calendar assignments and sync configuration
  - **Table**: `tenant_calendar_assignments` (new, in `saas_admin_db` — configuration only)
  - **Page**: `/scheduling/staff-calendars` or Settings → Integrations → Attorney Assignments tab
  - **Status**: 📋 Planned (designs exist in Replit screenshots)
  - **Data Ownership**: SaaS Admin (configuration of which calendars are assigned to which staff)

- **b) Appointments**
  - **Purpose**: Scheduled appointments view (admin-side monitoring/read-only)
  - **Table**: **None in SaaS Admin** — read from tenant app via API or event stream
  - **Page**: `/scheduling/appointments`
  - **Status**: 📋 Planned (designs exist in Replit screenshots)
  - **Data Ownership**: Tenant App (actual appointment records live in `intake_<firm>` database)
  - **Implementation**: SaaS Admin queries tenant app API or listens to `appointment_created` / `appointment_updated` events for cross-tenant analytics

- **c) Agenda**
  - **Purpose**: Daily/weekly agenda view for staff (admin-side monitoring)
  - **Table**: **None in SaaS Admin** — read from tenant app via API
  - **Page**: `/scheduling/agenda`
  - **Status**: 📋 Planned
  - **Data Ownership**: Tenant App (operational calendar data)

**Current Implementation**:
- 📋 Settings → Integrations tab exists but needs Calendar Connections suite (from Replit designs)

**Database Schema (SaaS Admin — configuration only)**:
```sql
-- tenant_calendar_assignments (CONFIGURATION ONLY)
-- This table stores which calendars are assigned to which staff, but NOT the actual appointments
CREATE TABLE tenant_calendar_assignments (
  assignment_id UUID PRIMARY KEY,
  tenant_id UUID REFERENCES tenant_accounts(tenant_id),
  user_id UUID REFERENCES tenant_users(user_id),
  calendar_provider TEXT, -- 'google', 'office365', 'cal.com'
  calendar_id TEXT, -- External calendar ID (e.g., Google Calendar ID)
  is_primary BOOLEAN DEFAULT FALSE,
  sync_enabled BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- tenant_calendar_connections (CONFIGURATION ONLY)
-- Stores OAuth tokens, connection status, last sync time
CREATE TABLE tenant_calendar_connections (
  connection_id UUID PRIMARY KEY,
  tenant_id UUID REFERENCES tenant_accounts(tenant_id),
  provider TEXT, -- 'google', 'office365', 'cal.com'
  provider_account_email TEXT,
  connection_status TEXT, -- 'connected', 'disconnected', 'error'
  oauth_token_encrypted TEXT, -- Encrypted OAuth token
  last_synced_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- tenant_calendar_sync_settings (CONFIGURATION ONLY)
-- Global sync settings per tenant
CREATE TABLE tenant_calendar_sync_settings (
  settings_id UUID PRIMARY KEY,
  tenant_id UUID REFERENCES tenant_accounts(tenant_id) UNIQUE,
  sync_frequency_minutes INTEGER DEFAULT 5,
  realtime_sync_window_hours INTEGER DEFAULT 24,
  conflict_resolution_strategy TEXT DEFAULT 'newest_wins', -- 'newest_wins', 'manual', 'tenant_wins'
  two_way_sync_enabled BOOLEAN DEFAULT TRUE,
  sync_event_details BOOLEAN DEFAULT TRUE,
  sync_reminders BOOLEAN DEFAULT TRUE,
  sync_meeting_links BOOLEAN DEFAULT TRUE,
  sync_participant_info BOOLEAN DEFAULT TRUE,
  sync_attachments BOOLEAN DEFAULT FALSE,
  sync_private_notes BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

**Tenant App Database Schema** (for reference — lives in `intake_<firm>` database):
```sql
-- appointments (OPERATIONAL DATA — lives in tenant DB)
CREATE TABLE appointments (
  appointment_id UUID PRIMARY KEY,
  staff_user_id UUID REFERENCES tenant_users(user_id),
  client_contact_id UUID, -- FK to contacts in tenant DB
  appointment_type TEXT, -- 'initial_consultation', 'follow_up', 'deposition', etc.
  start_time TIMESTAMPTZ,
  end_time TIMESTAMPTZ,
  status TEXT, -- 'scheduled', 'confirmed', 'completed', 'cancelled', 'no_show'
  location TEXT,
  notes TEXT,
  external_calendar_event_id TEXT, -- ID from Google/Office365 if synced
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- staff_availability (OPERATIONAL DATA — lives in tenant DB)
CREATE TABLE staff_availability (
  availability_id UUID PRIMARY KEY,
  staff_user_id UUID REFERENCES tenant_users(user_id),
  day_of_week INTEGER, -- 0-6 (Sunday-Saturday)
  start_time TIME,
  end_time TIME,
  is_available BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

**Data Flow**:
1. **SaaS Admin** configures calendar connections and assignments → writes to `tenant_calendar_assignments`, `tenant_calendar_connections`, `tenant_calendar_sync_settings`
2. **Tenant App** reads configuration from SaaS Admin API → uses it to sync with external calendars
3. **Tenant App** creates/updates appointments → stores in tenant DB (`appointments` table)
4. **SaaS Admin** (optional) queries tenant app API for appointment aggregates → displays in `/scheduling/appointments` for monitoring (read-only, no storage)

---

### 11.7 Financials

**Navigation**: Primary nav item → `/billing`

**Sub-sections**:

- **a) Subscriptions**
  - **Purpose**: Active subscriptions, plan changes, cancellations
  - **Table**: `subscription_tenants` (existing)
  - **Page**: `/billing/subscriptions`
  - **Status**: ✅ Implemented (basic billing page exists)

- **b) Discounts**
  - **Purpose**: Promotional discounts, coupon codes, founder pricing
  - **Table**: `billing_discounts` (new)
  - **Page**: `/billing/discounts`
  - **Status**: 📋 Planned

- **c) Upgrade**
  - **Purpose**: Plan upgrade/downgrade workflows
  - **Table**: `subscription_tenants` (existing, status changes)
  - **Page**: `/billing/upgrade` or `/settings` → Billing & Plan tab
  - **Status**: 📋 Planned (Settings → Billing tab exists, needs upgrade flow)

- **d) Billing & Invoicing**
  - **Purpose**: Invoice generation, PDFs, payment tracking
  - **Table**: `billing_invoices` (existing)
  - **Page**: `/billing/invoices`
  - **Status**: ✅ Implemented (basic billing page exists)

- **e) Payments**
  - **Purpose**: Payment transactions, Stripe integration, refunds
  - **Table**: `billing_payments` (existing)
  - **Page**: `/billing/payments`
  - **Status**: ✅ Implemented (basic billing page exists)

- **f) Disputes**
  - **Purpose**: Billing disputes, manual credits, adjustments
  - **Table**: `billing_disputes` (new)
  - **Page**: `/billing/disputes`
  - **Status**: 📋 Planned

**Database Schema (additions needed)**:
```sql
-- billing_discounts
CREATE TABLE billing_discounts (
  discount_id UUID PRIMARY KEY,
  discount_code TEXT UNIQUE,
  discount_type TEXT, -- 'percentage', 'fixed_amount'
  discount_value DECIMAL,
  applicable_plans TEXT[], -- array of plan_slugs
  valid_from DATE,
  valid_until DATE,
  max_uses INTEGER,
  used_count INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- billing_disputes
CREATE TABLE billing_disputes (
  dispute_id UUID PRIMARY KEY,
  tenant_id UUID REFERENCES tenant_accounts(tenant_id),
  invoice_id UUID REFERENCES billing_invoices(invoice_id),
  dispute_reason TEXT,
  disputed_amount DECIMAL,
  status TEXT, -- 'open', 'under_review', 'resolved', 'rejected'
  resolution_notes TEXT,
  resolved_by UUID REFERENCES system_admin_users(admin_id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);
```

---

### 11.8 Tools & Integrations

**Navigation**: Settings → Integrations tab (✅ exists)

**Sub-sections**:

- **a) Tools**
  - **Purpose**: Agent functions, calendar tools (Check Availability, Book Appointment, etc.)
  - **Table**: `tenant_integrations.tool_config` (JSONB, add column)
  - **Page**: Settings → Integrations → Tool Configuration tab
  - **Status**: 📋 Planned (designs exist in Replit screenshots)

- **b) APIs**
  - **Purpose**: API key management, webhooks, rate limits
  - **Table**: `tenant_api_keys` (new)
  - **Page**: Settings → Integrations → APIs tab
  - **Status**: 📋 Planned

- **c) Calendar**
  - **Purpose**: Calendar provider connections (Google, Office 365, Cal.com)
  - **Table**: `tenant_integrations.google_calendar_credentials` (existing)
  - **Page**: Settings → Integrations → Calendar Connections tab
  - **Status**: 📋 Planned (designs exist in Replit screenshots)

- **d) Email**
  - **Purpose**: Email provider integration (SendGrid, Mailgun, etc.)
  - **Table**: `tenant_integrations.email_provider_config` (JSONB, add column)
  - **Page**: Settings → Integrations → Email tab
  - **Status**: 📋 Planned

- **e) Phone**
  - **Purpose**: Twilio configuration (SID, auth token, phone numbers)
  - **Table**: `tenant_integrations.twilio_sid`, `tenant_integrations.twilio_auth_token` (existing)
  - **Page**: Settings → Integrations tab (✅ exists, Twilio section)
  - **Status**: ✅ Implemented

- **f) CRM**
  - **Purpose**: CRM integrations (Clio, PracticePanther, etc.)
  - **Table**: `tenant_integrations.clio_api_key` (existing)
  - **Page**: Settings → Integrations tab (✅ exists, Clio section)
  - **Status**: ✅ Implemented

- **g) Case Management**
  - **Purpose**: Case management system integrations (if needed for future modules)
  - **Table**: `tenant_integrations.case_management_config` (JSONB, add column)
  - **Page**: Settings → Integrations → Case Management tab
  - **Status**: 📋 Planned (future, if needed)

---

### 11.9 Communications & Messaging

**Navigation**: Primary nav item → `/communications`

**Sub-sections**:

- **a) Customer**
  - **Purpose**: Customer-facing communications (emails, SMS, in-app messages)
  - **Table**: `communications_log` (new)
  - **Page**: `/communications/customer`
  - **Status**: 📋 Planned

**Database Schema (to be created)**:
```sql
-- communications_log
CREATE TABLE communications_log (
  communication_id UUID PRIMARY KEY,
  tenant_id UUID REFERENCES tenant_accounts(tenant_id),
  contact_id UUID, -- FK to contacts
  channel TEXT, -- 'email', 'sms', 'whatsapp', 'in_app'
  direction TEXT, -- 'inbound', 'outbound'
  subject TEXT,
  body TEXT,
  status TEXT, -- 'sent', 'delivered', 'failed', 'read'
  sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

---

### 11.10 Interactions

**Navigation**: Primary nav item → `/interactions`

**Sub-sections**:

- **a) Task Management**
  - **Purpose**: Internal tasks, follow-ups, reminders
  - **Table**: `tasks` (new)
  - **Page**: `/interactions/tasks`
  - **Status**: 📋 Planned

- **b) Notification Center**
  - **Purpose**: System notifications, alerts, activity feed
  - **Table**: `notifications` (new)
  - **Page**: `/interactions/notifications`
  - **Status**: 📋 Planned

- **c) Tags**
  - **Purpose**: Tagging system for contacts, leads, tenants
  - **Table**: `tags` (new), `contact_tags` (junction table)
  - **Page**: `/interactions/tags`
  - **Status**: 📋 Planned

- **d) Custom Fields**
  - **Purpose**: Custom field definitions and values
  - **Table**: `custom_fields` (new), `custom_field_values` (new)
  - **Page**: `/interactions/custom-fields`
  - **Status**: 📋 Planned

**Database Schema (to be created)**:
```sql
-- tasks
CREATE TABLE tasks (
  task_id UUID PRIMARY KEY,
  tenant_id UUID REFERENCES tenant_accounts(tenant_id),
  assigned_to UUID REFERENCES system_admin_users(admin_id),
  task_title TEXT,
  task_description TEXT,
  status TEXT, -- 'todo', 'in_progress', 'completed', 'cancelled'
  due_date DATE,
  priority TEXT, -- 'low', 'medium', 'high'
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- notifications
CREATE TABLE notifications (
  notification_id UUID PRIMARY KEY,
  recipient_id UUID, -- FK to system_admin_users or tenant_users
  recipient_type TEXT, -- 'admin', 'tenant_user'
  notification_type TEXT, -- 'alert', 'info', 'warning', 'success'
  title TEXT,
  message TEXT,
  is_read BOOLEAN DEFAULT FALSE,
  action_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- tags
CREATE TABLE tags (
  tag_id UUID PRIMARY KEY,
  tag_name TEXT UNIQUE,
  tag_color TEXT,
  category TEXT, -- 'contact', 'lead', 'tenant'
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- custom_fields
CREATE TABLE custom_fields (
  field_id UUID PRIMARY KEY,
  field_name TEXT,
  field_type TEXT, -- 'text', 'number', 'date', 'select', 'multiselect'
  field_options JSONB, -- for select/multiselect
  entity_type TEXT, -- 'contact', 'lead', 'tenant'
  is_required BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

---

### 11.11 Analytics

**Navigation**: Primary nav item → `/analytics`

**Sub-sections**:

- **a) Dashboard**
  - **Purpose**: High-level analytics overview
  - **Table**: Aggregates from `usage_metrics`, `leads`, `billing_invoices`
  - **Page**: `/analytics` (✅ exists)
  - **Status**: ✅ Implemented (module-aware filters exist)

- **b) Leads**
  - **Purpose**: Lead conversion funnels, source analysis
  - **Table**: `leads` (existing)
  - **Page**: `/analytics/leads`
  - **Status**: 📋 Planned

- **c) Sales**
  - **Purpose**: Sales performance, pipeline velocity, win rates
  - **Table**: `leads` (existing, `pipeline_stage`, `converted_to_tenant_id`)
  - **Page**: `/analytics/sales`
  - **Status**: 📋 Planned

- **d) Billing**
  - **Purpose**: Revenue metrics, MRR, churn, payment trends
  - **Table**: `billing_invoices`, `billing_payments`, `subscription_tenants`
  - **Page**: `/analytics/billing`
  - **Status**: 📋 Planned

- **e) Calls**
  - **Purpose**: Call volume, success rates, latency, error rates
  - **Table**: `usage_metrics` (existing, `metric_type = 'calls_intake_*'`)
  - **Page**: `/analytics/calls`
  - **Status**: 📋 Planned

- **f) Drafts**
  - **Purpose**: Draft module usage (when live)
  - **Table**: `usage_metrics` (existing, `metric_type = 'draft_*'`)
  - **Page**: `/analytics/drafts`
  - **Status**: 📋 Planned (future module)

- **g) Reports**
  - **Purpose**: Custom reports, exports, scheduled reports
  - **Table**: `report_templates` (new), `report_runs` (new)
  - **Page**: `/analytics/reports`
  - **Status**: 📋 Planned

---

### 11.12 Modules

**Navigation**: Primary nav item → `/modules`

**Sub-sections**:

- **a) Intake**
  - **Purpose**: Intake module overview, configuration, health
  - **Table**: `tenant_settings.modules.intake` (existing)
  - **Page**: `/modules/intake`
  - **Status**: ✅ Implemented (Modules page exists, shows Intake as live)

- **b) Draft**
  - **Purpose**: Draft module (future)
  - **Table**: `tenant_settings.modules.draft` (existing)
  - **Page**: `/modules/draft`
  - **Status**: ✅ Implemented (Modules page shows Draft as reserved)

- **c) Settle**
  - **Purpose**: Settle module (future)
  - **Table**: `tenant_settings.modules.settle` (existing)
  - **Page**: `/modules/settle`
  - **Status**: ✅ Implemented (Modules page shows Settle as reserved)

- **d) Connect**
  - **Purpose**: Connect module (future)
  - **Table**: `tenant_settings.modules.connect` (existing)
  - **Page**: `/modules/connect`
  - **Status**: ✅ Implemented (Modules page shows Connect as reserved)

- **e) Verify**
  - **Purpose**: Verify module (future, if applicable)
  - **Table**: `tenant_settings.modules.verify` (add column if needed)
  - **Page**: `/modules/verify`
  - **Status**: 📋 Planned (add to Modules page if this is a real module)

---

### 11.13 Tenants

**Navigation**: Primary nav item → `/tenants`

**Sub-sections**:

- **a) Cluster Admin**
  - **Purpose**: Multi-tenant cluster management, resource allocation
  - **Table**: `tenant_app_instances` (existing)
  - **Page**: `/tenants/cluster-admin`
  - **Status**: 📋 Planned

- **b) Customer Profile**
  - **Purpose**: Individual tenant detail view
  - **Table**: `tenant_accounts`, `subscription_tenants`, `tenant_settings` (all existing)
  - **Page**: `/tenants/[id]` (✅ exists)
  - **Status**: ✅ Implemented

  **Sub-sections of Customer Profile**:

  - **i) Agent Script Builder**
    - **Purpose**: FSM script configuration (deterministic, no LLM)
    - **Table**: `tenant_fsm_config` (new, JSONB)
    - **Page**: `/tenants/[id]/agent-script-builder`
    - **Status**: 📋 Planned

  - **ii) Integration**
    - **Purpose**: Tenant-specific integrations
    - **Table**: `tenant_integrations` (existing)
    - **Page**: `/tenants/[id]/integrations` or Settings → Integrations
    - **Status**: ✅ Implemented (Settings → Integrations tab exists)

  - **iii) Compliance**
    - **Purpose**: Tenant compliance settings
    - **Table**: `tenant_compliance` (existing)
    - **Page**: `/tenants/[id]/compliance` or Settings → Compliance tab
    - **Status**: ✅ Implemented (Settings → Compliance tab exists)

  - **iv) STT & TTS (Voice)**
    - **Purpose**: Speech-to-text and text-to-speech configuration
    - **Table**: `tenant_settings.voice_preference`, `tenant_settings.vad_sensitivity` (existing)
    - **Page**: `/tenants/[id]/voice` or Settings → Voice & AI tab
    - **Status**: ✅ Implemented (Settings → Voice & AI tab exists)

  - **v) Subscription Plan**
    - **Purpose**: Current plan, usage, limits
    - **Table**: `subscription_tenants`, `subscription_plans` (existing)
    - **Page**: `/tenants/[id]/subscription` or Settings → Billing & Plan tab
    - **Status**: ✅ Implemented (Settings → Billing & Plan tab exists)

  - **vi) Billing**
    - **Purpose**: Invoices, payments, disputes
    - **Table**: `billing_invoices`, `billing_payments` (existing)
    - **Page**: `/tenants/[id]/billing` or `/billing`
    - **Status**: ✅ Implemented (Billing page exists)

  - **vii) Notifications**
    - **Purpose**: Notification routing rules
    - **Table**: `tenant_notifications` (existing)
    - **Page**: `/tenants/[id]/notifications` or Settings → Notifications tab
    - **Status**: ✅ Implemented (Settings → Notifications tab exists)

- **c) Snapshot**
  - **Purpose**: Tenant health snapshot, quick stats
  - **Table**: Aggregates from multiple tables
  - **Page**: `/tenants/[id]/snapshot`
  - **Status**: 📋 Planned

---

### 11.14 Organization

**Navigation**: Primary nav item → `/organization` or Settings → Organization

**Sub-sections**:

- **a) Teams**
  - **Purpose**: Internal TrueVow teams (Sales, Support, Engineering, etc.)
  - **Table**: `organization_teams` (new)
  - **Page**: `/organization/teams`
  - **Status**: 📋 Planned

- **b) Users**
  - **Purpose**: System admin users (TrueVow staff)
  - **Table**: `system_admin_users` (existing)
  - **Page**: `/organization/users`
  - **Status**: 📋 Planned

- **c) Role**
  - **Purpose**: Role definitions for system admin users
  - **Table**: `system_admin_roles` (new, or use enum in `system_admin_users.role`)
  - **Page**: `/organization/roles`
  - **Status**: 📋 Planned

- **d) Permissions**
  - **Purpose**: RBAC permissions for system admin roles
  - **Table**: `system_admin_permissions` (new)
  - **Page**: `/organization/permissions`
  - **Status**: 📋 Planned

- **e) Territory Admin**
  - **Purpose**: Territory management for sales/leads distribution
  - **Table**: `territories` (new, see Section 11.3.g)
  - **Page**: `/organization/territory-admin`
  - **Status**: 📋 Planned

**Database Schema (to be created)**:
```sql
-- organization_teams
CREATE TABLE organization_teams (
  team_id UUID PRIMARY KEY,
  team_name TEXT,
  team_type TEXT, -- 'sales', 'support', 'engineering', 'customer_success'
  manager_id UUID REFERENCES system_admin_users(admin_id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- system_admin_roles (if not using enum)
CREATE TABLE system_admin_roles (
  role_id UUID PRIMARY KEY,
  role_name TEXT UNIQUE, -- 'super_admin', 'admin', 'support', 'sales', 'finance', 'readonly'
  role_description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- system_admin_permissions
CREATE TABLE system_admin_permissions (
  permission_id UUID PRIMARY KEY,
  permission_name TEXT UNIQUE,
  resource_type TEXT, -- 'tenant', 'billing', 'analytics', 'settings'
  action TEXT, -- 'read', 'write', 'delete', 'admin'
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

---

### 11.15 Settings

**Navigation**: Primary nav item → `/settings`

**Sub-sections**:

- **a) Security**
  - **Purpose**: Security settings, MFA, password policies, audit logs
  - **Table**: `system_admin_users.mfa_enabled`, `system_audit_log` (existing)
  - **Page**: `/settings/security`
  - **Status**: 📋 Planned

**Current Implementation**:
- ✅ `/settings` page exists with tabs: Profile, Integrations, Compliance, Voice & AI, Notifications, Billing & Plan
- 📋 Needs: Security tab, Organization tab (if moved from separate nav)

---

### 11.16 Navigation Structure Summary

**Primary Navigation** (Sidebar):
1. Dashboard (`/`)
2. Leads & Pipeline (`/leads`)
3. Tenants (`/tenants`)
4. Companies (`/companies`)
5. Contacts & Relationships (`/contacts`)
6. Modules (`/modules`)
7. Marketing (`/marketing`) — 📋 Planned
8. Customer Success (`/customer-success`) — 📋 Planned
9. Calendaring & Scheduling (`/scheduling`) — 📋 Planned
10. Financials (`/billing`)
11. Communications (`/communications`) — 📋 Planned
12. Interactions (`/interactions`) — 📋 Planned
13. Analytics (`/analytics`)
14. Organization (`/organization`) — 📋 Planned
15. Settings (`/settings`)

**Secondary Navigation** (within pages):
- Contacts: Overview, All Contacts, Network Map (stub), Groups (stub), Duplicates (stub)
- Tenants: Overview, [Tenant Detail], Cluster Admin
- Analytics: Dashboard, Leads, Sales, Billing, Calls, Drafts, Reports
- Settings: Profile, Integrations, Compliance, Voice & AI, Notifications, Billing & Plan, Security (planned)

---

### 11.17 Implementation Priority (Recommended)

**Phase 2.1 (Current Sprint)**:
- ✅ Contacts & Relationships (basic grid + Add Contact modal)
- ✅ Modules overview page
- ✅ Settings tabs (Profile, Integrations, Compliance, Voice & AI, Notifications, Billing & Plan)

**Phase 2.2 (Next Sprint)**:
- 📋 Calendar Connections suite (Settings → Integrations → Calendar Connections, Attorney Assignments, Tool Configuration, Sync Settings, User Access)
- 📋 Appointments & Scheduling shell (`/scheduling`)
- 📋 Contacts Dashboard (Overview tab with metrics cards)

**Phase 2.3 (Future)**:
- 📋 Marketing module (`/marketing`)
- 📋 Customer Success & Support (`/customer-success`)
- 📋 Interactions (Tasks, Notifications, Tags, Custom Fields)
- 📋 Organization management (`/organization`)

---

This mapping serves as the **master reference** for all SaaS Admin features. Each item is either implemented, planned with a clear path, or documented for future work. Nothing is deleted or reduced—only organized and expanded for clarity.

---

## 12. Complete Implementation Status & Integration Guide

### 12.1 Implementation Status Summary

**Status Legend:**
- ✅ **Implemented** - Fully built, tested, and ready for backend integration
- 📋 **Planned** - Designed but not yet implemented
- 🔄 **In Progress** - Currently being developed

### 12.2 Fully Implemented Features (50+ Pages)

#### 12.2.1 Leads & Pipeline (4/4) ✅
- **Partners** (`/leads/partners`) - Partner law firms, referral networks management
- **Founder Members** (`/leads/founder-members`) - Founding member cohort management with activity tracking
- **Affiliates** (`/leads/affiliates`) - Affiliate program management, referral tracking, payouts
- **Sales** (`/sales`) - Inbound/outbound lead approval workflow to convert to tenants

#### 12.2.2 Marketing (7/7) ✅
- **Overview** (`/marketing`) - Marketing hub with channel performance
- **Outreach** (`/marketing/outreach/linkedin`, `/facebook`, `/google`, `/instagram`) - Campaign tracking
- **Emails** (`/marketing/emails`) - Email campaigns, newsletters, drip sequences
- **SMS** (`/marketing/sms`) - TCPA-compliant SMS marketing campaigns
- **WhatsApp** (`/marketing/whatsapp`) - WhatsApp campaign management
- **Blogs** (`/marketing/blogs`) - Blog post management, SEO tracking
- **Videos** (`/marketing/videos`) - Video content library, YouTube/Vimeo integration

#### 12.2.3 Tenants (4/4) ✅
- **Overview** (`/tenants`) - Central dashboard for tenant management
- **Cluster Admin** (`/tenants/cluster-admin`) - Multi-tenant cluster management, resource allocation
- **Agent Script Builder** (`/tenants/agent-script-builder`) - FSM script builder UI for intake flows
- **Snapshot** (`/tenants/snapshot`) - Tenant state snapshots, audit trails, version history

#### 12.2.4 Companies (1/1) ✅
- **Companies** (`/companies`) - Multi-firm management interface for tenant users

#### 12.2.5 Contacts & Relationships (1/1) ✅
- **Contacts** (`/contacts`) - Complete contact management with Airtable-style grid, full Add Contact modal with all tabs (Basic Info, Legal Info, Client Details, Address, Personal Info, Employment, Family/Spouse, Financial Info, Emergency Contact, Communication, Social Media)

#### 12.2.6 Appointments & Schedule (1/1) ✅
- **Appointments** (`/appointments`) - Day/Week/Month views, scheduled/pending appointments, staff calendars, event types, Add/Edit Appointment modal

#### 12.2.7 Account Settings (5/5) ✅
- **Law Firm Timings** (`/settings/timings`) - Business hours, time zones, availability windows
- **Law Firm Staff** (`/settings/staff`) - Staff management (attorneys, partners, paralegals, admin)
- **Practice Areas** (`/settings/practice-areas`) - Practice area hierarchy management
- **Specialization** (`/settings/specialization`) - Specialization management within practice areas
- **Branches** (`/settings/branches`) - Multi-branch law firm management

#### 12.2.8 Customer Success & Support (2/2) ✅
- **Customer Success** (`/customer-success`) - Success dashboard, health scores, retention metrics
- **Customer Support** (`/customer-support`) - Support tickets, ticket management, SLA tracking

#### 12.2.9 Financials (5/5) ✅
- **Subscriptions** (`/billing/subscriptions`) - Subscription management, plan changes, upgrades/downgrades
- **Discounts** (`/billing/discounts`) - Discount code management, promotional pricing
- **Upgrade** (`/billing/upgrade`) - Upgrade workflow UI for tenant plan changes
- **Payments** (`/billing/payments`) - Payment tracking, payment methods, failed payment handling
- **Disputes** (`/billing/disputes`) - Billing dispute management, resolution workflow

#### 12.2.10 Tools & Integrations (5/5) ✅
- **Tools** (`/tools`) - Tool configuration, enable/disable, settings
- **API Keys** (`/tools/api-keys`) - API key generation, management, rotation
- **Email Integration** (`/tools/email`) - Email integration settings, SMTP configuration (SendGrid)
- **Phone Integration** (`/tools/phone`) - Phone integration settings (Twilio)
- **CRM Integration** (`/tools/crm`) - CRM integration settings (Clio, PracticePanther, MyCase, FileVine)

#### 12.2.11 Communications & Messaging (1/1) ✅
- **Communications Log** (`/communications/log`) - Communications log, message history, templates

#### 12.2.12 Interactions (4/4) ✅
- **Task Management** (`/interactions/tasks`) - Task creation, assignment, tracking, completion
- **Notification Center** (`/interactions/notifications`) - Central notification hub
- **Tags** (`/interactions/tags`) - Tag management, tag assignment to leads/tenants/contacts
- **Custom Fields** (`/interactions/custom-fields`) - Custom field creation, field types, field assignment

#### 12.2.13 Analytics (7/7) ✅
- **Dashboard** (`/analytics`) - Module-aware analytics with filters
- **Leads** (`/analytics/leads`) - Lead source analytics, conversion funnels, lead quality metrics
- **Sales** (`/analytics/sales`) - Sales performance, pipeline analytics, win/loss analysis
- **Billing** (`/analytics/billing`) - Revenue analytics, MRR trends, churn analysis
- **Calls** (`/analytics/calls`) - Call volume, success rates, latency metrics, call quality
- **Drafts** (`/analytics/drafts`) - Draft module analytics (stub for future module)
- **Reports** (`/analytics/reports`) - Report generation, custom reports, scheduled reports

#### 12.2.14 Organization (1/1) ✅
- **Organization** (`/organization`) - Teams, Users, Roles, Permissions, Territories management

#### 12.2.15 Settings (6/6) ✅
- **Profile** (`/settings?tab=profile`) - Tenant profile settings
- **Integrations** (`/settings?tab=integrations`) - Calendar Connections suite (5 sub-tabs), Attorney Assignments, Tool Configuration, Sync Settings, User Access
- **Compliance** (`/settings?tab=compliance`) - TCPA, HIPAA, UPL, engagement letter management
- **Voice & AI** (`/settings?tab=voice-ai`) - Voice selection, VAD sensitivity, deterministic FSM messaging
- **Notifications** (`/settings?tab=notifications`) - Recipients & Channels, Routing Rules
- **Billing & Plan** (`/settings?tab=billing`) - Current plan, usage meter, plan features, Modules card

#### 12.2.16 Modules (1/1) ✅
- **Modules** (`/modules`) - Product modules overview (Intake, Draft, Settle, Connect)

---

### 12.3 Navigation Structure (Complete)

**Primary Navigation** (Sidebar - `components/layout/Sidebar.tsx`):
1. Dashboard (`/`)
2. Leads & Pipeline (`/leads`)
3. Sales (`/sales`)
4. Marketing (`/marketing`)
5. Tenants (`/tenants`)
6. Companies (`/companies`)
7. Contacts & Relationships (`/contacts`)
8. Appointments & Schedule (`/appointments`)
9. Customer Success (`/customer-success`)
10. Customer Support (`/customer-support`)
11. Organization (`/organization`)
12. Modules (`/modules`)
13. Billing (`/billing`)
14. Analytics (`/analytics`)
15. Settings (`/settings`)

**Secondary Navigation** (within pages):
- **Analytics**: Dashboard, Leads, Sales, Billing, Calls, Drafts, Reports
- **Settings**: Profile, Integrations, Compliance, Voice & AI, Notifications, Billing & Plan
- **Billing**: Subscriptions, Discounts, Upgrade, Payments, Disputes
- **Tools**: Tools, API Keys, Email, Phone, CRM
- **Interactions**: Tasks, Notifications, Tags, Custom Fields
- **Leads**: Partners, Founder Members, Affiliates
- **Marketing**: Overview, Outreach (LinkedIn, Facebook, Google, Instagram), Emails, SMS, WhatsApp, Blogs, Videos

---

### 12.4 Integration Points for Tenant App Team

#### 12.4.1 Configuration API Endpoints

The Tenant App should read configuration from SaaS Admin via secure API endpoints:

**Base URL**: `https://admin.truevow.com/api/v1` (or environment-specific)

**1. Get Tenant Configuration**
```
GET /tenants/{tenant_id}/config
Authorization: Bearer {tenant_api_key}

Response:
{
  "tenant_id": "uuid",
  "firm_name": "string",
  "plan": {
    "type": "solo_standard" | "solo_founding" | "free_webchat",
    "features": {
      "phone_intake": boolean,
      "web_chat": boolean,
      "web_voice": boolean,
      "sms": boolean
    },
    "limits": {
      "monthly_free_bookings": number,
      "max_bookings_per_month": number | null
    }
  },
  "integrations": {
    "twilio": {
      "account_sid": "string",
      "auth_token": "string",
      "phone_number": "string"
    },
    "calendar": {
      "provider": "google" | "office365" | "calcom",
      "calendar_id": "string",
      "sync_enabled": boolean
    },
    "crm": {
      "provider": "clio" | "practicepanther" | "mycase" | null,
      "api_key": "string",
      "sync_enabled": boolean
    }
  },
  "compliance": {
    "tcpa_consent_text": "string",
    "tcpa_consent_required": boolean,
    "hipaa_redaction_enabled": boolean,
    "upl_disclaimer": "string",
    "engagement_letter_url": "string | null"
  },
  "voice": {
    "voice_id": "string",
    "vad_sensitivity": number,
    "language": "en" | "es"
  },
  "notifications": {
    "recipients": [
      {
        "email": "string",
        "channels": {
          "email": boolean,
          "sms": boolean,
          "in_app": boolean
        }
      }
    ],
    "rules": [
      {
        "event_type": "string",
        "enabled": boolean,
        "conditions": object
      }
    ]
  }
}
```

**2. Get FSM Script Configuration**
```
GET /tenants/{tenant_id}/fsm-script
Authorization: Bearer {tenant_api_key}

Response:
{
  "version": "string",
  "states": [
    {
      "id": "string",
      "name": "string",
      "type": "prompt" | "condition" | "action" | "endpoint",
      "content": "string",
      "next_node_id": "string | null"
    }
  ]
}
```

#### 12.4.2 Usage Event Emission

The Tenant App must emit usage events to SaaS Admin for billing and analytics:

**Endpoint**: `POST /usage-events`
**Authentication**: Bearer token (tenant-specific API key)

**Event Types** (Canonical):
```typescript
// Intake Module Events
'CALL_STARTED'
'CALL_COMPLETED'
'CALL_FAILED'
'CALL_QUALIFIED'
'BOOKING_CREATED'
'BOOKING_CANCELLED'
'LEAD_QUALIFIED'
'LEAD_DISQUALIFIED'
'SMS_SENT'
'SMS_DELIVERED'
'SMS_FAILED'
'WEB_CHAT_STARTED'
'WEB_CHAT_COMPLETED'
'WEB_VOICE_STARTED'
'WEB_VOICE_COMPLETED'

// Draft Module Events (Future)
'DOCUMENT_GENERATED'
'DOCUMENT_SENT'
'TEMPLATE_USED'

// Settle Module Events (Future)
'SETTLEMENT_OFFER_CREATED'
'SETTLEMENT_OFFER_ACCEPTED'
'SETTLEMENT_OFFER_REJECTED'

// Connect Module Events (Future)
'CONNECTION_REQUESTED'
'CONNECTION_ESTABLISHED'
```

**Event Payload**:
```json
{
  "tenant_id": "uuid",
  "event_type": "CALL_COMPLETED",
  "module": "intake",
  "timestamp": "2025-01-19T10:30:00Z",
  "metadata": {
    "call_duration_seconds": 180,
    "call_quality_score": 0.95,
    "latency_ms": 520,
    "booking_id": "uuid | null",
    "lead_id": "uuid | null",
    "qualified": boolean
  }
}
```

**Response**:
```json
{
  "event_id": "uuid",
  "status": "recorded",
  "billing_applicable": boolean
}
```

#### 12.4.3 Calendar Data Ownership

**SaaS Admin Stores** (Configuration):
- `tenant_calendar_assignments` - Which attorneys have which calendars
- `tenant_calendar_connections` - Connected calendar providers (Google, Office 365, Cal.com)
- `tenant_calendar_sync_settings` - Sync frequency, conflict resolution, two-way sync

**Tenant App Stores** (Operational):
- `appointments` - Individual appointment records
- `staff_availability` - Staff availability windows
- `calendar_events` - Synced calendar events

**Integration Pattern**:
1. Tenant App reads calendar configuration from SaaS Admin API
2. Tenant App manages operational calendar data in its own database
3. Tenant App can optionally sync appointment aggregates back to SaaS Admin for monitoring (via usage events or dedicated endpoint)

#### 12.4.4 Compliance Data Flow

**TCPA Consent**:
- SaaS Admin stores: `tenant_compliance.tcpa_consent_text`, `tcpa_consent_expires_at`
- Tenant App reads: TCPA consent text and expiration from SaaS Admin
- Tenant App enforces: TCPA consent collection during intake
- Tenant App emits: `TCPA_CONSENT_COLLECTED` event to SaaS Admin

**HIPAA Redaction**:
- SaaS Admin stores: `tenant_compliance.hipaa_redaction_enabled`
- Tenant App reads: HIPAA redaction setting from SaaS Admin
- Tenant App enforces: Medical data redaction in transcripts/storage

**UPL Disclaimer**:
- SaaS Admin stores: `tenant_compliance.upl_disclaimer`
- Tenant App reads: UPL disclaimer text from SaaS Admin
- Tenant App displays: UPL disclaimer in appropriate UI contexts

---

### 12.5 Data Models & Mock Data Structures

#### 12.5.1 TypeScript Interfaces (Reference for Tenant App Team)

All mock data in SaaS Admin follows these TypeScript interfaces. Tenant App should align data structures accordingly:

**Tenant Configuration**:
```typescript
interface TenantConfig {
  id: string
  firmName: string
  slug: string
  status: 'trial' | 'active' | 'at_risk' | 'suspended' | 'cancelled'
  planType: 'free_webchat' | 'solo_standard' | 'solo_founding'
  createdAt: string
  onboardingComplete: boolean
}
```

**Usage Event**:
```typescript
interface UsageEvent {
  id: string
  tenantId: string
  eventType: string
  module: 'intake' | 'draft' | 'settle' | 'connect'
  timestamp: string
  metadata: Record<string, any>
}
```

**Calendar Assignment**:
```typescript
interface CalendarAssignment {
  id: string
  tenantId: string
  attorneyId: string
  calendarProvider: 'google' | 'office365' | 'calcom'
  calendarId: string
  isPrimary: boolean
}
```

**Compliance Settings**:
```typescript
interface ComplianceSettings {
  tenantId: string
  tcpaConsentText: string
  tcpaConsentExpiresAt?: string
  hipaaRedactionEnabled: boolean
  uplDisclaimer: string
  engagementLetterUrl?: string
}
```

#### 12.5.2 Database Schema Alignment

**SaaS Admin Tables** (Tenant App should NOT duplicate):
- `core_tenants` / `tenant_accounts` - Firm identity
- `subscription_tenants` - Plan and billing
- `tenant_settings` - Configuration
- `tenant_integrations` - Integration credentials
- `tenant_compliance` - Compliance settings
- `usage_events` - Usage metrics (written by Tenant App)

**Tenant App Tables** (Operational data):
- `leads` - Individual lead records
- `appointments` - Appointment records
- `calls` - Call logs and transcripts
- `bookings` - Booking records
- `contacts` - Contact records (firm-specific)
- `fsm_state_history` - FSM execution history

---

### 12.6 UI/UX Patterns & Design System

#### 12.6.1 Design System: Saaste v2.0.0

**Token Usage**: All UI components use `tv-*` Tailwind tokens exclusively:
- `tv-bg-primary`, `tv-bg-secondary` - Background colors
- `tv-text-primary`, `tv-text-secondary` - Text colors
- `tv-accent-primary`, `tv-accent-secondary` - Accent colors
- `tv-border` - Border colors
- `tv-accent-warning` - Warning/alert colors

**Components**:
- **Pill Buttons**: `rounded-pill` class for all buttons
- **Cards**: `rounded-lg border border-tv-border bg-tv-bg-secondary shadow-soft`
- **Status Pills**: Color-coded badges for status indicators
- **Tables**: Alternating row colors, hover states
- **Modals**: Full-screen overlays with `tv-*` styling

**Tenant App Alignment**: Tenant App should use the same design system tokens for consistency.

#### 12.6.2 Common UI Patterns

**1. Filter Bars**:
- Horizontal chip-based filters
- Active state: `border-tv-accent-primary bg-tv-accent-primary/15 text-tv-accent-primary`
- Inactive state: `border-tv-border bg-tv-bg-secondary text-tv-text-secondary`

**2. Data Tables**:
- Header: `bg-tv-bg-primary/60`
- Rows: Alternating `bg-tv-bg-primary` and `bg-tv-bg-secondary/60`
- Hover: `hover:bg-tv-bg-secondary`

**3. Stats Cards**:
- Grid layout: `grid grid-cols-1 gap-4 md:grid-cols-3` or `md:grid-cols-4`
- Card: `rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft`

**4. Status Indicators**:
- Success: `bg-emerald-500/10 text-emerald-300`
- Warning: `bg-tv-accent-warning/10 text-tv-accent-warning`
- Error: `bg-red-500/10 text-red-300`
- Info: `bg-blue-500/10 text-blue-300`

---

### 12.7 Compliance & Security Requirements

#### 12.7.1 Zero-Knowledge Architecture

**Tenant App Must**:
- Never send raw audio to SaaS Admin
- Delete raw audio after transcription (configurable retention)
- Only send usage events (not call content) to SaaS Admin
- Store transcripts only if explicitly configured by tenant

**SaaS Admin Must**:
- Never request raw audio or transcripts from Tenant App
- Only aggregate usage metrics and billing data
- Respect tenant data sovereignty

#### 12.7.2 Deterministic FSM (No LLM)

**Critical**: Both SaaS Admin and Tenant App must explicitly state:
- "TrueVow uses deterministic FSMs only — no generative AI, LLMs, or ML"
- All decision logic is pre-scripted and auditable
- LLM toggle in UI is **always disabled** with explanatory tooltip

**Tenant App FSM**:
- Reads FSM script from SaaS Admin API
- Executes deterministic state transitions
- No LLM calls in execution path
- All prompts are pre-defined in FSM script

#### 12.7.3 TCPA Compliance

**Requirements**:
- TCPA consent text stored in SaaS Admin (`tenant_compliance.tcpa_consent_text`)
- Tenant App must display consent text during intake
- Tenant App must collect explicit consent before SMS/phone contact
- Consent expiration tracked in SaaS Admin
- SaaS Admin alerts when consent expires

#### 12.7.4 HIPAA Compliance

**Requirements**:
- HIPAA redaction toggle in SaaS Admin (`tenant_compliance.hipaa_redaction_enabled`)
- Tenant App must redact medical data if enabled
- Redaction rules defined in Tenant App (not SaaS Admin)
- SaaS Admin never receives redacted or unredacted medical data

#### 12.7.5 Bar Compliance (UPL)

**Requirements**:
- UPL disclaimer stored in SaaS Admin (`tenant_compliance.upl_disclaimer`)
- Tenant App must display UPL disclaimer in appropriate contexts
- Engagement letter URL stored in SaaS Admin
- Tenant App links to engagement letter when required

---

### 12.8 Testing & Validation

#### 12.8.1 Integration Testing Checklist

**Tenant App Team Should Test**:
1. ✅ Configuration API: Can read tenant config from SaaS Admin
2. ✅ Usage Events: Can emit events to SaaS Admin successfully
3. ✅ Calendar Sync: Can read calendar assignments from SaaS Admin
4. ✅ Compliance: Can read and apply compliance settings
5. ✅ FSM Script: Can load and execute FSM script from SaaS Admin
6. ✅ Error Handling: Handles SaaS Admin API failures gracefully

**SaaS Admin Team Should Test**:
1. ✅ Configuration API: Returns correct config for each tenant
2. ✅ Usage Events: Receives and processes events correctly
3. ✅ Billing: Calculates usage-based billing from events
4. ✅ Analytics: Aggregates usage data correctly
5. ✅ Compliance: Alerts on compliance violations

#### 12.8.2 Mock Data Alignment

**SaaS Admin Mock Data** (for development):
- Located in each page component (e.g., `MOCK_TENANTS`, `MOCK_USAGE_EVENTS`)
- TypeScript interfaces defined inline
- Matches database schema structure

**Tenant App Mock Data** (should align):
- Use same TypeScript interfaces where applicable
- Mock API responses should match SaaS Admin API contracts
- Test with same tenant IDs for consistency

---

### 12.9 Deployment & Environment Configuration

#### 12.9.1 Environment Variables

**SaaS Admin**:
```
NEXT_PUBLIC_API_URL=https://admin.truevow.com
SUPABASE_URL=...
SUPABASE_ANON_KEY=...
STRIPE_SECRET_KEY=...
TWILIO_ACCOUNT_SID=...
SENDGRID_API_KEY=...
```

**Tenant App** (should configure):
```
SAAS_ADMIN_API_URL=https://admin.truevow.com/api/v1
TENANT_API_KEY=... (per-tenant, from SaaS Admin)
TENANT_ID=... (from SaaS Admin)
```

#### 12.9.2 API Versioning

**Current Version**: `v1`
**Base Path**: `/api/v1`

**Future Versions**: `/api/v2`, `/api/v3`, etc.

**Tenant App Should**:
- Specify API version in requests
- Handle version deprecation gracefully
- Support multiple API versions during transition

---

### 12.10 Support & Troubleshooting

#### 12.10.1 Common Integration Issues

**Issue**: Tenant App cannot read configuration
- **Check**: API key is valid and not expired
- **Check**: Tenant ID matches between systems
- **Check**: Network connectivity to SaaS Admin API

**Issue**: Usage events not appearing in SaaS Admin
- **Check**: Event payload matches schema
- **Check**: Authentication token is valid
- **Check**: Event type is in canonical list
- **Check**: SaaS Admin API is processing events

**Issue**: Calendar sync not working
- **Check**: Calendar provider credentials in SaaS Admin
- **Check**: Calendar assignment exists for attorney
- **Check**: Sync settings are enabled

#### 12.10.2 Debugging Tools

**SaaS Admin**:
- `/analytics` - View usage events in real-time
- `/tenants/[id]` - View tenant configuration
- `/tools/api-keys` - Manage API keys

**Tenant App** (should implement):
- Configuration cache with TTL
- Event queue for offline scenarios
- Retry logic for failed API calls
- Logging for all SaaS Admin API interactions

---

### 12.11 Future Enhancements

#### 12.11.1 Planned Features

**Phase 2.4**:
- Real-time WebSocket connections for live updates
- Advanced analytics dashboards
- Automated compliance reporting
- Multi-region deployment support

**Phase 3** (Draft, Settle, Connect Modules):
- Module-specific configuration UI
- Module-specific analytics
- Cross-module workflows

#### 12.11.2 API Enhancements

**Planned Endpoints**:
- `GET /tenants/{tenant_id}/health` - Tenant health check
- `POST /tenants/{tenant_id}/impersonate` - Support impersonation
- `GET /usage-events/stream` - Real-time event stream
- `POST /tenants/{tenant_id}/snapshot` - Create configuration snapshot

---

## 13. Developer Quick Reference

### 13.1 Key Files & Locations

**SaaS Admin**:
- Pages: `app/(dashboard)/[feature]/page.tsx`
- Components: `components/`
- Layout: `app/(dashboard)/layout.tsx`
- Sidebar: `components/layout/Sidebar.tsx`
- Documentation: `docs/TrueVow-Complete-System-Documentation-Phase2.md`

**Tenant App** (reference):
- Should mirror structure where applicable
- API client: Should implement SaaS Admin API client
- Configuration: Should cache SaaS Admin config

### 13.2 Code Standards

**TypeScript**:
- Strict mode enabled
- All interfaces exported
- No `any` types (use `unknown` if needed)

**Styling**:
- `tv-*` tokens only (no legacy classes)
- Tailwind CSS with JIT compilation
- Responsive: Mobile-first approach

**Testing**:
- Unit tests for utilities
- Integration tests for API endpoints
- E2E tests for critical flows

---

**Document Version**: 2.0  
**Last Updated**: 2025-01-19  
**Maintained By**: TrueVow Engineering Team

This document is the **single source of truth** for Phase 2 SaaS Admin Platform development and integration with the Tenant Application.

