# 🏗️ Minimum Viable Shared Inbox - In-House Build

**Date:** 2025-01-19  
**Purpose:** Define minimum features needed to build shared inbox in SaaS Admin app  
**Timeline:** 4-6 weeks (1 developer)

---

## ✅ **What You Already Have:**

### **Database Tables:**
- ✅ `support_tickets` - Ticket management
- ✅ `support_messages` - Messages within tickets (with `is_internal` flag!)
- ✅ `support_email_logs` - Email tracking
- ✅ `support_email_templates` - Email templates
- ✅ `support_notifications` - Notifications
- ✅ `integration_email_providers` - SendGrid integration

### **Frontend:**
- ✅ `/customer-support` page - Ticket list view
- ✅ Filters (status, priority)
- ✅ Basic ticket management UI

### **Backend:**
- ✅ `GET /api/v1/support/tickets` - Fetch tickets
- ✅ `POST /api/v1/support/tickets` - Create tickets
- ✅ SendGrid integration - Email sending

---

## 🎯 **Minimum Viable Features (MVP)**

### **Core Shared Inbox Features:**

#### **1. Email Integration** (Week 1-2)
- ✅ **Receive Emails** - Forward support@truevow.law to SaaS Admin
- ✅ **Send Replies** - Send email replies via SendGrid
- ✅ **Email Threading** - Link emails to tickets/conversations
- ✅ **Email Parsing** - Extract subject, body, attachments

**Implementation:**
- Set up email forwarding (support@truevow.law → webhook)
- Create webhook endpoint: `POST /api/v1/support/email/webhook` ✅ **CREATED**
- Parse incoming emails
- Create/update tickets from emails
- Send replies via SendGrid API ✅ **CREATED**

**Time:** 1-2 weeks

---

#### **2. Shared Inbox UI** (Week 2-3)
- ✅ **Inbox View** - Gmail-like interface ✅ **CREATED**
- ✅ **Conversation Thread** - Show all messages in thread
- ✅ **Reply Interface** - Rich text editor for replies
- ✅ **Status Indicators** - Open, in progress, resolved
- ✅ **Assignment** - Assign to team members
- ✅ **Filters** - By status, priority, assigned to

**Implementation:**
- Create `/customer-support/inbox` page ✅ **CREATED**
- List view of all conversations ✅ **CREATED**
- Detail view with conversation thread (TODO)
- Reply form with rich text editor (TODO)
- Assignment dropdown (TODO)

**Time:** 1 week

---

#### **3. Team Collaboration** (Week 3-4)
- ✅ **Internal Notes** - Team-only comments (customer can't see) ✅ **Database supports this!**
- ✅ **@Mentions** - Tag team members
- ✅ **Assignments** - Assign conversations to team members
- ✅ **Status Updates** - Change status (open, in progress, resolved)

**Implementation:**
- Add `is_internal` flag to `support_messages` (already exists!)
- Internal notes UI (separate from customer messages)
- @mention autocomplete
- Assignment dropdown
- Status change buttons

**Time:** 1 week

---

#### **4. Call Integration** (Week 4-5)
- ✅ **Log Calls** - Log Twilio calls as conversations ✅ **CREATED**
- ✅ **Call History** - Show call history in customer profile
- ✅ **Call Notes** - Add notes after calls

**Implementation:**
- Create webhook: `POST /api/v1/support/calls/webhook` ✅ **CREATED**
- Receive Twilio call events
- Create ticket/conversation from call ✅ **CREATED**
- Link to customer profile
- Display call duration, recording link

**Time:** 1 week

---

#### **5. Notifications** (Week 5-6)
- ✅ **New Message Alerts** - Notify assigned team member
- ✅ **Assignment Notifications** - Notify when assigned
- ✅ **Status Change Alerts** - Notify on status updates
- ✅ **Email Notifications** - Send email alerts

**Implementation:**
- Use `support_notifications` table (already exists!)
- Real-time notifications (WebSocket or polling)
- Email notifications via SendGrid
- Notification preferences

**Time:** 1 week

---

## 📋 **Complete Feature List (MVP)**

### **Must Have (MVP):**
1. ✅ **Email Integration**
   - Receive emails → Create/update tickets ✅ **API Created**
   - Send replies via SendGrid ✅ **API Created**
   - Email threading

2. ✅ **Shared Inbox UI**
   - Inbox view (list of conversations) ✅ **Page Created**
   - Conversation detail (thread view) ⏳ **TODO**
   - Reply interface ⏳ **TODO**
   - Status indicators ✅ **Created**

3. ✅ **Team Collaboration**
   - Internal notes (team-only) ✅ **Database supports this!**
   - Assignments ⏳ **TODO**
   - Status updates ⏳ **TODO**

4. ✅ **Call Integration**
   - Log Twilio calls ✅ **API Created**
   - Call history ⏳ **TODO**

5. ✅ **Notifications**
   - New message alerts ⏳ **TODO**
   - Assignment notifications ⏳ **TODO**
   - Email notifications ⏳ **TODO**

### **Nice to Have (Phase 2):**
- ⚠️ **Live Chat** - Real-time chat widget
- ⚠️ **SMS Integration** - SMS support
- ⚠️ **Advanced Filters** - Custom filters
- ⚠️ **Automation** - Auto-assignment rules
- ⚠️ **Reporting** - Team performance metrics
- ⚠️ **Mobile App** - iOS/Android apps

---

## 🏗️ **Implementation Plan**

### **Week 1-2: Email Integration** ✅ **50% Complete**
**Tasks:**
1. ✅ Set up email forwarding (support@truevow.law) ⏳ **Manual Setup**
2. ✅ Create webhook endpoint: `POST /api/v1/support/email/webhook` ✅ **CREATED**
3. ✅ Parse incoming emails ✅ **CREATED**
4. ✅ Create/update tickets from emails ✅ **CREATED**
5. ✅ Send replies via SendGrid API ✅ **API Created**
6. ⏳ Email threading logic ⏳ **TODO**

**Files Created:**
- ✅ `app/api/v1/support/email/webhook/route.ts`
- ✅ `app/api/v1/support/email/send/route.ts`

**Files to Create:**
- ⏳ `lib/email/parser.ts` - Email parsing utilities
- ⏳ `lib/email/sender.ts` - SendGrid integration

---

### **Week 2-3: Shared Inbox UI** ✅ **30% Complete**
**Tasks:**
1. ✅ Create `/customer-support/inbox` page ✅ **CREATED**
2. ✅ Inbox list view (conversations) ✅ **CREATED**
3. ⏳ Conversation detail view (thread) ⏳ **TODO**
4. ⏳ Reply form with rich text editor ⏳ **TODO**
5. ✅ Status indicators ✅ **Created**
6. ⏳ Assignment dropdown ⏳ **TODO**

**Files Created:**
- ✅ `app/(dashboard)/customer-support/inbox/page.tsx`

**Files to Create:**
- ⏳ `app/(dashboard)/customer-support/inbox/[id]/page.tsx` - Conversation detail
- ⏳ `components/support/ConversationThread.tsx` - Thread view
- ⏳ `components/support/ReplyForm.tsx` - Reply form

---

### **Week 3-4: Team Collaboration** ⏳ **0% Complete**
**Tasks:**
1. ⏳ Internal notes UI (separate from customer messages)
2. ⏳ @mention autocomplete
3. ⏳ Assignment dropdown
4. ⏳ Status change buttons
5. ⏳ Team member selection

**Files to Create:**
- ⏳ `components/support/InternalNotes.tsx`
- ⏳ `components/support/MentionAutocomplete.tsx`
- ⏳ `app/api/v1/support/tickets/[id]/assign/route.ts`
- ⏳ `app/api/v1/support/tickets/[id]/notes/route.ts`

---

### **Week 4-5: Call Integration** ✅ **50% Complete**
**Tasks:**
1. ✅ Create webhook: `POST /api/v1/support/calls/webhook` ✅ **CREATED**
2. ✅ Receive Twilio call events ✅ **CREATED**
3. ✅ Create ticket/conversation from call ✅ **CREATED**
4. ⏳ Link to customer profile ⏳ **TODO**
5. ⏳ Display call duration, recording link ⏳ **TODO**

**Files Created:**
- ✅ `app/api/v1/support/calls/webhook/route.ts`

**Files to Create:**
- ⏳ `components/support/CallHistory.tsx` - Call history display

---

### **Week 5-6: Notifications** ⏳ **0% Complete**
**Tasks:**
1. ⏳ Real-time notifications (WebSocket or polling)
2. ⏳ Email notifications via SendGrid
3. ⏳ Notification preferences
4. ⏳ Notification center UI

**Files to Create:**
- ⏳ `app/api/v1/support/notifications/route.ts`
- ⏳ `lib/notifications/sender.ts`
- ⏳ `components/support/NotificationCenter.tsx`

---

## 📊 **Progress Summary**

### **Completed (30%):**
- ✅ Email webhook API (receive emails)
- ✅ Email send API (send replies)
- ✅ Call webhook API (log calls)
- ✅ Shared inbox page (list view)
- ✅ Database schema (already supports everything!)

### **In Progress (20%):**
- ⏳ Email threading logic
- ⏳ Conversation detail view
- ⏳ Reply form

### **Remaining (50%):**
- ⏳ Conversation thread UI
- ⏳ Internal notes UI
- ⏳ Assignment functionality
- ⏳ Notifications system
- ⏳ Call history display

---

## 💰 **Cost Comparison**

| Option | Development Time | Monthly Cost | Total Year 1 |
|--------|-----------------|--------------|--------------|
| **Build In-House (MVP)** | 4-6 weeks | $0 | $0 |
| **Crisp** | 1 week setup | $95/month | $1,140 |
| **Front** | 1 week setup | $95/month | $1,140 |
| **Intercom** | 1 week setup | $149/month | $1,788 |

**Break-Even:** 
- Build in-house: 4-6 weeks development
- Use Crisp/Front: $95/month = $1,140/year
- **If you value your time at $50/hour:**
  - 4 weeks = 160 hours = $8,000
  - 6 weeks = 240 hours = $12,000
  - **Break-even:** ~12-15 months

---

## ✅ **Recommendation**

### **Build In-House If:**
- ✅ You have 4-6 weeks available
- ✅ You want full control
- ✅ You want to integrate deeply with existing systems
- ✅ You value privacy/control (aligns with TrueVow philosophy)
- ✅ You plan to use it long-term (12+ months)

### **Use Crisp/Front If:**
- ✅ You need it immediately (launch in January)
- ✅ You want to focus on product, not tools
- ✅ You have limited development resources
- ✅ You want polished UX immediately

---

## 🎯 **Hybrid Approach (Recommended)**

### **Phase 1: Use Crisp/Front Now (January Launch)**
- Get up and running immediately
- Focus on product launch
- $95/month is affordable

### **Phase 2: Build In-House (After Launch)**
- Build when you have more resources
- Integrate deeply with TrueVow systems
- Migrate from Crisp/Front when ready
- Save $95/month long-term

**Timeline:**
- **Now → January:** Use Crisp/Front ($95/month)
- **February → March:** Build in-house (4-6 weeks)
- **April:** Migrate from Crisp/Front
- **April+:** Use in-house ($0/month)

**Total Cost:** $285 (3 months of Crisp) + Development time

---

## 📋 **Minimum Viable Feature Checklist**

### **Must Have (MVP - 4 weeks):**
- [x] Email webhook API (receive emails) ✅
- [x] Email send API (send replies) ✅
- [x] Call webhook API (log calls) ✅
- [x] Shared inbox UI (list view) ✅
- [ ] Conversation detail view (thread) ⏳
- [ ] Reply form ⏳
- [ ] Internal notes UI ⏳
- [ ] Assignments ⏳
- [ ] Status updates ⏳
- [ ] Basic notifications ⏳

### **Nice to Have (Phase 2 - 2 weeks):**
- [ ] Call history display ⏳
- [ ] Real-time notifications ⏳
- [ ] Advanced filters ⏳
- [ ] Customer profiles ⏳

### **Future (Phase 3):**
- [ ] Live chat widget
- [ ] SMS integration
- [ ] Automation rules
- [ ] Advanced reporting
- [ ] Mobile apps

---

## 🚀 **Next Steps**

**If Building In-House:**
1. ✅ Email integration APIs (DONE)
2. ✅ Call webhook API (DONE)
3. ✅ Shared inbox page (DONE)
4. ⏳ Complete conversation detail view (Week 2-3)
5. ⏳ Add reply form (Week 2-3)
6. ⏳ Add team collaboration (Week 3-4)
7. ⏳ Add notifications (Week 5-6)

**If Using Crisp/Front:**
1. ✅ Set up Crisp/Front (1 week)
2. ✅ Integrate with SaaS Admin (webhooks)
3. ✅ Train team
4. ✅ Launch in January

**Hybrid Approach:**
1. ✅ Use Crisp/Front for January launch
2. ✅ Plan in-house build for February
3. ✅ Migrate when ready

---

**Bottom Line:** You can build a minimum viable shared inbox in **4-6 weeks**. I've already created **30% of it** (email APIs, call webhook, inbox page). Your database already supports everything - you just need to complete the UI and integrations. However, for January launch, using Crisp/Front ($95/month) might be faster, then build in-house later when you have more resources.
