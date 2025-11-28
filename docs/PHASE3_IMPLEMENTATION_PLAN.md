# Phase 3 Implementation Plan - Outcome-Based Billing & Marketing Automation

**Date:** 2025-01-19  
**Based on:** TrueVow Pricing Page Analysis

---

## 🎯 Pricing Model Analysis

### **Current Pricing Tiers:**

1. **Free Tier** - $0/month
   - 11 FREE bookings (90-day period)
   - Website chatbot only
   - No phone intake, qualification, or booking

2. **Solo & Small Firm** - $29 per qualified booking
   - 11 FREE bookings initially (90 days)
   - Then $29/booking billed monthly
   - Pay-per-outcome model

3. **Founding Member** - Discount program
   - 3 FREE bookings/month while active
   - $19/booking (vs $29 standard)
   - Requires: paid membership + settlement data + referrals

4. **Premium Intake** - $1,979/month
   - Unlimited bookings
   - With Settle + Draft: $2,479/month

---

## 📋 Phase 3 Features to Implement

### **1. Outcome-Based Billing**
- Track qualified bookings (A/B/C/F ratings)
- Track closed cases and revenue
- Calculate billing based on outcomes
- Settlement contribution tracking
- Free booking allocation management

### **2. Founding Member Program**
- Eligibility tracking
- Referral tracking (3 attorneys/year)
- Settlement data contribution tracking
- Activity requirements (1 booking/month OR 1 settlement/month OR 3 referrals/year)
- Discount application and management

### **3. Free Tier Management**
- 11 free bookings allocation
- 90-day trial period tracking
- Free booking usage tracking
- Upgrade triggers

### **4. Marketing Automation**
- Referral program automation
- Lead processing automation
- Channel-specific automation
- GTM strategy execution

---

## 🗄️ Database Tables Needed

### **Outcome-Based Billing:**
1. `billing_outcome_tracking` - Track qualified bookings, closed cases
2. `billing_settlement_contributions` - Track settlement data contributions
3. `billing_free_allocations` - Track free booking allocations
4. `billing_outcome_invoices` - Generate invoices based on outcomes

### **Founding Member Program:**
5. `sales_founding_members` - Founding member status and eligibility
6. `sales_referrals` - Track attorney referrals
7. `sales_referral_rewards` - Referral rewards and tracking

### **Marketing Automation:**
8. `marketing_campaigns` - Marketing campaign management
9. `marketing_channel_automation` - Channel-specific automation rules
10. `marketing_lead_processing` - Automated lead processing workflows
11. `marketing_gtm_strategies` - GTM strategy execution

---

## 🚀 Implementation Steps

1. Create migration for Phase 3 tables
2. Build API endpoints for outcome-based billing
3. Build API endpoints for founding member program
4. Build API endpoints for marketing automation
5. Build admin UI for Phase 3 features
6. Integrate with existing billing system

---

**Next:** Creating migration file...

