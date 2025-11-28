# ⏱️ Activity-Based Timesheet System

**Date:** 2025-01-19  
**Status:** ✅ **IMPLEMENTED**

---

## 🎯 Core Principle

**ONLY ACTIVITY COUNTS FOR TIMESHEET - LOGIN TIME DOES NOT COUNT**

### **What Counts:**
- ✅ **Active Time** - Time spent performing actions in the system
- ✅ **Productive Work** - Creating, updating, resolving, managing
- ✅ **Actual Activity** - Every action recorded in activity logs

### **What Does NOT Count:**
- ❌ **Login Time** - Just being logged in doesn't count
- ❌ **Idle Time** - No activity = no time counted
- ❌ **Break Time** - Extended idle periods don't count

---

## 📊 Timesheet Calculation

### **Formula:**
```
Billable Hours = Active Time (seconds) / 3600

Example:
- Logged in: 8 hours (28,800 seconds)
- Active work: 4 hours (14,400 seconds)
- Idle: 3 hours (10,800 seconds)
- Break: 1 hour (3,600 seconds)

Timesheet Entry:
- Billable Hours: 4.0 hours ✅ (ONLY active time counts)
- Logged In: 8.0 hours (for reference only)
- Idle: 3.0 hours (for reference only)
- Break: 1.0 hours (for reference only)
```

---

## 🔄 How It Works

### **1. Activity Tracking**
- Every action in the system is logged
- Actions include: view, create, update, delete, export, etc.
- Each action starts/resets an "active period"

### **2. Active Periods**
- **Active Period:** User performing actions (counts for timesheet)
- **Idle Period:** No activity for 5+ minutes (doesn't count)
- **Break Period:** No activity for 15+ minutes (doesn't count)

### **3. Timesheet Calculation**
- Sum of all active periods = billable hours
- Login time tracked separately (for reference only)
- Idle/break time tracked separately (for reference only)

---

## 📋 Database Tables

### **1. `system_timesheet_entries`** ✅
- **Primary Table** for timesheet data
- **`active_time_seconds`** - ONLY THIS COUNTS
- **`billable_hours`** - Calculated from active time only
- **`logged_in_time_seconds`** - Reference only, NOT counted
- **`idle_time_seconds`** - Reference only, NOT counted
- **`break_time_seconds`** - Reference only, NOT counted

### **2. `system_activity_time_periods`** ✅
- Tracks detailed activity periods
- **`period_type`:** 'active', 'idle', 'break'
- Only 'active' periods count for timesheet

### **3. `system_timesheet_summaries`** ✅
- Weekly/monthly summaries
- **`total_active_hours`** - ONLY THIS COUNTS
- **`total_billable_hours`** - Same as active hours
- **`total_logged_in_hours`** - Reference only

---

## 🎯 Key Features

### **1. Activity-Based Only**
- ✅ Only counts time when user is actually working
- ✅ No credit for just being logged in
- ✅ Accurate productivity measurement

### **2. Desktop vs Mobile Tracking**
- ✅ Tracks time on desktop vs mobile app
- ✅ Both count equally (activity-based)
- ✅ Shows device breakdown

### **3. Automatic Calculation**
- ✅ Auto-calculates when activity period ends
- ✅ Auto-calculates when session ends
- ✅ Real-time timesheet updates

### **4. Reference Metrics**
- ✅ Login time tracked (for reference)
- ✅ Idle time tracked (for reference)
- ✅ Productivity percentage (for reference)
- ✅ But ONLY active time counts for timesheet

---

## 📊 Example Timesheet Entry

```json
{
  "date": "2025-01-19",
  "billableHours": 6.5,        // ONLY THIS COUNTS ✅
  "activeTimeSeconds": 23400,  // ONLY THIS COUNTS ✅
  "loggedInTimeSeconds": 28800, // Reference only (8 hours logged in)
  "idleTimeSeconds": 3600,     // Reference only (1 hour idle)
  "breakTimeSeconds": 1800,    // Reference only (30 min break)
  "activityCount": 127,         // Number of activities
  "productivityScore": 85,      // Productivity score
  "desktopHours": 5.0,          // Time on desktop
  "mobileHours": 1.5            // Time on mobile
}
```

**Interpretation:**
- Employee logged in for 8 hours
- But only 6.5 hours of actual work (activity)
- **Timesheet shows: 6.5 billable hours** ✅
- Login time shown for reference only

---

## 🔧 Functions

### **`calculate_timesheet_from_activity()`**
- Calculates timesheet from activity logs
- **ONLY counts active periods**
- Ignores idle/break/login time
- Auto-runs when activity period ends

### **`getTimesheetEntry()`**
- Returns timesheet for a date
- **Returns billable hours (active time only)**
- Includes reference metrics (login, idle, break)

### **`getWeeklyTimesheet()`**
- Weekly summary
- **Total billable hours = sum of active time**
- Login time shown for reference

### **`getMonthlyTimesheet()`**
- Monthly summary
- **Total billable hours = sum of active time**
- Login time shown for reference

---

## ✅ Benefits

1. **Accurate Billing** - Only pay for actual work
2. **Fair Measurement** - No credit for idle time
3. **Productivity Insights** - See actual vs logged-in time
4. **Transparency** - Clear breakdown of time
5. **Automated** - No manual time entry needed

---

## 📋 API Endpoints (To Be Built)

- `GET /api/v1/timesheet/entries` - Get timesheet entries
- `GET /api/v1/timesheet/entries/[date]` - Get specific day
- `GET /api/v1/timesheet/weekly` - Weekly summary
- `GET /api/v1/timesheet/monthly` - Monthly summary
- `GET /api/v1/timesheet/export` - Export timesheet

---

## 🎯 Summary

**Key Point:** Login time is tracked for reference, but **ONLY active time counts for timesheet**.

**Example:**
- Employee logs in at 9 AM, logs out at 5 PM (8 hours)
- But only performs activities for 5 hours
- **Timesheet shows: 5.0 billable hours** ✅
- Login time (8 hours) shown for reference only

---

**Last Updated:** 2025-01-19  
**Status:** ✅ **ACTIVITY-BASED TIMESHEET IMPLEMENTED**

