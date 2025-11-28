-- =====================================================
-- Add Threat Detection Columns to Security Tables
-- Migration: 034_add_threat_detection_columns
-- Created: 2025-01-19
-- =====================================================
-- 
-- Purpose: Add columns for threat scoring and anomaly detection

-- Add threat detection columns to input logs
ALTER TABLE security_llm_input_logs
ADD COLUMN IF NOT EXISTS threat_score DECIMAL(5,2),
ADD COLUMN IF NOT EXISTS threat_level VARCHAR(20),
ADD COLUMN IF NOT EXISTS anomaly_detected BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS anomaly_score DECIMAL(5,2);

COMMENT ON COLUMN security_llm_input_logs.threat_score IS 'Calculated threat score (0-100)';
COMMENT ON COLUMN security_llm_input_logs.threat_level IS 'Threat level: low, medium, high, critical';
COMMENT ON COLUMN security_llm_input_logs.anomaly_detected IS 'Whether anomalies were detected in this request';
COMMENT ON COLUMN security_llm_input_logs.anomaly_score IS 'Anomaly score (0-100)';

-- Add index for threat score queries
CREATE INDEX IF NOT EXISTS idx_input_logs_threat_score ON security_llm_input_logs(threat_score DESC) WHERE threat_score IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_input_logs_threat_level ON security_llm_input_logs(threat_level) WHERE threat_level IN ('high', 'critical');
CREATE INDEX IF NOT EXISTS idx_input_logs_anomaly ON security_llm_input_logs(anomaly_detected) WHERE anomaly_detected = TRUE;

