-- =====================================================
-- Add Web Voice Chatbot Toggle to Founding Member Table
-- Migration: 025_add_web_voice_chatbot_toggle
-- Created: 2025-01-19
-- =====================================================
-- 
-- Purpose: Add web voice chatbot toggle (default: ON)

DO $$ 
BEGIN
    -- Web voice chatbot opt-in (default: true)
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'sales_founding_members' AND column_name = 'web_voice_chatbot_opted_in') THEN
        ALTER TABLE sales_founding_members 
        ADD COLUMN web_voice_chatbot_opted_in BOOLEAN DEFAULT TRUE;
    END IF;
END $$;

-- Add comment
COMMENT ON COLUMN sales_founding_members.web_voice_chatbot_opted_in IS 'Whether law firm opted in for web voice chatbot (default: ON)';

