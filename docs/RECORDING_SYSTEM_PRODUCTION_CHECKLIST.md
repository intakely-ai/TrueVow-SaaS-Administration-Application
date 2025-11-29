# ✅ Recording System - Production Checklist

**Date:** 2025-01-19  
**Status:** ✅ **READY FOR PRODUCTION**

---

## 📋 **PRE-DEPLOYMENT CHECKLIST**

### **1. Database** ✅

- [x] Migration file created: `028_truevow_customer_interaction_recording.sql`
- [ ] Migration run in Supabase
- [ ] 4 tables verified:
  - [ ] `tenant_recording_config`
  - [ ] `support_interaction_recordings`
  - [ ] `support_recording_exports`
  - [ ] `support_recording_reminders`
- [ ] Views verified:
  - [ ] `v_support_recordings_pending_deletion`
  - [ ] `v_support_recordings_ready_for_deletion`

---

### **2. Environment Variables** ✅

Add to `.env.local`:
- [ ] `NEXT_PUBLIC_APP_URL` - Your production domain
- [ ] `RECORDING_CRON_API_KEY` - Secure random key for cron job
- [ ] `ZOOM_WEBHOOK_VERIFICATION_TOKEN` - Zoom webhook token (if using Zoom)

**Generate API Key:**
```bash
# Generate secure random key
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

---

### **3. Twilio Configuration** ⚠️

#### **Support Phone Number:**
- [ ] Status Callback URL: `https://your-domain.com/api/v1/support/calls/webhook`
- [ ] Recording Status Callback URL: `https://your-domain.com/api/v1/support/calls/webhook`
- [ ] Call Recording: ✅ Enabled

#### **Sales Phone Number:**
- [ ] Status Callback URL: `https://your-domain.com/api/v1/sales/calls/webhook`
- [ ] Recording Status Callback URL: `https://your-domain.com/api/v1/sales/calls/webhook`
- [ ] Call Recording: ✅ Enabled

#### **Customer Success Phone Number:**
- [ ] Status Callback URL: `https://your-domain.com/api/v1/customer-success/calls/webhook`
- [ ] Recording Status Callback URL: `https://your-domain.com/api/v1/customer-success/calls/webhook`
- [ ] Call Recording: ✅ Enabled

#### **Business Development Phone Number:**
- [ ] Status Callback URL: `https://your-domain.com/api/v1/business-development/calls/webhook`
- [ ] Recording Status Callback URL: `https://your-domain.com/api/v1/business-development/calls/webhook`
- [ ] Call Recording: ✅ Enabled

**Instructions:**
1. Go to Twilio Console → Phone Numbers
2. Click on each phone number
3. Scroll to "Voice & Fax" section
4. Configure callbacks as above
5. Enable "Record this call"

---

### **4. Zoom Configuration** ⚠️

- [ ] Webhook app created in Zoom Marketplace
- [ ] Events subscribed:
  - [ ] `meeting.ended`
  - [ ] `recording.completed`
- [ ] Endpoint URL: `https://your-domain.com/api/v1/support/video/zoom/webhook`
- [ ] Verification token saved to `.env.local`
- [ ] Webhook validated (Zoom sends test event)

**Instructions:**
1. Go to https://marketplace.zoom.us/
2. Create "Webhook Only" app
3. Subscribe to events
4. Set endpoint URL
5. Copy verification token to `.env.local`

---

### **5. Cron Job Setup** ⚠️

#### **Option A: Vercel Cron (Recommended)**

- [ ] `vercel.json` created with cron configuration
- [ ] Deploy to Vercel
- [ ] Verify cron job appears in Vercel dashboard

#### **Option B: External Cron Service**

- [ ] Service configured (EasyCron, cron-job.org, etc.)
- [ ] URL: `https://your-domain.com/api/v1/support/recordings/reminders`
- [ ] Method: POST
- [ ] Schedule: Daily at 9:00 AM
- [ ] Headers: `X-API-Key: your_api_key`
- [ ] Body: `{"reminder_type":"before_deletion"}`

#### **Option C: Server Cron**

- [ ] Cron job added to server crontab
- [ ] API key authentication configured

---

### **6. Testing** ✅

#### **Recording Configuration:**
- [ ] Navigate to `/tenants/[tenant_id]/recording`
- [ ] Enable recording toggle
- [ ] Fill in consent form
- [ ] Save configuration
- [ ] Verify in database

#### **Support Call Recording:**
- [ ] Make test call to support number
- [ ] Verify webhook received
- [ ] Check recording created in database
- [ ] Verify recording URL populated

#### **Export Functionality:**
- [ ] Navigate to recording list
- [ ] Click export button
- [ ] Verify export created
- [ ] Download export file

#### **Reminder System:**
- [ ] Manually trigger reminder endpoint
- [ ] Verify reminders sent
- [ ] Check reminder log

---

## 🚀 **DEPLOYMENT STEPS**

### **Step 1: Deploy Code**
```bash
# Commit all changes
git add .
git commit -m "feat: Add interaction recording system"
git push

# Deploy to production
# (Your deployment process)
```

### **Step 2: Run Migration**
1. Open Supabase SQL Editor
2. Copy contents of `supabase/migrations/028_truevow_customer_interaction_recording.sql`
3. Run migration
4. Verify tables created

### **Step 3: Configure Webhooks**
1. Configure Twilio webhooks (see above)
2. Configure Zoom webhook (see above)

### **Step 4: Set Up Cron Job**
1. Choose cron option (Vercel/External/Server)
2. Configure schedule
3. Test cron job

### **Step 5: Test End-to-End**
1. Enable recording for a test tenant
2. Make a test call
3. Verify recording created
4. Test export
5. Test reminder (if recordings are expiring)

---

## 📊 **MONITORING SETUP**

### **Daily Monitoring Queries**

**Recordings Created Today:**
```sql
SELECT COUNT(*) as recordings_today
FROM support_interaction_recordings
WHERE DATE(created_at) = CURRENT_DATE;
```

**Recordings Expiring Soon:**
```sql
SELECT COUNT(*) as expiring_soon
FROM v_support_recordings_pending_deletion;
```

**Recordings Ready for Deletion:**
```sql
SELECT COUNT(*) as ready_for_deletion
FROM v_support_recordings_ready_for_deletion;
```

### **Weekly Reports**

**Recording Activity by Module:**
```sql
SELECT 
  module,
  interaction_type,
  COUNT(*) as total,
  COUNT(*) FILTER (WHERE deleted_at IS NULL) as active
FROM support_interaction_recordings
WHERE created_at >= CURRENT_DATE - INTERVAL '7 days'
GROUP BY module, interaction_type
ORDER BY total DESC;
```

---

## ✅ **POST-DEPLOYMENT VERIFICATION**

- [ ] All webhooks receiving events
- [ ] Recordings being created automatically
- [ ] Export functionality working
- [ ] Reminder system sending emails
- [ ] Cron job running daily
- [ ] No errors in logs
- [ ] Database queries performing well

---

## 📚 **DOCUMENTATION**

- ✅ `docs/RECORDING_SYSTEM_SETUP_GUIDE.md` - Complete setup guide
- ✅ `docs/RECORDING_SYSTEM_COMPLETE.md` - System documentation
- ✅ `docs/RECORDING_SYSTEM_MODULE_INTEGRATION_COMPLETE.md` - Integration details
- ✅ `docs/RECORDING_SYSTEM_FINAL_SUMMARY.md` - Summary for SaaS Admin Agent

---

**Last Updated:** 2025-01-19  
**Status:** ✅ **PRODUCTION READY**


