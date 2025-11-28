# TrueVow SaaS Administration - Complete System Documentation

**Version**: 2.2  
**Last Updated**: January 19, 2025  
**Status**: Production Ready ✅

---

## 📋 Table of Contents

1. [System Overview](#system-overview)
2. [Architecture](#architecture)
3. [Core Features](#core-features)
4. [Integrations](#integrations)
5. [API Reference](#api-reference)
6. [Database Schema](#database-schema)
7. [Security & Authentication](#security--authentication)
8. [Deployment](#deployment)
9. [Development Guide](#development-guide)

---

## System Overview

The TrueVow SaaS Administration platform is a comprehensive internal management system for:
- Tenant/Law Firm Management
- Customer Support & Shared Inbox
- Sales & Lead Management
- Marketing Automation
- Billing & Subscription Management
- Analytics & Reporting

**Tech Stack**:
- **Frontend**: Next.js 14, React, TypeScript, Tailwind CSS
- **Backend**: Next.js API Routes, Supabase/PostgreSQL
- **Authentication**: Supabase Auth with RBAC
- **Real-time**: WebSockets, Supabase Realtime
- **Database**: PostgreSQL (Supabase)

---

## Architecture

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    SaaS Admin Frontend                   │
│  (Next.js, React, TypeScript, Tailwind CSS)              │
└──────────────────────┬──────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────┐
│              Next.js API Routes (Backend)                │
│  - Authentication & Authorization                        │
│  - Business Logic                                       │
│  - Integration Handlers                                 │
└──────────────────────┬──────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────┐
│              Supabase (PostgreSQL + Auth)                │
│  - Multi-tenant Database                                │
│  - Row-Level Security                                   │
│  - Real-time Subscriptions                              │
└──────────────────────┬──────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────┐
│              External Integrations                       │
│  - Google File Search (RAG)                              │
│  - Twilio (Phone Provisioning)                          │
│  - CRM Systems (Clio, CasePeer, etc.)                    │
└─────────────────────────────────────────────────────────┘
```

### Key Design Principles

1. **Multi-Tenant Architecture**: Complete data isolation per tenant
2. **Role-Based Access Control (RBAC)**: Granular permissions
3. **API-First Design**: All features exposed via REST APIs
4. **Real-time Updates**: WebSocket support for live data
5. **Security by Default**: Auth required for all endpoints

---

## Core Features

### 1. Customer Support & Shared Inbox ✅

**Status**: Production Ready

**Features**:
- ✅ Shared inbox with real-time updates
- ✅ Email threading and conversation management
- ✅ Rich text editor with templates
- ✅ Collision detection (prevent duplicate replies)
- ✅ Internal notes and comments
- ✅ Customer profiles with call history
- ✅ Advanced search and filtering
- ✅ Keyboard shortcuts
- ✅ CSAT/NPS surveys
- ✅ Knowledge Base management
- ✅ SLA tracking and escalation
- ✅ AI Customer Service with empathy
- ✅ Customer Self-Service Portal
- ✅ Advanced Automation Workflows

**Files**:
- `app/(dashboard)/customer-support/inbox/` - Inbox UI
- `app/api/v1/support/tickets/` - Ticket APIs
- `components/support/` - Support components

### 2. SLA & Escalation System ✅

**Status**: Production Ready

**Features**:
- ✅ SLA policy management
- ✅ Tiered escalation rules
- ✅ CS territory assignments
- ✅ Real-time SLA dashboard
- ✅ Auto-initialization on ticket creation
- ✅ Response time tracking

**Files**:
- `app/(dashboard)/customer-support/sla/` - SLA UI
- `app/api/v1/support/sla/` - SLA APIs
- `components/support/SLAPolicyEditor.tsx`

### 3. Knowledge Base ✅

**Status**: Production Ready

**Features**:
- ✅ Article management (CRUD)
- ✅ Categories and tags
- ✅ Vector search (pgvector)
- ✅ Semantic search
- ✅ Feedback collection
- ✅ AI-powered responses

**Files**:
- `app/(dashboard)/customer-support/knowledge-base/` - KB UI
- `app/api/v1/support/kb/` - KB APIs

### 4. Automation & Workflows ✅

**Status**: Production Ready

**Features**:
- ✅ Automation rules (conditions → actions)
- ✅ Visual workflow builder
- ✅ Workflow templates
- ✅ Execution history

**Files**:
- `app/(dashboard)/customer-support/workflows/` - Workflow UI
- `app/api/v1/support/workflows/` - Workflow APIs
- `components/support/WorkflowBuilder.tsx`

### 5. AI Customer Service ✅

**Status**: Production Ready

**Features**:
- ✅ Emotion detection
- ✅ Empathetic response generation
- ✅ Capability management
- ✅ Escalation rules
- ✅ Conversation tracking

**Files**:
- `lib/ai/empathy/` - AI utilities
- `app/api/v1/support/ai/` - AI APIs
- `app/(dashboard)/customer-support/ai-capabilities/` - Capability UI

### 6. Interaction Recording System ✅

**Status**: Production Ready

**Features**:
- ✅ Opt-in recording toggle (OFF by default)
- ✅ Written consent requirement
- ✅ 7-day retention with export capability
- ✅ Automatic deletion after grace period (48 hours)
- ✅ Reminder system (before deletion, 24-hour warning)
- ✅ Integration across all modules (support, sales, CS, BD)
- ✅ Phone call recording
- ✅ Video call recording (Zoom)
- ✅ Chat conversation recording
- ✅ Email thread recording (optional)

**Database Tables**:
- `tenant_recording_config` - Recording configuration per tenant
- `support_interaction_recordings` - Stored recordings/transcripts
- `support_recording_exports` - Export audit log
- `support_recording_reminders` - Reminder log

**API Endpoints**:
- `GET/PUT /api/v1/tenants/[tenant_id]/recording-config` - Configuration management
- `GET/POST /api/v1/support/recordings` - Recording management
- `POST /api/v1/support/recordings/[recording_id]/export` - Export recording
- `POST /api/v1/support/recordings/reminders` - Send reminders (cron job)

**Webhook Endpoints**:
- `POST /api/v1/support/calls/webhook` - Support call webhook
- `POST /api/v1/sales/calls/webhook` - Sales call webhook
- `POST /api/v1/customer-success/calls/webhook` - CS call webhook
- `POST /api/v1/business-development/calls/webhook` - BD call webhook
- `POST /api/v1/support/video/zoom/webhook` - Zoom meeting webhook

**Files**:
- `lib/recordings/recordingService.ts` - Recording utility functions
- `components/tenants/RecordingConfigEditor.tsx` - Configuration UI
- `app/(dashboard)/tenants/[tenant_id]/recording/page.tsx` - Settings page
- `supabase/migrations/028_truevow_customer_interaction_recording.sql` - Database schema

**Documentation**: `docs/RECORDING_SYSTEM_COMPLETE.md`, `docs/RECORDING_SYSTEM_MODULE_INTEGRATION_COMPLETE.md`

### 7. Authentication & Security ✅

**Status**: Production Ready

**Features**:
- ✅ Supabase Authentication
- ✅ Role-Based Access Control (RBAC)
- ✅ Permission-based authorization
- ✅ SSO & 2FA support
- ✅ API endpoint security

**Files**:
- `lib/auth.ts` - Authentication utilities
- `lib/rbac.ts` - RBAC system
- `components/auth/AuthGuard.tsx` - Route protection

---

## Integrations

### ✅ Completed Integrations

#### 1. Google File Search (RAG for Knowledge Base)
**Status**: ✅ Fully Integrated

**Purpose**: Enable RAG (Retrieval Augmented Generation) for FAQ and knowledge base content

**Implementation**:
- File upload and indexing
- Semantic search
- RAG generation with context

**Files**:
- `lib/integrations/google/fileSearch.ts` - Client library
- `app/api/v1/support/kb/file-search/` - API endpoints
- `scripts/ingest-faq-to-rag.ts` - FAQ ingestion script

**Setup Required**:
- Google Cloud API key (`GOOGLE_GEMINI_API_KEY`)
- File Search store name (`GOOGLE_FILE_SEARCH_STORE_NAME`)

**Documentation**: `docs/GOOGLE_FILE_SEARCH_SETUP.md`

#### 2. Email Tools (SendGrid, Gmail, Outlook)
**Status**: ✅ Fully Integrated

**Purpose**: Transactional emails, email-to-ticket conversion, ticket notifications

**Implementation**:
- SendGrid for transactional emails
- Gmail API for email parsing and conversion
- Outlook API for email parsing and conversion
- Auto-email notifications on ticket replies

**Files**:
- `lib/integrations/email/sendgrid.ts` - SendGrid client
- `lib/integrations/email/gmail.ts` - Gmail client
- `lib/integrations/email/outlook.ts` - Outlook client
- `app/api/v1/support/email/` - Email APIs

**Documentation**: `docs/EMAIL_INTEGRATION_COMPLETE.md`

#### 3. Calendars (Google Calendar, Outlook)
**Status**: ✅ Fully Integrated

**Purpose**: Appointment scheduling, availability checking, meeting creation

**Implementation**:
- Google Calendar OAuth integration
- Microsoft Outlook/Office 365 integration
- Availability checking
- Event creation/updates
- Google Meet link generation
- Microsoft Teams meeting creation

**Files**:
- `lib/integrations/calendar/googleCalendar.ts` - Google Calendar client
- `lib/integrations/calendar/outlookCalendar.ts` - Outlook Calendar client
- `app/api/v1/support/calendar/` - Calendar APIs

**Use Cases**:
- Sync support agent availability
- Book customer consultations
- Schedule follow-up calls
- Manage agent schedules
- Create video meetings

#### 4. Video Conferencing (Zoom, Google Meet, Microsoft Teams)
**Status**: ✅ Fully Integrated

**Purpose**: Video consultations, meeting scheduling

**Implementation**:
- Zoom API integration
- Google Meet (via Google Calendar)
- Microsoft Teams (via Outlook Calendar)
- Meeting link attachment to tickets

**Files**:
- `lib/integrations/video/zoom.ts` - Zoom client
- `app/api/v1/support/video/zoom/meeting` - Zoom API

**Use Cases**:
- Schedule video consultations
- Attach meeting links to support tickets
- Create Zoom meetings for support sessions

#### 5. CRM Integrations (Clio, CasePeer, FileVine, MyCase, CloudLex)
**Status**: ✅ Fully Integrated (Management APIs)

**Purpose**: Manage CRM connections and configurations for law firms

**Implementation**:
- CRM connection management
- OAuth token storage
- Sync configuration
- Lead and booking sync orchestration

**Files**:
- `lib/integrations/crm/service.ts` - Unified CRM orchestrator
- `lib/integrations/crm/clio/client.py` - Clio client (reference)
- `lib/integrations/crm/casepeer/client.py` - CasePeer client (reference)
- `lib/integrations/crm/filevine/client.py` - FileVine client (reference)
- `lib/integrations/crm/mycase/client.py` - MyCase client (reference)
- `lib/integrations/crm/cloudlex/client.py` - CloudLex client (reference)
- `app/api/v1/integrations/crm/` - CRM management APIs
- `app/(dashboard)/integrations/crm/` - CRM management UI

**Note**: 
- **SaaS Admin** manages CRM connections and configurations
- **Tenant App** handles actual operational sync (when calls complete)
- Python client files are reference implementations

#### 6. Twilio (Phone Provisioning)
**Status**: ✅ Integrated (Account Management)

**Purpose**: Phone number provisioning and webhook configuration for tenant apps

**Files**:
- `lib/integrations/twilio/client.ts` - Twilio client
- `lib/integrations/twilio/provisioning.ts` - Provisioning logic

**Note**: Call handling is done by Tenant App, SaaS Admin only manages provisioning

---

### ❌ Remaining Integrations

#### 1. Google Analytics
**Status**: ❌ Not Integrated

**Priority**: Low  
**Complexity**: Low  
**Estimated Effort**: 2-3 days

**What's Needed**:
- Google Analytics 4 (GA4) integration
- Event tracking
- Custom dashboards
- User behavior analytics

**Use Cases**:
- Track support portal usage
- Monitor customer self-service adoption
- Analyze support ticket sources

#### 2. Grafana (Analytics & Monitoring)
**Status**: ❌ Not Integrated

**Priority**: Low  
**Complexity**: Medium  
**Estimated Effort**: 2-3 days

**What's Needed**:
- Grafana API integration
- Custom dashboards
- Real-time metrics
- Alerting rules

**Use Cases**:
- System performance monitoring
- Support metrics visualization
- SLA compliance tracking

**Full Integration Status**: See `docs/INTEGRATIONS_STATUS.md` and `docs/INTEGRATIONS_PROGRESS.md`

---

## API Reference

### Base URL
```
/api/v1
```

### Authentication
All API endpoints require authentication via Supabase JWT token:
```
Authorization: Bearer <supabase_jwt_token>
```

### Key Endpoints

#### Support Tickets
- `GET /api/v1/support/tickets` - List tickets
- `POST /api/v1/support/tickets` - Create ticket
- `GET /api/v1/support/tickets/[id]` - Get ticket
- `POST /api/v1/support/tickets/[id]/reply` - Reply to ticket
- `POST /api/v1/support/tickets/[id]/assign` - Assign ticket

#### SLA Management
- `GET /api/v1/support/sla/policies` - List SLA policies
- `POST /api/v1/support/sla/policies` - Create policy
- `GET /api/v1/support/sla/metrics` - Get SLA metrics
- `GET /api/v1/support/sla/tickets` - Get tickets with SLA status

#### Knowledge Base
- `GET /api/v1/support/kb/articles` - List articles
- `POST /api/v1/support/kb/articles` - Create article
- `GET /api/v1/support/kb/search` - Semantic search

#### AI Customer Service
- `POST /api/v1/support/ai/chat` - AI chat endpoint
- `GET /api/v1/support/ai/capabilities` - List capabilities

**Full API Documentation**: See individual endpoint files in `app/api/v1/`

---

## Database Schema

### Key Tables

#### Support System
- `support_tickets` - Support tickets
- `support_ticket_messages` - Ticket messages
- `support_ticket_sla_tracking` - SLA tracking
- `support_sla_policies` - SLA policies
- `support_cs_territory_assignments` - CS territory assignments
- `support_workflows` - Automation workflows
- `support_kb_articles` - Knowledge base articles
- `support_interaction_recordings` - Interaction recordings (calls, chats, meetings)
- `support_recording_exports` - Recording export audit log
- `support_recording_reminders` - Recording deletion reminder log
- `support_team_activity_feed` - Team activity timeline
- `support_agent_performance_metrics` - Agent performance metrics
- `ai_customer_service_capabilities` - AI capabilities

#### Core System
- `core_tenants` - Tenants/law firms
- `core_contacts` - Contacts
- `core_users` - Admin users
- `core_user_roles` - User roles
- `core_user_permissions` - Permissions

#### Tenant Configuration
- `tenant_recording_config` - Recording configuration per tenant
- `tenant_settings` - Tenant settings
- `tenant_notifications` - Tenant notifications
- `tenant_calendar_connections` - Calendar connections

#### Billing
- `pricing_subscriptions` - Active subscriptions
- `pricing_tiers` - Pricing plans
- `pricing_subscription_history` - Subscription history

**Full Schema**: See `supabase/migrations/`

---

## Security & Authentication

### Authentication Flow

1. User logs in via Supabase Auth
2. JWT token issued
3. Token validated on each API request
4. RBAC checks applied based on user role

### Role-Based Access Control (RBAC)

**Roles**:
- `SUPER_ADMIN` - Full system access
- `ADMIN` - Administrative access
- `CUSTOMER_SUCCESS` - CS team access
- `SUPPORT` - Support team access
- `SALES` - Sales team access
- `FINANCE` - Finance team access
- `MARKETING` - Marketing team access
- `MANAGEMENT` - Read-only management access

**Permissions**:
- `VIEW_INBOX` - View support tickets
- `REPLY_TO_TICKETS` - Reply to tickets
- `MANAGE_TICKETS` - Full ticket management
- `MANAGE_KB_ARTICLES` - Manage knowledge base
- `MANAGE_SETTINGS` - System settings
- And more...

**Implementation**: `lib/rbac.ts`

---

## Deployment

### Environment Variables

```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

# Google File Search
GOOGLE_GEMINI_API_KEY=your_google_api_key
GOOGLE_FILE_SEARCH_STORE_NAME=truevow-knowledge-base

# SendGrid
SENDGRID_API_KEY=your_sendgrid_api_key
SENDGRID_FROM_EMAIL=support@truevow.law
SENDGRID_FROM_NAME=TrueVow Support

# Zoom (optional)
ZOOM_ACCOUNT_ID=your_zoom_account_id
ZOOM_CLIENT_ID=your_zoom_client_id
ZOOM_CLIENT_SECRET=your_zoom_client_secret

# Twilio (if using)
TWILIO_ACCOUNT_SID=your_account_sid
TWILIO_AUTH_TOKEN=your_auth_token
```

### Deployment Steps

1. **Setup Supabase**:
   - Create Supabase project
   - Run migrations: `npm run migrations:run`
   - Configure RLS policies

2. **Configure Environment**:
   - Copy `.env.example` to `.env.local`
   - Fill in all required variables

3. **Build & Deploy**:
   ```bash
   npm run build
   npm start
   ```

4. **Run Migrations**:
   ```bash
   npm run migrations:run
   ```

**Full Deployment Guide**: See deployment documentation

---

## Development Guide

### Getting Started

1. **Clone Repository**:
   ```bash
   git clone <repository-url>
   cd 2025-TrueVow-SaaS-Administration
   ```

2. **Install Dependencies**:
   ```bash
   npm install
   ```

3. **Setup Environment**:
   ```bash
   cp .env.example .env.local
   # Edit .env.local with your credentials
   ```

4. **Run Development Server**:
   ```bash
   npm run dev
   ```

5. **Run Migrations**:
   ```bash
   npm run migrations:run
   ```

### Project Structure

```
app/
├── (dashboard)/          # Dashboard pages
│   ├── customer-support/ # Support features
│   ├── sales/            # Sales features
│   └── ...
├── api/v1/               # API routes
│   ├── support/          # Support APIs
│   ├── auth/            # Auth APIs
│   └── ...
components/               # React components
├── support/              # Support components
├── auth/                 # Auth components
└── ...
lib/                      # Utilities
├── auth.ts              # Auth helpers
├── rbac.ts              # RBAC system
└── integrations/        # Integration clients
supabase/
└── migrations/          # Database migrations
```

### Adding New Features

1. **Create Database Migration** (if needed):
   ```bash
   # Create migration file in supabase/migrations/
   ```

2. **Create API Endpoint**:
   ```typescript
   // app/api/v1/feature/route.ts
   export async function GET(request: NextRequest) {
     // Implementation
   }
   ```

3. **Create Frontend Page**:
   ```typescript
   // app/(dashboard)/feature/page.tsx
   export default function FeaturePage() {
     // Implementation
   }
   ```

4. **Add RBAC Checks**:
   ```typescript
   import { hasPermission, Permissions } from '@/lib/rbac'
   const hasAccess = await hasPermission(user.id, Permissions.VIEW_FEATURE)
   ```

### Testing

```bash
# Run linter
npm run lint

# Type checking
npx tsc --noEmit
```

---

## Additional Documentation

- **Integrations Status**: `docs/INTEGRATIONS_STATUS.md`
- **Shared Inbox Features**: `docs/SHARED_INBOX_COMPLETE_FEATURES.md`
- **Google File Search Setup**: `docs/GOOGLE_FILE_SEARCH_SETUP.md`
- **API Contracts**: `docs/API_CONTRACTS_SHARED.md`
- **Security Implementation**: `docs/COMPREHENSIVE_SECURITY_IMPLEMENTATION.md`

---

## Version History

### Version 2.1 (January 2025)
- ✅ Email Tools Integration (SendGrid, Gmail, Outlook)
- ✅ Calendar Integration (Google Calendar, Outlook)
- ✅ Video Conferencing Integration (Zoom, Google Meet, Teams)
- ✅ FAQ RAG Ingestion System
- ✅ Complete Integration Documentation
- ✅ Updated System Documentation

### Version 2.0 (January 2025)
- ✅ Complete Shared Inbox implementation (25+ features)
- ✅ SLA & Escalation System (Policies, Dashboard, Territories)
- ✅ AI Customer Service with Empathy (Emotion detection, Capability management)
- ✅ Google File Search Integration (RAG for Knowledge Base)
- ✅ Customer Self-Service Portal (Magic link auth, Ticket management)
- ✅ Advanced Automation Workflows (Visual builder, Templates)
- ✅ SSO & 2FA (SAML/OAuth, TOTP)
- ✅ Complete RBAC system (8 roles, 20+ permissions)
- ✅ Knowledge Base (Article management, Vector search)
- ✅ CSAT/NPS Surveys
- ✅ Email Templates & Canned Responses
- ✅ Collision Detection
- ✅ CS Territory Assignments

### Version 1.0 (Initial Release)
- Basic tenant management
- Core authentication
- Initial support system

---

## Complete Feature Matrix

### Customer Support Features (25+ Features)

| Feature | Status | Priority | Location |
|---------|--------|----------|----------|
| Shared Inbox | ✅ Complete | P1 | `app/(dashboard)/customer-support/inbox/` |
| Email Threading | ✅ Complete | P2 | `app/api/v1/support/tickets/[id]/messages/` |
| Rich Text Editor | ✅ Complete | P2 | `components/support/` |
| Email Templates | ✅ Complete | P1 | `app/api/v1/support/templates/` |
| Collision Detection | ✅ Complete | P1 | `app/api/v1/support/tickets/[id]/collision/` |
| Customer Profiles | ✅ Complete | P2 | `app/(dashboard)/customer-support/inbox/[id]/` |
| Advanced Search | ✅ Complete | P3 | `app/(dashboard)/customer-support/inbox/` |
| Keyboard Shortcuts | ✅ Complete | P3 | `app/(dashboard)/customer-support/inbox/[id]/` |
| Internal Notes | ✅ Complete | P2 | `app/(dashboard)/customer-support/inbox/[id]/` |
| Real-time Updates | ✅ Complete | P2 | WebSocket integration |
| CSAT Surveys | ✅ Complete | P1 | `app/api/v1/support/csat/` |
| Knowledge Base | ✅ Complete | P1 | `app/(dashboard)/customer-support/knowledge-base/` |
| SLA Management | ✅ Complete | P2 | `app/(dashboard)/customer-support/sla/` |
| CS Territories | ✅ Complete | P2 | `app/(dashboard)/customer-support/cs-territories/` |
| Automation Rules | ✅ Complete | P2 | `app/(dashboard)/customer-support/automation/` |
| Workflows | ✅ Complete | P2 | `app/(dashboard)/customer-support/workflows/` |
| AI Capabilities | ✅ Complete | P2 | `app/(dashboard)/customer-support/ai-capabilities/` |
| Customer Portal | ✅ Complete | P2 | `app/(customer-portal)/` |

### Integrations Status

| Integration | Status | Files | Documentation |
|-------------|--------|-------|---------------|
| Google File Search (RAG) | ✅ Complete | `lib/integrations/google/fileSearch.ts` | `docs/GOOGLE_FILE_SEARCH_SETUP.md` |
| Email Tools (SendGrid/Gmail/Outlook) | ✅ Complete | `lib/integrations/email/` | `docs/EMAIL_INTEGRATION_COMPLETE.md` |
| Calendars (Google/Outlook) | ✅ Complete | `lib/integrations/calendar/` | - |
| Video Conferencing (Zoom/Meet/Teams) | ✅ Complete | `lib/integrations/video/` | - |
| Twilio (Provisioning) | ✅ Complete | `lib/integrations/twilio/` | - |
| CRM (Clio, CasePeer, etc.) | ✅ Client Libraries | `lib/integrations/crm/` | - |
| Google Analytics | ❌ Not Started | - | `docs/INTEGRATIONS_STATUS.md` |
| Grafana | ❌ Not Started | - | `docs/INTEGRATIONS_STATUS.md` |

**Full Integration Details**: See `docs/INTEGRATIONS_STATUS.md` and `docs/INTEGRATIONS_PROGRESS.md`

---

## API Endpoints Summary

### Support System APIs

**Tickets**:
- `GET /api/v1/support/tickets` - List tickets (with RBAC filtering)
- `POST /api/v1/support/tickets` - Create ticket (with SLA auto-init)
- `GET /api/v1/support/tickets/[id]` - Get ticket details
- `POST /api/v1/support/tickets/[id]/reply` - Reply to ticket
- `POST /api/v1/support/tickets/[id]/assign` - Assign ticket
- `POST /api/v1/support/tickets/[id]/messages` - Add message (with SLA tracking)
- `POST /api/v1/support/tickets/[id]/collision` - Collision detection

**SLA Management**:
- `GET /api/v1/support/sla/policies` - List SLA policies
- `POST /api/v1/support/sla/policies` - Create policy
- `PATCH /api/v1/support/sla/policies/[id]` - Update policy
- `GET /api/v1/support/sla/metrics` - Get SLA metrics
- `GET /api/v1/support/sla/tickets` - Get tickets with SLA status

**Knowledge Base**:
- `GET /api/v1/support/kb/articles` - List articles
- `POST /api/v1/support/kb/articles` - Create article
- `GET /api/v1/support/kb/search` - Semantic search
- `POST /api/v1/support/kb/file-search/upload` - Upload to RAG
- `POST /api/v1/support/kb/file-search/search` - Search RAG
- `POST /api/v1/support/kb/file-search/generate` - Generate with RAG
- `POST /api/v1/support/kb/file-search/ingest-faq` - Ingest FAQ

**AI Customer Service**:
- `POST /api/v1/support/ai/chat` - AI chat endpoint
- `GET /api/v1/support/ai/capabilities` - List capabilities
- `POST /api/v1/support/ai/capabilities` - Create capability

**Workflows**:
- `GET /api/v1/support/workflows` - List workflows
- `POST /api/v1/support/workflows` - Create workflow
- `GET /api/v1/support/workflows/templates` - List templates

**CS Territories**:
- `GET /api/v1/support/cs-territories` - List territories
- `POST /api/v1/support/cs-territories` - Create territory
- `PATCH /api/v1/support/cs-territories/[id]` - Update territory

**Templates**:
- `GET /api/v1/support/templates` - List templates/canned responses
- `POST /api/v1/support/templates` - Create template

**CSAT**:
- `POST /api/v1/support/csat` - Submit CSAT response
- `POST /api/v1/support/tickets/[id]/send-survey` - Send survey

**Email**:
- `POST /api/v1/support/email/send` - Send transactional email
- `POST /api/v1/support/email/gmail/parse` - Parse Gmail to ticket
- `POST /api/v1/support/email/outlook/parse` - Parse Outlook to ticket

**Calendar**:
- `GET /api/v1/support/calendar/availability` - Get availability
- `POST /api/v1/support/calendar/events` - Create event/meeting

**Video**:
- `POST /api/v1/support/video/zoom/meeting` - Create Zoom meeting
- `POST /api/v1/support/video/zoom/webhook` - Zoom webhook (meeting ended, recording available)

**Interaction Recording**:
- `GET /api/v1/tenants/[tenant_id]/recording-config` - Get recording configuration
- `PUT /api/v1/tenants/[tenant_id]/recording-config` - Update recording configuration
- `GET /api/v1/support/recordings` - List interaction recordings
- `POST /api/v1/support/recordings` - Create recording (auto-called)
- `POST /api/v1/support/recordings/[recording_id]/export` - Export recording
- `POST /api/v1/support/recordings/reminders` - Send deletion reminders (cron job)
- `POST /api/v1/support/calls/webhook` - Support call webhook (with recording)
- `POST /api/v1/sales/calls/webhook` - Sales call webhook (with recording)
- `POST /api/v1/customer-success/calls/webhook` - CS call webhook (with recording)
- `POST /api/v1/business-development/calls/webhook` - BD call webhook (with recording)

**CRM Integrations**:
- `GET /api/v1/integrations/crm` - List CRM integrations
- `POST /api/v1/integrations/crm` - Configure CRM integration
- `PATCH /api/v1/integrations/crm/[id]` - Update integration
- `DELETE /api/v1/integrations/crm/[id]` - Delete integration
- `POST /api/v1/integrations/crm/sync` - Trigger CRM sync

**Customer Portal**:
- `POST /api/v1/customer-portal/auth/magic-link` - Request magic link
- `GET /api/v1/customer-portal/auth/validate` - Validate magic link
- `GET /api/v1/customer-portal/tickets` - List customer tickets
- `POST /api/v1/customer-portal/tickets` - Create ticket
- `GET /api/v1/customer-portal/tickets/[id]` - Get ticket
- `POST /api/v1/customer-portal/tickets/[id]` - Reply to ticket

**Authentication**:
- `POST /api/v1/auth/2fa/setup` - Setup 2FA
- `POST /api/v1/auth/2fa/verify` - Verify 2FA
- `POST /api/v1/auth/2fa/disable` - Disable 2FA
- `GET /api/v1/sso/config` - Get SSO config
- `POST /api/v1/sso/config` - Create SSO config

**Full API Documentation**: See individual endpoint files in `app/api/v1/`

---

## Database Migrations

### Recent Migrations

- `020_email_templates_collision_detection.sql` - Email templates, canned responses, collision detection
- `021_customer_self_service_portal.sql` - Customer portal tables
- `022_advanced_automation_workflows.sql` - Workflow system
- `023_sso_2fa.sql` - SSO and 2FA tables
- `024_ai_customer_service_empathy.sql` - AI empathy system
- `025_escalation_sla_system.sql` - SLA policies and escalation
- `026_team_activity_feed.sql` - Team activity feed
- `027_agent_performance_metrics.sql` - Agent performance metrics
- `028_truevow_customer_interaction_recording.sql` - Interaction recording system

**All Migrations**: See `supabase/migrations/`

---

## Quick Reference

### Key Files

**Support System**:
- Inbox UI: `app/(dashboard)/customer-support/inbox/[id]/page.tsx`
- SLA Dashboard: `app/(dashboard)/customer-support/sla/dashboard/page.tsx`
- SLA Policies: `app/(dashboard)/customer-support/sla/policies/page.tsx`
- Knowledge Base: `app/(dashboard)/customer-support/knowledge-base/page.tsx`
- Workflows: `app/(dashboard)/customer-support/workflows/page.tsx`
- AI Capabilities: `app/(dashboard)/customer-support/ai-capabilities/page.tsx`
- CS Territories: `app/(dashboard)/customer-support/cs-territories/page.tsx`

**Integrations**:
- CRM Management: `app/(dashboard)/integrations/crm/page.tsx`

**Components**:
- `components/support/EmailTemplateSelector.tsx`
- `components/support/CollisionIndicator.tsx`
- `components/support/SLAPolicyEditor.tsx`
- `components/support/CSTerritoryEditor.tsx`
- `components/support/AICapabilityEditor.tsx`
- `components/support/WorkflowBuilder.tsx`
- `components/integrations/CRMIntegrationEditor.tsx`

**Libraries**:
- `lib/integrations/google/fileSearch.ts` - Google File Search client
- `lib/integrations/email/sendgrid.ts` - SendGrid email client
- `lib/integrations/email/gmail.ts` - Gmail API client
- `lib/integrations/email/outlook.ts` - Outlook API client
- `lib/integrations/calendar/googleCalendar.ts` - Google Calendar client
- `lib/integrations/calendar/outlookCalendar.ts` - Outlook Calendar client
- `lib/integrations/video/zoom.ts` - Zoom video client
- `lib/ai/empathy/emotionDetector.ts` - Emotion detection
- `lib/ai/empathy/responseGenerator.ts` - Empathetic responses
- `lib/rbac.ts` - Role-Based Access Control
- `lib/auth.ts` - Authentication utilities

**Scripts**:
- `scripts/ingest-faq-to-rag.ts` - FAQ ingestion script

### Documentation Files

- `docs/INTEGRATIONS_STATUS.md` - Complete integration status
- `docs/INTEGRATIONS_PROGRESS.md` - Integration progress summary
- `docs/INTEGRATIONS_CLARIFICATION.md` - Integration clarifications (Grafana, CRM, Email)
- `docs/INTEGRATIONS_FINAL_SUMMARY.md` - Final integration summary
- `docs/EMAIL_INTEGRATION_COMPLETE.md` - Email integration details
- `docs/SHARED_INBOX_COMPLETE_FEATURES.md` - Shared inbox features
- `docs/GOOGLE_FILE_SEARCH_SETUP.md` - Google File Search setup
- `docs/AI_CUSTOMER_SERVICE_ANALYSIS.md` - AI customer service analysis
- `docs/COMPREHENSIVE_SECURITY_IMPLEMENTATION.md` - Security details

---

**Last Updated**: January 2025  
**Maintained By**: TrueVow Development Team  
**Documentation Version**: 2.1

