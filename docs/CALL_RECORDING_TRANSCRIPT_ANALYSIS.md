# 📞 Call Recording & Transcript Analysis

**Date:** 2025-01-19  
**Status:** ⚠️ **GAP IDENTIFIED - INTEGRATION NEEDED**

---

## 🎯 **USER QUESTION**

> "Will the customer support system or sales inbound system record the calls and transcripts generated from:
> - Website live call button
> - Calling on the 800 number given on the website
> - Web voice chatbot transcripts
> - Other Twilio numbers assigned to the teams?"

---

## ✅ **CURRENT STATE**

### **1. Intake Calls (Tenant App)** ✅ **RECORDED**

**What Gets Recorded:**
- ✅ **Twilio Phone Calls** (800 number, team numbers) - Handled by Tenant App
- ✅ **Web Voice Chatbot** - Handled by Tenant App (via `/api/v1/intake/voice`)
- ✅ **Website Live Call Button** - Handled by Tenant App (Twilio integration)

**Where Stored:**
- **Tenant App Database** (`intake_sessions` table)
- **Call Logs** (if configured)
- **Encrypted Transcripts** (if opt-in enabled, 7-day retention)
- **Encrypted Audio** (if opt-in enabled, 7-day retention)

**Compliance:**
- ✅ Zero-knowledge mode (default) - Only metadata stored
- ✅ Opt-in mode - Encrypted transcripts/audio for 7 days
- ✅ Auto-deletion after 7 days
- ✅ Export-only access

**Current Access:**
- ❌ **NOT accessible from SaaS Admin** (gap identified)
- ✅ Accessible from Tenant App directly
- ✅ Can be exported via Tenant App APIs

---

### **2. Support Calls (SaaS Admin)** ✅ **RECORDED**

**What Gets Recorded:**
- ✅ **Support Ticket Calls** - Handled by SaaS Admin
- ✅ **Twilio Webhook** (`/api/v1/support/calls/webhook`) - Creates support tickets

**Where Stored:**
- **SaaS Admin Database** (`support_messages` table, `message_type = 'call'`)
- **Recording URL** stored in `metadata.recording_url`
- **Transcription** stored in `metadata.transcription_text`

**Current Access:**
- ✅ Accessible via `/api/v1/support/calls`
- ✅ Displayed in CustomerProfile component
- ✅ Visible in shared inbox

---

## 🔴 **THE GAP**

### **Problem:**
**Intake call recordings and transcripts are NOT accessible from SaaS Admin.**

**Why:**
1. Intake calls are handled by Tenant App (separate system)
2. SaaS Admin only shows support ticket calls
3. No API integration between Tenant App and SaaS Admin for call data
4. CustomerProfile component only shows support calls, not intake calls

**Impact:**
- ❌ Support agents cannot see intake call recordings/transcripts
- ❌ Sales team cannot review intake call quality
- ❌ Customer service cannot access full call history
- ❌ Analytics incomplete (missing intake call data)

---

## 📊 **CALL SOURCES BREAKDOWN**

| Call Source | System | Recorded? | Accessible in SaaS Admin? |
|-------------|--------|-----------|---------------------------|
| **Website Live Call Button** | Tenant App (Twilio) | ✅ Yes | ❌ No |
| **800 Number** | Tenant App (Twilio) | ✅ Yes | ❌ No |
| **Web Voice Chatbot** | Tenant App (`/api/v1/intake/voice`) | ✅ Yes | ❌ No |
| **Team Twilio Numbers** | Tenant App (Twilio) | ✅ Yes | ❌ No |
| **Support Ticket Calls** | SaaS Admin | ✅ Yes | ✅ Yes |

---

## 🎯 **SOLUTION PROPOSAL**

### **Phase 1: Tenant App API Endpoint** (Tenant App Agent)

**Create:** `/api/v1/intake/calls/tenant` endpoint in Tenant App

**Purpose:** Expose intake call recordings/transcripts to SaaS Admin

**Response Format:**
```json
{
  "calls": [
    {
      "call_sid": "CA123...",
      "session_id": "uuid",
      "from_number": "+1234567890",
      "to_number": "+18005551234",
      "duration_seconds": 180,
      "recording_url": "https://...",
      "transcription_text": "Full transcript...",
      "created_at": "2025-01-19T10:00:00Z",
      "practice_area": "car_accident",
      "lead_score": 85,
      "status": "completed"
    }
  ],
  "count": 10
}
```

**Filters:**
- `tenant_id` (required)
- `date_from`, `date_to`
- `call_sid`
- `from_number`
- `limit`, `offset`

---

### **Phase 2: SaaS Admin Integration** (SaaS Admin Agent)

**1. API Endpoint:** `/api/v1/intake/calls`

**Purpose:** Fetch intake calls from Tenant App

**Implementation:**
```typescript
// app/api/v1/intake/calls/route.ts
export async function GET(request: NextRequest) {
  // 1. Get current user & tenant
  // 2. Call Tenant App API: GET /api/v1/intake/calls/tenant?tenant_id=...
  // 3. Return formatted response
}
```

**2. Update CustomerProfile Component**

**Add:** Intake calls section alongside support calls

**Display:**
- Intake call list
- Recording playback
- Transcript display
- Link to lead/booking if available

**3. Update Call History Page**

**Create:** `/customer-support/call-history` page

**Features:**
- Unified view of intake + support calls
- Filter by call type (intake vs support)
- Search by phone number, call SID
- Export functionality

---

### **Phase 3: Unified Call Dashboard** (Future)

**Create:** `/customer-support/calls/dashboard`

**Features:**
- All calls (intake + support) in one view
- Call analytics
- Recording quality metrics
- Transcript search
- Call tagging and notes

---

## 📋 **IMPLEMENTATION CHECKLIST**

### **Tenant App (Tenant App Agent):**
- [ ] Create `/api/v1/intake/calls/tenant` endpoint
- [ ] Add RBAC checks (tenant isolation)
- [ ] Support filtering (date, phone, call_sid)
- [ ] Return recording URLs and transcripts
- [ ] Respect opt-in compliance (only return if opt-in enabled)
- [ ] Add rate limiting

### **SaaS Admin (SaaS Admin Agent):**
- [ ] Create `/api/v1/intake/calls` endpoint
- [ ] Integrate with Tenant App API
- [ ] Update CustomerProfile component
- [ ] Create unified call history page
- [ ] Add call recording player component
- [ ] Add transcript viewer component
- [ ] Update documentation

---

## 🔒 **COMPLIANCE CONSIDERATIONS**

### **Opt-In Mode:**
- ✅ Only return recordings/transcripts if tenant has opt-in enabled
- ✅ Respect 7-day retention (don't return expired data)
- ✅ Log all access for audit trail

### **Zero-Knowledge Mode:**
- ✅ Return metadata only (call_sid, duration, timestamps)
- ❌ Do NOT return recordings/transcripts
- ✅ Return message: "Recording not available (zero-knowledge mode)"

---

## 📊 **DATA FLOW**

### **Current (Broken):**
```
Intake Call → Tenant App → Database (intake_sessions)
                                    ↓
                              ❌ NOT ACCESSIBLE
                                    ↓
                          SaaS Admin (no access)
```

### **Proposed (Fixed):**
```
Intake Call → Tenant App → Database (intake_sessions)
                                    ↓
                          Tenant App API Endpoint
                                    ↓
                          SaaS Admin API Endpoint
                                    ↓
                          CustomerProfile / Call History
```

---

## ✅ **SUMMARY**

**Current Status:**
- ✅ Intake calls ARE recorded (Tenant App)
- ✅ Support calls ARE recorded (SaaS Admin)
- ❌ Intake call recordings NOT accessible from SaaS Admin

**Solution:**
1. Tenant App exposes call data via API
2. SaaS Admin fetches and displays intake calls
3. Unified call history view

**Priority:** 🔴 **HIGH** - Critical for customer service and sales teams

---

**Last Updated:** 2025-01-19  
**Status:** ⚠️ **GAP IDENTIFIED - INTEGRATION NEEDED**

