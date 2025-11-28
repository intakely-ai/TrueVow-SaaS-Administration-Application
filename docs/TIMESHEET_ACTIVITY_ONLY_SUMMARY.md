# ⏱️ Timesheet: Activity-Based Only

**Date:** 2025-01-19  
**Status:** ✅ **IMPLEMENTED**

---

## 🎯 Core Principle

**ONLY ACTIVITY COUNTS FOR TIMESHEET - LOGIN TIME DOES NOT COUNT**

---

## ✅ What Counts

### **Billable Hours = Active Time Only**

**Active Time Includes:**
- ✅ Viewing tickets, tenants, contacts
- ✅ Creating/updating/deleting records
- ✅ Exporting data
- ✅ Searching/filtering
- ✅ Any action in the system

**Formula:**
```
Billable Hours = Active Time (seconds) / 3600
```

---

## ❌ What Does NOT Count

### **Reference Only (Not Counted):**
- ❌ **Login Time** - Just being logged in
- ❌ **Idle Time** - No activity for 5+ minutes
- ❌ **Break Time** - No activity for 15+ minutes
- ❌ **Session Time** - Total time logged in

**These are tracked for reference but do NOT count toward timesheet.**

---

## 📊 Example

### **Scenario:**
- Employee logs in: 9:00 AM
- Performs activities: 9:00 AM - 12:00 PM (3 hours)
- Goes idle: 12:00 PM - 1:00 PM (1 hour idle)
- Performs activities: 1:00 PM - 4:00 PM (3 hours)
- Goes idle: 4:00 PM - 5:00 PM (1 hour idle)
- Logs out: 5:00 PM

### **Timesheet Entry:**
```json
{
  "date": "2025-01-19",
  "billableHours": 6.0,           // ✅ ONLY THIS COUNTS
  "activeTimeSeconds": 21600,     // ✅ ONLY THIS COUNTS (6 hours)
  "loggedInTimeSeconds": 28800,   // Reference only (8 hours logged in)
  "idleTimeSeconds": 7200,        // Reference only (2 hours idle)
  "breakTimeSeconds": 0           // Reference only
}
```

**Result:** Timesheet shows **6.0 billable hours**, not 8 hours.

---

## 🔄 How It Works

### **1. Activity Detection**
- Every action in the system is logged
- Actions include: view, create, update, delete, export, search, etc.
- Each action starts/resets an "active period"

### **2. Active Periods**
- **Active Period:** User performing actions → **COUNTS FOR TIMESHEET** ✅
- **Idle Period:** No activity for 5+ minutes → **DOES NOT COUNT** ❌
- **Break Period:** No activity for 15+ minutes → **DOES NOT COUNT** ❌

### **3. Timesheet Calculation**
- Sum of all active periods = billable hours
- Login time tracked separately (for reference only)
- Idle/break time tracked separately (for reference only)

---

## 📋 Database Tables

### **`system_timesheet_entries`** ✅
- **`active_time_seconds`** - ONLY THIS COUNTS
- **`billable_hours`** - Calculated from active time only
- **`logged_in_time_seconds`** - Reference only, NOT counted
- **`idle_time_seconds`** - Reference only, NOT counted
- **`break_time_seconds`** - Reference only, NOT counted

### **`system_activity_time_periods`** ✅
- Tracks detailed activity periods
- **`period_type`:** 'active' (counts), 'idle' (doesn't count), 'break' (doesn't count)
- Only 'active' periods count for timesheet

---

## 🎯 Key Points

1. **Login time is tracked** but does NOT count toward timesheet
2. **Only active work time counts** for billable hours
3. **Idle time is shown** for reference but NOT counted
4. **Break time is shown** for reference but NOT counted
5. **Desktop and mobile** both count equally (activity-based)

---

## 📊 Timesheet Report Example

```
Employee: John Doe
Date: 2025-01-19

Billable Hours: 6.5 hours ✅ (ONLY THIS COUNTS)

Reference Metrics:
- Logged In: 8.0 hours (for reference)
- Idle: 1.0 hour (for reference)
- Break: 0.5 hours (for reference)

Activity Breakdown:
- Total Activities: 127
- Desktop: 5.0 hours
- Mobile: 1.5 hours
- Productivity Score: 85/100
```

---

## ✅ Benefits

1. **Accurate Billing** - Only pay for actual work
2. **Fair Measurement** - No credit for idle time
3. **Productivity Insights** - See actual vs logged-in time
4. **Transparency** - Clear breakdown of time
5. **Automated** - No manual time entry needed

---

**Last Updated:** 2025-01-19  
**Status:** ✅ **ACTIVITY-BASED TIMESHEET IMPLEMENTED**

