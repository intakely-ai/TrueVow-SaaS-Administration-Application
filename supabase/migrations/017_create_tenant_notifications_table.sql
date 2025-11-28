-- =====================================================
-- Create Tenant Notifications Table
-- Migration: 017_create_tenant_notifications_table
-- Created: 2025-01-19
-- =====================================================
-- 
-- Purpose: Store notification routing preferences per tenant
-- Maps to: Settings → Notifications page

-- Create tenant_notifications table if it doesn't exist
CREATE TABLE IF NOT EXISTS tenant_notifications (
    notification_settings_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id VARCHAR(100) NOT NULL REFERENCES core_tenants(tenant_id) ON DELETE CASCADE,
    
    -- Email Recipients (arrays of email addresses)
    new_lead_emails TEXT[],  -- Emails to notify when new lead is qualified
    booking_emails TEXT[],  -- Emails to notify when appointment is booked
    system_alert_emails TEXT[],  -- Emails for system health alerts
    payment_failed_emails TEXT[],  -- Emails for payment failures
    trial_expiring_emails TEXT[],  -- Emails for trial expiration warnings
    usage_limit_emails TEXT[],  -- Emails when usage limits are reached
    
    -- SMS Recipients (arrays of phone numbers)
    new_lead_sms_numbers TEXT[],  -- SMS numbers for new lead notifications
    booking_sms_numbers TEXT[],  -- SMS numbers for booking confirmations
    system_alert_sms_numbers TEXT[],  -- SMS for critical system alerts
    payment_failed_sms_numbers TEXT[],  -- SMS for payment failures
    
    -- Notification Preferences (JSONB for flexibility)
    notification_preferences JSONB DEFAULT '{
        "email_enabled": true,
        "sms_enabled": false,
        "in_app_enabled": true,
        "quiet_hours_start": "22:00",
        "quiet_hours_end": "08:00",
        "quiet_hours_timezone": "America/New_York"
    }'::JSONB,
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    created_by UUID,
    updated_by UUID
);

COMMENT ON TABLE tenant_notifications IS 'Notification routing preferences per tenant';

-- Indexes
CREATE INDEX IF NOT EXISTS idx_tenant_notifications_tenant ON tenant_notifications(tenant_id) WHERE deleted_at IS NULL;

-- Unique constraint: one notification settings record per tenant
CREATE UNIQUE INDEX IF NOT EXISTS idx_tenant_notifications_unique_tenant 
    ON tenant_notifications(tenant_id) WHERE deleted_at IS NULL;

-- Auto-update updated_at trigger
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_trigger 
        WHERE tgname = 'trg_tenant_notifications_updated'
    ) THEN
        CREATE TRIGGER trg_tenant_notifications_updated 
        BEFORE UPDATE ON tenant_notifications 
        FOR EACH ROW 
        EXECUTE FUNCTION update_timestamp();
    END IF;
END $$;

-- Enable RLS
ALTER TABLE tenant_notifications ENABLE ROW LEVEL SECURITY;

-- Policy: System admins can access everything
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'tenant_notifications' 
        AND policyname = 'admin_all_access'
    ) THEN
        CREATE POLICY admin_all_access ON tenant_notifications FOR ALL USING (TRUE);
    END IF;
END $$;

