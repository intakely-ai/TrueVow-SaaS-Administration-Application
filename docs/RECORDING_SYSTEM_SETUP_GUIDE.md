# 📞 Recording System - Complete Setup Guide

**Date:** 2025-01-19  
**Status:** ✅ **PRODUCTION READY**

---

## 🎯 **QUICK START**

### **Step 1: Run Database Migration**

```sql
-- Run in Supabase SQL Editor
-- File: supabase/migrations/028_truevow_customer_interaction_recording.sql
```

**Verify tables created:**
```sql
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN (
  'tenant_recording_config',
  'support_interaction_recordings',
  'support_recording_exports',
  'support_recording_reminders'
);
```

**Expected:** 4 tables

---

### **Step 2: Configure Environment Variables**

Add to `.env.local`:
```bash
# Recording System
NEXT_PUBLIC_APP_URL=https://your-domain.com  # For recording service API calls
```

---

### **Step 3: Configure Twilio Webhooks**

#### **For Support Calls:**
1. Go to Twilio Console → Phone Numbers
2. Select your support phone number
3. Under "Voice & Fax":
   - **Status Callback URL:** `https://your-domain.com/api/v1/support/calls/webhook`
   - **Status Callback Method:** POST
   - **Recording Status Callback URL:** `https://your-domain.com/api/v1/support/calls/webhook`
   - **Recording Status Callback Method:** POST

#### **For Sales Calls:**
1. Select your sales phone number
2. **Status Callback URL:** `https://your-domain.com/api/v1/sales/calls/webhook`

#### **For Customer Success Calls:**
1. Select your CS phone number
2. **Status Callback URL:** `https://your-domain.com/api/v1/customer-success/calls/webhook`

#### **For Business Development Calls:**
1. Select your BD phone number
2. **Status Callback URL:** `https://your-domain.com/api/v1/business-development/calls/webhook`

#### **Enable Call Recording in Twilio:**
For each phone number:
1. Go to Twilio Console → Phone Numbers → [Your Number]
2. Under "Voice & Fax":
   - ✅ Check "Record this call"
   - **Recording Status Callback:** Same as Status Callback URL

---

### **Step 4: Configure Zoom Webhook**

1. Go to Zoom Marketplace: https://marketplace.zoom.us/
2. Create a new app → "Webhook Only"
3. Configure:
   - **App Name:** TrueVow Recording Webhook
   - **Event Subscriptions:**
     - ✅ `meeting.ended`
     - ✅ `recording.completed`
4. Set **Endpoint URL:** `https://your-domain.com/api/v1/support/video/zoom/webhook`
5. **Verification Token:** Generate and save (for webhook validation)
6. Activate the app

**Add to `.env.local`:**
```bash
ZOOM_WEBHOOK_VERIFICATION_TOKEN=your_verification_token
```

---

### **Step 5: Set Up Cron Job for Reminders**

#### **Option A: Vercel Cron (Recommended)**

Create `vercel.json`:
```json
{
  "crons": [
    {
      "path": "/api/v1/support/recordings/reminders",
      "schedule": "0 9 * * *"
    }
  ]
}
```

#### **Option B: External Cron Service**

Use a service like:
- **EasyCron:** https://www.easycron.com/
- **Cron-job.org:** https://cron-job.org/

**Configuration:**
- **URL:** `https://your-domain.com/api/v1/support/recordings/reminders`
- **Method:** POST
- **Schedule:** Daily at 9:00 AM
- **Headers:**
  - `Authorization: Bearer YOUR_API_KEY` (if using API key auth)
  - `Content-Type: application/json`
- **Body:**
```json
{
  "reminder_type": "before_deletion"
}
```

#### **Option C: Server Cron Job**

If you have server access:
```bash
# Add to crontab
0 9 * * * curl -X POST https://your-domain.com/api/v1/support/recordings/reminders \
  -H "Content-Type: application/json" \
  -d '{"reminder_type":"before_deletion"}'
```

---

## 🔒 **SECURITY SETUP**

### **1. Webhook Authentication**

#### **Twilio Webhook Validation**

Add to webhook endpoints:
```typescript
import { validateRequest } from '@twilio-labs/serverless-runtime-types'

// Validate Twilio signature
const twilioSignature = request.headers.get('x-twilio-signature')
const isValid = validateRequest(
  process.env.TWILIO_AUTH_TOKEN!,
  request.url,
  formData
)
```

#### **Zoom Webhook Validation**

Add to Zoom webhook endpoint:
```typescript
// Verify Zoom webhook token
const zoomToken = request.headers.get('authorization')
if (zoomToken !== process.env.ZOOM_WEBHOOK_VERIFICATION_TOKEN) {
  return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
}
```

---

### **2. API Key for Cron Job**

Create an API key for the reminder cron job:

**Create:** `app/api/v1/support/recordings/reminders/route.ts` (update)

Add API key check:
```typescript
const apiKey = request.headers.get('x-api-key')
if (apiKey !== process.env.RECORDING_CRON_API_KEY) {
  return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
}
```

**Add to `.env.local`:**
```bash
RECORDING_CRON_API_KEY=your_secure_random_key_here
```

---

## 🧪 **TESTING**

### **Test Recording Configuration**

1. Go to: `/tenants/[tenant_id]/recording`
2. Enable recording
3. Fill in consent form
4. Save configuration
5. Verify in database:
```sql
SELECT * FROM tenant_recording_config WHERE tenant_id = 'your_tenant_id';
```

### **Test Support Call Recording**

1. Make a test call to support number
2. Check webhook received:
   - Check logs for: "Recording created"
3. Verify recording in database:
```sql
SELECT * FROM support_interaction_recordings 
WHERE module = 'customer_support' 
ORDER BY created_at DESC 
LIMIT 1;
```

### **Test Reminder System**

1. Manually call reminder endpoint:
```bash
curl -X POST https://your-domain.com/api/v1/support/recordings/reminders \
  -H "Content-Type: application/json" \
  -H "X-API-Key: your_api_key" \
  -d '{"reminder_type":"before_deletion"}'
```

2. Check for reminders sent:
```sql
SELECT * FROM support_recording_reminders 
ORDER BY reminder_sent_at DESC 
LIMIT 10;
```

---

## 📋 **CHECKLIST**

### **Database:**
- [ ] Migration `028_truevow_customer_interaction_recording.sql` run
- [ ] 4 tables created and verified
- [ ] Views created (`v_support_recordings_pending_deletion`, `v_support_recordings_ready_for_deletion`)

### **Environment:**
- [ ] `NEXT_PUBLIC_APP_URL` set
- [ ] `RECORDING_CRON_API_KEY` set (for cron job)
- [ ] `ZOOM_WEBHOOK_VERIFICATION_TOKEN` set (if using Zoom)

### **Twilio:**
- [ ] Support number webhook configured
- [ ] Sales number webhook configured
- [ ] CS number webhook configured
- [ ] BD number webhook configured
- [ ] Call recording enabled for all numbers

### **Zoom:**
- [ ] Webhook app created
- [ ] Events subscribed (`meeting.ended`, `recording.completed`)
- [ ] Endpoint URL configured
- [ ] Webhook validated

### **Cron Job:**
- [ ] Reminder cron job configured
- [ ] API key authentication set up
- [ ] Test run successful

### **Testing:**
- [ ] Recording configuration tested
- [ ] Support call recording tested
- [ ] Export functionality tested
- [ ] Reminder system tested

---

## 🚨 **TROUBLESHOOTING**

### **Recordings Not Being Created**

1. **Check if recording is enabled:**
```sql
SELECT recording_enabled, consent_provided 
FROM tenant_recording_config 
WHERE tenant_id = 'your_tenant_id';
```

2. **Check webhook logs:**
   - Verify webhook is being called
   - Check for errors in logs

3. **Check interaction type settings:**
```sql
SELECT record_phone_calls, record_video_calls, record_chat_conversations
FROM tenant_recording_config
WHERE tenant_id = 'your_tenant_id';
```

### **Reminders Not Sending**

1. **Check cron job is running:**
   - Verify cron job is scheduled
   - Check cron job logs

2. **Check for recordings needing reminders:**
```sql
SELECT * FROM v_support_recordings_pending_deletion;
```

3. **Check reminder log:**
```sql
SELECT * FROM support_recording_reminders 
ORDER BY reminder_sent_at DESC 
LIMIT 10;
```

### **Export Not Working**

1. **Check recording exists:**
```sql
SELECT recording_id, expires_at, deleted_at 
FROM support_interaction_recordings 
WHERE recording_id = 'your_recording_id';
```

2. **Check if recording expired:**
   - Recordings cannot be exported after expiration

---

## 📊 **MONITORING**

### **Daily Checks**

1. **Recordings Created Today:**
```sql
SELECT COUNT(*) 
FROM support_interaction_recordings 
WHERE DATE(created_at) = CURRENT_DATE;
```

2. **Recordings Expiring Soon:**
```sql
SELECT COUNT(*) 
FROM v_support_recordings_pending_deletion;
```

3. **Recordings Ready for Deletion:**
```sql
SELECT COUNT(*) 
FROM v_support_recordings_ready_for_deletion;
```

### **Weekly Reports**

1. **Total Recordings:**
```sql
SELECT 
  module,
  interaction_type,
  COUNT(*) as total,
  COUNT(*) FILTER (WHERE deleted_at IS NULL) as active,
  COUNT(*) FILTER (WHERE deleted_at IS NOT NULL) as deleted
FROM support_interaction_recordings
GROUP BY module, interaction_type;
```

2. **Export Activity:**
```sql
SELECT 
  DATE(created_at) as date,
  COUNT(*) as exports,
  COUNT(DISTINCT recording_id) as unique_recordings
FROM support_recording_exports
GROUP BY DATE(created_at)
ORDER BY date DESC;
```

---

## ✅ **PRODUCTION READINESS**

- ✅ Database schema complete
- ✅ API endpoints complete
- ✅ UI components complete
- ✅ Module integration complete
- ✅ Documentation complete
- ⚠️ Webhook configuration (external setup)
- ⚠️ Cron job setup (external setup)

---

**Last Updated:** 2025-01-19  
**Status:** ✅ **READY FOR PRODUCTION**


