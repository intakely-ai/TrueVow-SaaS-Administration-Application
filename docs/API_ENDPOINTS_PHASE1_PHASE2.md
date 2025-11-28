# 📋 API Endpoints - Phase 1 & Phase 2

**Date:** 2025-01-19  
**Status:** Implementation Plan

---

## 🎯 Overview

API endpoints for Phase 1 (Critical) and Phase 2 (High Priority) features.

---

## 💰 BILLING ENDPOINTS

### **Usage-Based Billing**

#### `GET /api/v1/billing/usage-pricing-rules`
Get all usage pricing rules

#### `GET /api/v1/billing/usage-pricing-rules/[plan_id]`
Get pricing rules for a specific plan

#### `POST /api/v1/billing/usage-pricing-rules`
Create new pricing rule

#### `PUT /api/v1/billing/usage-pricing-rules/[rule_id]`
Update pricing rule

#### `POST /api/v1/billing/usage/invoice-items`
Generate usage-based invoice items for a period

#### `GET /api/v1/billing/usage/invoice-items/[invoice_id]`
Get usage items for an invoice

---

### **Prepaid Billing**

#### `GET /api/v1/billing/prepaid/balance/[tenant_id]`
Get prepaid balance for tenant

#### `POST /api/v1/billing/prepaid/credits`
Purchase prepaid credits

#### `GET /api/v1/billing/prepaid/credits/[tenant_id]`
Get all credits for tenant

#### `POST /api/v1/billing/prepaid/apply`
Apply prepaid credits to invoice

---

## 🚀 SALES AUTOMATION ENDPOINTS

### **Onboarding**

#### `GET /api/v1/sales/onboarding/templates`
Get all onboarding templates

#### `POST /api/v1/sales/onboarding/templates`
Create onboarding template

#### `GET /api/v1/sales/onboarding/progress/[tenant_id]`
Get onboarding progress for tenant

#### `POST /api/v1/sales/onboarding/start`
Start onboarding for tenant

#### `GET /api/v1/sales/onboarding/tasks/[tenant_id]`
Get onboarding tasks for tenant

#### `PUT /api/v1/sales/onboarding/tasks/[task_id]`
Update task status

---

### **Sales Pipeline**

#### `GET /api/v1/sales/pipeline/stages`
Get all pipeline stages

#### `POST /api/v1/sales/pipeline/stages`
Create pipeline stage

#### `GET /api/v1/sales/pipeline/cycle/[lead_id]`
Get cycle tracking for lead

#### `POST /api/v1/sales/pipeline/advance`
Advance lead to next stage

#### `GET /api/v1/sales/pipeline/stuck`
Get stuck leads

#### `POST /api/v1/sales/pipeline/automation`
Create stage automation rule

---

### **Provisioning**

#### `GET /api/v1/sales/provisioning/workflows`
Get provisioning workflows

#### `POST /api/v1/sales/provisioning/start`
Start provisioning for tenant

#### `GET /api/v1/sales/provisioning/status/[tenant_id]`
Get provisioning status

#### `GET /api/v1/sales/provisioning/containers/[tenant_id]`
Get container status for tenant

#### `GET /api/v1/sales/provisioning/tasks/[tenant_id]`
Get implementation tasks

---

### **LLM Agents**

#### `GET /api/v1/sales/llm/agents`
Get all LLM agents

#### `POST /api/v1/sales/llm/agents`
Create LLM agent

#### `POST /api/v1/sales/llm/conversations/start`
Start conversation with lead

#### `GET /api/v1/sales/llm/conversations/[conversation_id]`
Get conversation details

#### `GET /api/v1/sales/llm/performance`
Get agent performance metrics

---

### **Reminders & Scripts**

#### `GET /api/v1/sales/reminders`
Get all reminders

#### `POST /api/v1/sales/reminders`
Create reminder

#### `GET /api/v1/sales/scripts`
Get script library

#### `POST /api/v1/sales/scripts`
Create script

#### `GET /api/v1/sales/nudges/[lead_id]`
Get nudges for lead

---

### **Calendar & Demos**

#### `GET /api/v1/sales/demos`
Get all demos

#### `POST /api/v1/sales/demos`
Schedule demo

#### `GET /api/v1/sales/meetings`
Get all meetings

#### `POST /api/v1/sales/meetings`
Schedule meeting

#### `GET /api/v1/sales/calendar/integrations`
Get calendar integrations

#### `POST /api/v1/sales/calendar/integrations`
Connect calendar

---

### **Qualification & Closing**

#### `GET /api/v1/sales/qualification/criteria`
Get qualification frameworks

#### `POST /api/v1/sales/qualification/assess`
Assess lead qualification

#### `GET /api/v1/sales/qualification/[lead_id]`
Get qualification for lead

#### `GET /api/v1/sales/followups`
Get all follow-ups

#### `POST /api/v1/sales/followups`
Schedule follow-up

#### `GET /api/v1/sales/closing/activities/[lead_id]`
Get closing activities for lead

#### `POST /api/v1/sales/closing/activities`
Create closing activity

---

**Next:** Building API endpoints...

