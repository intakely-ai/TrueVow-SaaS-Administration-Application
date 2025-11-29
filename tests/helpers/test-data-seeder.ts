/**
 * Test Data Seeder
 * 
 * Creates demo data for testing different scenarios
 */

import { adminSupabase } from '@/lib/supabaseClient';

export interface TestTenant {
  tenant_id: string;
  name: string;
  status: 'active' | 'trial' | 'suspended';
}

export interface TestUser {
  id: string;
  email: string;
  role: string;
  tenant_id?: string;
}

export interface TestLead {
  lead_id: string;
  firm_name: string;
  contact_name: string;
  email: string;
  pipeline_stage: string;
}

export interface TestTask {
  task_id: string;
  title: string;
  status: string;
  priority: string;
  assigned_to?: string;
}

export interface TestSupportTicket {
  ticket_id: string;
  subject: string;
  status: string;
  priority: string;
  tenant_id?: string;
}

export interface TestInvoice {
  invoice_id: string;
  tenant_id: string;
  amount: number;
  status: string;
}

export interface TestOutcome {
  outcome_id: string;
  outcome_title: string;
  status: string;
  priority: string;
}

export interface TestCalendarEntry {
  entry_id: string;
  event_title: string;
  event_type: string;
  status: string;
}

export interface TestSelfReportedTime {
  entry_id: string;
  activity_type: string;
  duration_minutes: number;
  status: string;
}

// Extend interfaces for user_id
export interface TestOutcomeWithUser extends TestOutcome {
  user_id?: string;
}

export interface TestCalendarEntryWithUser extends TestCalendarEntry {
  user_id?: string;
}

export interface TestSelfReportedTimeWithUser extends TestSelfReportedTime {
  user_id?: string;
}

/**
 * Seed test tenant
 */
export async function seedTestTenant(overrides?: Partial<TestTenant>): Promise<TestTenant> {
  const tenantData = {
    tenant_id: `test-tenant-${Date.now()}`,
    name: overrides?.name || `Test Law Firm ${Date.now()}`,
    status: overrides?.status || 'active',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await adminSupabase
    .from('core_tenants')
    .insert([tenantData])
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to seed test tenant: ${error.message}`);
  }

  return {
    tenant_id: data.tenant_id,
    name: data.name,
    status: data.status as 'active' | 'trial' | 'suspended',
  };
}

/**
 * Seed test user
 */
export async function seedTestUser(overrides?: Partial<TestUser>): Promise<TestUser> {
  const userData = {
    id: overrides?.id || `test-user-${Date.now()}`,
    email: overrides?.email || `test-${Date.now()}@example.com`,
    role: overrides?.role || 'admin',
    tenant_id: overrides?.tenant_id || null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await adminSupabase
    .from('core_users')
    .insert([userData])
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to seed test user: ${error.message}`);
  }

  return {
    id: data.id,
    email: data.email,
    role: data.role,
    tenant_id: data.tenant_id || undefined,
  };
}

/**
 * Seed test lead
 */
export async function seedTestLead(overrides?: Partial<TestLead>): Promise<TestLead> {
  const leadData = {
    lead_id: overrides?.lead_id || `test-lead-${Date.now()}`,
    firm_name: overrides?.firm_name || `Test Firm ${Date.now()}`,
    contact_name: overrides?.contact_name || `John Doe ${Date.now()}`,
    email: overrides?.email || `lead-${Date.now()}@example.com`,
    phone: `+1555${Math.floor(Math.random() * 10000000)}`,
    source: 'website',
    pipeline_stage: overrides?.pipeline_stage || 'new',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await adminSupabase
    .from('sales_leads')
    .insert([leadData])
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to seed test lead: ${error.message}`);
  }

  return {
    lead_id: data.lead_id,
    firm_name: data.firm_name,
    contact_name: data.contact_name,
    email: data.email,
    pipeline_stage: data.pipeline_stage,
  };
}

/**
 * Clean up test data
 */
export async function cleanupTestData(tenantId?: string, userId?: string, leadId?: string) {
  const cleanup = [];

  if (leadId) {
    cleanup.push(
      adminSupabase
        .from('sales_leads')
        .delete()
        .eq('lead_id', leadId)
    );
  }

  if (userId) {
    cleanup.push(
      adminSupabase
        .from('core_users')
        .delete()
        .eq('id', userId)
    );
  }

  if (tenantId) {
    cleanup.push(
      adminSupabase
        .from('core_tenants')
        .delete()
        .eq('tenant_id', tenantId)
    );
  }

  await Promise.all(cleanup);
}

/**
 * Seed test task
 */
export async function seedTestTask(overrides?: Partial<TestTask>): Promise<TestTask> {
  const taskData = {
    task_id: overrides?.task_id || undefined, // Let DB generate UUID
    task_title: overrides?.title || `Test Task ${Date.now()}`,
    task_description: `Test task description ${Date.now()}`,
    task_type: 'support',
    status: overrides?.status || 'pending',
    priority: overrides?.priority || 'medium',
    assigned_to: overrides?.assigned_to || null,
    actual_hours: 0,
    time_remaining: null,
    is_shared: false,
    last_activity_at: new Date().toISOString(),
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await adminSupabase
    .from('system_tasks')
    .insert([taskData])
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to seed test task: ${error.message}`);
  }

  return {
    task_id: data.task_id,
    title: data.task_title,
    status: data.status,
    priority: data.priority,
    assigned_to: data.assigned_to || undefined,
  };
}

/**
 * Seed test support ticket
 */
export async function seedTestSupportTicket(overrides?: Partial<TestSupportTicket>): Promise<TestSupportTicket> {
  const ticketData = {
    ticket_id: overrides?.ticket_id || `test-ticket-${Date.now()}`,
    subject: overrides?.subject || `Test Ticket ${Date.now()}`,
    description: `Test ticket description ${Date.now()}`,
    status: overrides?.status || 'open',
    priority: overrides?.priority || 'medium',
    tenant_id: overrides?.tenant_id || null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await adminSupabase
    .from('support_tickets')
    .insert([ticketData])
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to seed test support ticket: ${error.message}`);
  }

  return {
    ticket_id: data.ticket_id,
    subject: data.subject,
    status: data.status,
    priority: data.priority,
    tenant_id: data.tenant_id || undefined,
  };
}

/**
 * Seed test invoice
 */
export async function seedTestInvoice(overrides?: Partial<TestInvoice>): Promise<TestInvoice> {
  // Need a tenant first
  const tenant = overrides?.tenant_id 
    ? { tenant_id: overrides.tenant_id }
    : await seedTestTenant();

  const invoiceData: any = {
    invoice_id: overrides?.invoice_id || undefined, // Let DB generate UUID
    tenant_id: tenant.tenant_id,
    invoice_number: `INV-${Date.now()}`,
    amount: overrides?.amount || 1000.00,
    status: overrides?.status || 'draft',
    invoice_date: new Date().toISOString(),
    due_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    subtotal: overrides?.amount || 1000.00,
    tax: 0,
    total: overrides?.amount || 1000.00,
    currency: 'USD',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await adminSupabase
    .from('billing_invoices')
    .insert([invoiceData])
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to seed test invoice: ${error.message}`);
  }

  return {
    invoice_id: data.invoice_id,
    tenant_id: data.tenant_id,
    amount: parseFloat(data.total || data.amount),
    status: data.status,
  };
}

/**
 * Clean up test data
 */
export async function cleanupTestData(
  tenantId?: string, 
  userId?: string, 
  leadId?: string,
  taskId?: string,
  ticketId?: string,
  invoiceId?: string
) {
  const cleanup = [];

  if (invoiceId) {
    cleanup.push(
      adminSupabase
        .from('billing_invoices')
        .delete()
        .eq('invoice_id', invoiceId)
    );
  }

  if (ticketId) {
    cleanup.push(
      adminSupabase
        .from('support_tickets')
        .delete()
        .eq('ticket_id', ticketId)
    );
  }

  if (taskId) {
    cleanup.push(
      adminSupabase
        .from('system_tasks')
        .delete()
        .eq('task_id', taskId)
    );
  }

  if (leadId) {
    cleanup.push(
      adminSupabase
        .from('sales_leads')
        .delete()
        .eq('lead_id', leadId)
    );
  }

  if (userId) {
    cleanup.push(
      adminSupabase
        .from('core_users')
        .delete()
        .eq('id', userId)
    );
  }

  if (tenantId) {
    cleanup.push(
      adminSupabase
        .from('core_tenants')
        .delete()
        .eq('tenant_id', tenantId)
    );
  }

  await Promise.all(cleanup);
}

/**
 * Seed test outcome
 */
export async function seedTestOutcome(overrides?: Partial<TestOutcome>): Promise<TestOutcome> {
  const today = new Date();
  const endDate = new Date(today);
  endDate.setDate(endDate.getDate() + 7); // 7 days from now

  const outcomeData: any = {
    outcome_id: overrides?.outcome_id || undefined,
    user_id: overrides?.user_id || null, // Will need to be provided
    outcome_type: 'ticket_resolved',
    outcome_title: overrides?.outcome_title || `Test Outcome ${Date.now()}`,
    outcome_description: `Test outcome description ${Date.now()}`,
    target_value: 10,
    current_value: 0,
    window_start_date: today.toISOString().split('T')[0],
    window_end_date: endDate.toISOString().split('T')[0],
    status: overrides?.status || 'in_progress',
    priority: overrides?.priority || 'medium',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await adminSupabase
    .from('system_outcome_tracking')
    .insert([outcomeData])
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to seed test outcome: ${error.message}`);
  }

  return {
    outcome_id: data.outcome_id,
    outcome_title: data.outcome_title,
    status: data.status,
    priority: data.priority,
  };
}

/**
 * Seed test calendar entry
 */
export async function seedTestCalendarEntry(overrides?: Partial<TestCalendarEntry>): Promise<TestCalendarEntry> {
  const startTime = new Date();
  const endTime = new Date(startTime);
  endTime.setHours(endTime.getHours() + 1); // 1 hour duration

  const entryData: any = {
    entry_id: overrides?.entry_id || undefined,
    user_id: overrides?.user_id || null, // Will need to be provided
    event_title: overrides?.event_title || `Test Calendar Event ${Date.now()}`,
    event_description: `Test calendar event description ${Date.now()}`,
    event_type: overrides?.event_type || 'sales_call',
    start_time: startTime.toISOString(),
    end_time: endTime.toISOString(),
    duration_minutes: 60,
    status: overrides?.status || 'scheduled',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await adminSupabase
    .from('system_calendar_time_entries')
    .insert([entryData])
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to seed test calendar entry: ${error.message}`);
  }

  return {
    entry_id: data.entry_id,
    event_title: data.event_title,
    event_type: data.event_type,
    status: data.status,
  };
}

/**
 * Seed test self-reported time
 */
export async function seedTestSelfReportedTime(overrides?: Partial<TestSelfReportedTime>): Promise<TestSelfReportedTime> {
  const today = new Date();
  const startTime = new Date(today);
  startTime.setHours(9, 0, 0, 0);
  const endTime = new Date(startTime);
  endTime.setHours(10, 0, 0, 0);

  const entryData: any = {
    entry_id: overrides?.entry_id || undefined,
    user_id: overrides?.user_id || null, // Will need to be provided
    entry_date: today.toISOString().split('T')[0],
    start_time: startTime.toISOString(),
    end_time: endTime.toISOString(),
    duration_minutes: overrides?.duration_minutes || 60,
    activity_type: overrides?.activity_type || 'research',
    activity_description: `Test self-reported time entry ${Date.now()}`,
    status: overrides?.status || 'pending',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await adminSupabase
    .from('system_self_reported_time')
    .insert([entryData])
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to seed test self-reported time: ${error.message}`);
  }

  return {
    entry_id: data.entry_id,
    activity_type: data.activity_type,
    duration_minutes: data.duration_minutes,
    status: data.status,
  };
}

/**
 * Seed complete test scenario
 */
export async function seedTestScenario() {
  const tenant = await seedTestTenant();
  const user = await seedTestUser({ tenant_id: tenant.tenant_id });
  const lead = await seedTestLead();

  return {
    tenant,
    user,
    lead,
    cleanup: async () => {
      await cleanupTestData(tenant.tenant_id, user.id, lead.lead_id);
    },
  };
}

