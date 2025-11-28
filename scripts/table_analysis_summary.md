# Table Analysis Summary

**Generated:** 2025-11-28 02:15:09
**Total Tables Found:** 240

## Tables by Migration File


### 003_saas_admin_schema.sql

- `billing_invoices`
- `billing_payments`
- `subscription_plans`
- `subscription_tenants`
- `system_admin_users`
- `system_audit_log`
- `system_feature_flags`
- `system_health_checks`
- `tenant_accounts`
- `tenant_settings`
- `tenant_users`
- `usage_metrics`

### 004_saas_admin_schema_improved.sql

- `billing_invoice_line_items`
- `subscription_history`
- `subscription_plan_features`
- `system_notifications`
- `tenant_addresses`
- `tenant_bar_associations`
- `tenant_contacts`
- `tenant_integrations`

### 006_create_missing_tables.sql

- `core_addresses`
- `core_bar_associations`
- `pricing_plan_features`
- `pricing_subscription_history`

### 010_tenant_app_schema_standardized.sql

- `addresses`
- `analytics_snapshots`
- `appointments`
- `attorney_calendar_configs`
- `audit_logs`
- `billing_plans`
- `campaign_tracking`
- `compliance_checks`
- `contacts`
- `firm_staff`
- `intake_questions`
- `intake_responses`
- `intake_sessions`
- `invoice_line_items`
- `invoices`
- `lead_scoring_rules`
- `lead_sources`
- `leads`
- `notifications`
- `practice_areas`
- `role_change_logs`
- `sms_consent`
- `tenant_assignments`
- `tenant_configuration`
- `tenant_custom_blocklist`
- `tenant_message_templates`
- `tenant_subscriptions`
- `tenants`
- `truevow_team`
- `usage_events`
- `user_roles`

### 012_central_tag_system.sql

- `integration_email_domains`
- `system_tags`

### 012_knowledge_base_schema.sql

- `support_ai_config`
- `support_ai_responses`
- `support_kb_article_feedback`
- `support_kb_articles`
- `support_kb_categories`

### 013_crm_timesheet_tables.sql

- `timesheet_entries`

### 014_crm_sync_logs.sql

- `integration_crm_sync_logs`

### 014_multi_llm_module_config.sql

- `module_llm_config`
- `module_llm_responses`
- `support_conversation_participants`
- `support_escalation_history`
- `support_escalation_rules`

### 015_calendar_tables.sql

- `tenant_calendar_assignments`
- `tenant_calendar_connections`

### 015_realtime_websocket_schema.sql

- `support_channel_files`
- `support_channel_members`
- `support_channel_messages`
- `support_read_receipts`
- `support_team_channels`
- `support_typing_indicators`
- `support_websocket_connections`
- `system_user_presence`

### 017_create_tenant_notifications_table.sql

- `tenant_notifications`

### 018_missing_tables_from_docs.sql

- `billing_discounts`
- `billing_disputes`
- `communications_log`
- `custom_fields`
- `customer_success_metrics`
- `marketing_blog_posts`
- `marketing_campaigns`
- `marketing_email_campaigns`
- `marketing_sms_campaigns`
- `marketing_videos`
- `marketing_whatsapp_campaigns`
- `organization_teams`
- `partners`
- `support_auto_assignment_rules`
- `support_sla_tracking`
- `support_teams`
- `support_workflow_rules`
- `system_admin_permissions`
- `system_admin_roles`
- `system_marketing_integrations`
- `tasks`
- `tenant_calendar_sync_settings`
- `territories`

### 019_additional_missing_tables_round2.sql

- `analytics_report_schedules`
- `analytics_reports`
- `contact_tags`
- `custom_field_values`
- `integration_sync_logs`
- `integration_webhook_events`
- `report_runs`
- `report_templates`
- `role_permissions`
- `support_team_members`
- `tenant_api_keys`
- `tenant_fsm_config`
- `tenant_user_permissions`
- `tenant_user_roles`

### 020_email_templates_collision_detection.sql

- `support_analytics_metrics`
- `support_csat_surveys`
- `support_email_templates`
- `support_ticket_collisions`

### 021_create_staff_availability.sql

- `staff_availability`

### 021_customer_self_service_portal.sql

- `customer_portal_access_tokens`
- `customer_portal_preferences`
- `customer_portal_sessions`

### 021_sso_2fa_schema.sql

- `auth_2fa_verification_attempts`
- `auth_sso_providers`
- `auth_sso_sessions`
- `auth_sso_user_mappings`
- `auth_two_factor`

### 022_advanced_automation_workflows.sql

- `support_automation_workflow_executions`
- `support_automation_workflow_templates`
- `support_automation_workflows`

### 022_phase1_phase2_billing_sales_automation.sql

- `billing_prepaid_balance`
- `billing_prepaid_credits`
- `billing_usage_invoice_items`
- `billing_usage_pricing_rules`
- `sales_calendar_integrations`
- `sales_closing_activities`
- `sales_container_provisioning`
- `sales_cycle_tracking`
- `sales_demos`
- `sales_followups`
- `sales_implementation_tasks`
- `sales_llm_agents`
- `sales_llm_conversations`
- `sales_llm_messages`
- `sales_llm_performance`
- `sales_meetings`
- `sales_nudges`
- `sales_onboarding_progress`
- `sales_onboarding_tasks`
- `sales_onboarding_templates`
- `sales_pipeline_stages`
- `sales_provisioning_executions`
- `sales_provisioning_workflows`
- `sales_qualification_criteria`
- `sales_qualifications`
- `sales_reminders`
- `sales_script_usage`
- `sales_scripts`
- `sales_stage_automation`

### 023_phase3_outcome_billing_marketing.sql

- `billing_free_allocations`
- `billing_outcome_invoices`
- `billing_outcome_tracking`
- `billing_settlement_contributions`
- `marketing_channel_automation`
- `marketing_gtm_strategies`
- `marketing_lead_processing`
- `sales_founding_members`
- `sales_referrals`

### 023_sso_2fa.sql

- `sso_configurations`
- `sso_sessions`
- `user_2fa_settings`
- `user_2fa_verification_attempts`

### 024_ai_customer_service_empathy.sql

- `ai_customer_service_capabilities`
- `ai_customer_service_config`
- `ai_customer_service_conversations`
- `ai_customer_service_responses`
- `ai_escalation_rules`

### 025_analytics_events.sql

- `analytics_events`

### 025_escalation_sla_system.sql

- `support_cs_territory_assignments`
- `support_on_duty_schedule`
- `support_sla_policies`
- `support_ticket_sla_tracking`

### 026_team_activity_feed.sql

- `support_team_activity_feed`

### 027_agent_performance_metrics.sql

- `support_agent_performance_metrics`

### 027_security_llm_guardrails_schema.sql

- `security_llm_audit_trail`
- `security_llm_guardrail_rules`
- `security_llm_input_logs`
- `security_llm_output_logs`
- `security_llm_rate_limit_violations`
- `security_llm_rate_limits`
- `security_llm_threat_events`
- `security_prompt_injection_patterns`

### 028_insider_threat_protection_schema.sql

- `security_anomaly_events`
- `security_approval_requests`
- `security_data_access_rules`
- `security_data_exports`
- `security_data_modifications`
- `security_user_activity_logs`
- `security_user_sessions`

### 028_truevow_customer_interaction_recording.sql

- `support_interaction_recordings`
- `support_recording_exports`
- `support_recording_reminders`
- `tenant_recording_config`

### 029_employee_time_tracking_schema.sql

- `system_activity_categories`
- `system_activity_time_periods`
- `system_daily_time_summaries`
- `system_idle_time_config`
- `system_time_tracking_sessions`

### 030_smart_session_management.sql

- `system_notification_delivery_methods`
- `system_session_extension_rules`
- `system_session_extensions`
- `system_session_warnings`

### 031_timesheet_based_on_activity.sql

- `system_timesheet_entries`
- `system_timesheet_summaries`

### 032_outcome_calendar_selfreport_tracking.sql

- `system_calendar_time_entries`
- `system_outcome_notification_rules`
- `system_outcome_notifications`
- `system_outcome_tracking`
- `system_self_reported_time`
- `system_unified_time_summary`

### 033_task_management_system.sql

- `system_task_collaborators`
- `system_task_comments`
- `system_task_escalations`
- `system_task_monitoring_rules`
- `system_task_reminders`
- `system_task_time_logs`
- `system_tasks`

### 035_marketing_automation_phase3a.sql

- `marketing_welcome_sequence_executions`
- `marketing_welcome_sequences`
- `sales_assignment_rules`
- `sales_lead_assignments`
- `sales_lead_duplicate_merges`
- `sales_lead_duplicates`
- `sales_lead_score_history`
- `sales_lead_scores`

### 036_outreach_sequences.sql

- `sales_outreach_executions`
- `sales_outreach_sequences`

## All Tables (Alphabetical)

- `addresses` (from 010_tenant_app_schema_standardized.sql)
- `ai_customer_service_capabilities` (from 024_ai_customer_service_empathy.sql)
- `ai_customer_service_config` (from 024_ai_customer_service_empathy.sql)
- `ai_customer_service_conversations` (from 024_ai_customer_service_empathy.sql)
- `ai_customer_service_responses` (from 024_ai_customer_service_empathy.sql)
- `ai_escalation_rules` (from 024_ai_customer_service_empathy.sql)
- `analytics_events` (from 025_analytics_events.sql)
- `analytics_report_schedules` (from 019_additional_missing_tables_round2.sql)
- `analytics_reports` (from 019_additional_missing_tables_round2.sql)
- `analytics_snapshots` (from 010_tenant_app_schema_standardized.sql)
- `appointments` (from 010_tenant_app_schema_standardized.sql)
- `attorney_calendar_configs` (from 010_tenant_app_schema_standardized.sql)
- `audit_logs` (from 010_tenant_app_schema_standardized.sql)
- `auth_2fa_verification_attempts` (from 021_sso_2fa_schema.sql)
- `auth_sso_providers` (from 021_sso_2fa_schema.sql)
- `auth_sso_sessions` (from 021_sso_2fa_schema.sql)
- `auth_sso_user_mappings` (from 021_sso_2fa_schema.sql)
- `auth_two_factor` (from 021_sso_2fa_schema.sql)
- `billing_discounts` (from 018_missing_tables_from_docs.sql)
- `billing_disputes` (from 018_missing_tables_from_docs.sql)
- `billing_free_allocations` (from 023_phase3_outcome_billing_marketing.sql)
- `billing_invoice_line_items` (from 004_saas_admin_schema_improved.sql)
- `billing_invoices` (from 003_saas_admin_schema.sql)
- `billing_outcome_invoices` (from 023_phase3_outcome_billing_marketing.sql)
- `billing_outcome_tracking` (from 023_phase3_outcome_billing_marketing.sql)
- `billing_payments` (from 003_saas_admin_schema.sql)
- `billing_plans` (from 010_tenant_app_schema_standardized.sql)
- `billing_prepaid_balance` (from 022_phase1_phase2_billing_sales_automation.sql)
- `billing_prepaid_credits` (from 022_phase1_phase2_billing_sales_automation.sql)
- `billing_settlement_contributions` (from 023_phase3_outcome_billing_marketing.sql)
- `billing_usage_invoice_items` (from 022_phase1_phase2_billing_sales_automation.sql)
- `billing_usage_pricing_rules` (from 022_phase1_phase2_billing_sales_automation.sql)
- `campaign_tracking` (from 010_tenant_app_schema_standardized.sql)
- `communications_log` (from 018_missing_tables_from_docs.sql)
- `compliance_checks` (from 010_tenant_app_schema_standardized.sql)
- `contact_tags` (from 019_additional_missing_tables_round2.sql)
- `contacts` (from 010_tenant_app_schema_standardized.sql)
- `core_addresses` (from 006_create_missing_tables.sql)
- `core_bar_associations` (from 006_create_missing_tables.sql)
- `custom_field_values` (from 019_additional_missing_tables_round2.sql)
- `custom_fields` (from 018_missing_tables_from_docs.sql)
- `customer_portal_access_tokens` (from 021_customer_self_service_portal.sql)
- `customer_portal_preferences` (from 021_customer_self_service_portal.sql)
- `customer_portal_sessions` (from 021_customer_self_service_portal.sql)
- `customer_success_metrics` (from 018_missing_tables_from_docs.sql)
- `firm_staff` (from 010_tenant_app_schema_standardized.sql)
- `intake_questions` (from 010_tenant_app_schema_standardized.sql)
- `intake_responses` (from 010_tenant_app_schema_standardized.sql)
- `intake_sessions` (from 010_tenant_app_schema_standardized.sql)
- `integration_crm_sync_logs` (from 014_crm_sync_logs.sql)
- `integration_email_domains` (from 012_central_tag_system.sql)
- `integration_sync_logs` (from 019_additional_missing_tables_round2.sql)
- `integration_webhook_events` (from 019_additional_missing_tables_round2.sql)
- `invoice_line_items` (from 010_tenant_app_schema_standardized.sql)
- `invoices` (from 010_tenant_app_schema_standardized.sql)
- `lead_scoring_rules` (from 010_tenant_app_schema_standardized.sql)
- `lead_sources` (from 010_tenant_app_schema_standardized.sql)
- `leads` (from 010_tenant_app_schema_standardized.sql)
- `marketing_blog_posts` (from 018_missing_tables_from_docs.sql)
- `marketing_campaigns` (from 018_missing_tables_from_docs.sql)
- `marketing_channel_automation` (from 023_phase3_outcome_billing_marketing.sql)
- `marketing_email_campaigns` (from 018_missing_tables_from_docs.sql)
- `marketing_gtm_strategies` (from 023_phase3_outcome_billing_marketing.sql)
- `marketing_lead_processing` (from 023_phase3_outcome_billing_marketing.sql)
- `marketing_sms_campaigns` (from 018_missing_tables_from_docs.sql)
- `marketing_videos` (from 018_missing_tables_from_docs.sql)
- `marketing_welcome_sequence_executions` (from 035_marketing_automation_phase3a.sql)
- `marketing_welcome_sequences` (from 035_marketing_automation_phase3a.sql)
- `marketing_whatsapp_campaigns` (from 018_missing_tables_from_docs.sql)
- `module_llm_config` (from 014_multi_llm_module_config.sql)
- `module_llm_responses` (from 014_multi_llm_module_config.sql)
- `notifications` (from 010_tenant_app_schema_standardized.sql)
- `organization_teams` (from 018_missing_tables_from_docs.sql)
- `partners` (from 018_missing_tables_from_docs.sql)
- `practice_areas` (from 010_tenant_app_schema_standardized.sql)
- `pricing_plan_features` (from 006_create_missing_tables.sql)
- `pricing_subscription_history` (from 006_create_missing_tables.sql)
- `report_runs` (from 019_additional_missing_tables_round2.sql)
- `report_templates` (from 019_additional_missing_tables_round2.sql)
- `role_change_logs` (from 010_tenant_app_schema_standardized.sql)
- `role_permissions` (from 019_additional_missing_tables_round2.sql)
- `sales_assignment_rules` (from 035_marketing_automation_phase3a.sql)
- `sales_calendar_integrations` (from 022_phase1_phase2_billing_sales_automation.sql)
- `sales_closing_activities` (from 022_phase1_phase2_billing_sales_automation.sql)
- `sales_container_provisioning` (from 022_phase1_phase2_billing_sales_automation.sql)
- `sales_cycle_tracking` (from 022_phase1_phase2_billing_sales_automation.sql)
- `sales_demos` (from 022_phase1_phase2_billing_sales_automation.sql)
- `sales_followups` (from 022_phase1_phase2_billing_sales_automation.sql)
- `sales_founding_members` (from 023_phase3_outcome_billing_marketing.sql)
- `sales_implementation_tasks` (from 022_phase1_phase2_billing_sales_automation.sql)
- `sales_lead_assignments` (from 035_marketing_automation_phase3a.sql)
- `sales_lead_duplicate_merges` (from 035_marketing_automation_phase3a.sql)
- `sales_lead_duplicates` (from 035_marketing_automation_phase3a.sql)
- `sales_lead_score_history` (from 035_marketing_automation_phase3a.sql)
- `sales_lead_scores` (from 035_marketing_automation_phase3a.sql)
- `sales_llm_agents` (from 022_phase1_phase2_billing_sales_automation.sql)
- `sales_llm_conversations` (from 022_phase1_phase2_billing_sales_automation.sql)
- `sales_llm_messages` (from 022_phase1_phase2_billing_sales_automation.sql)
- `sales_llm_performance` (from 022_phase1_phase2_billing_sales_automation.sql)
- `sales_meetings` (from 022_phase1_phase2_billing_sales_automation.sql)
- `sales_nudges` (from 022_phase1_phase2_billing_sales_automation.sql)
- `sales_onboarding_progress` (from 022_phase1_phase2_billing_sales_automation.sql)
- `sales_onboarding_tasks` (from 022_phase1_phase2_billing_sales_automation.sql)
- `sales_onboarding_templates` (from 022_phase1_phase2_billing_sales_automation.sql)
- `sales_outreach_executions` (from 036_outreach_sequences.sql)
- `sales_outreach_sequences` (from 036_outreach_sequences.sql)
- `sales_pipeline_stages` (from 022_phase1_phase2_billing_sales_automation.sql)
- `sales_provisioning_executions` (from 022_phase1_phase2_billing_sales_automation.sql)
- `sales_provisioning_workflows` (from 022_phase1_phase2_billing_sales_automation.sql)
- `sales_qualification_criteria` (from 022_phase1_phase2_billing_sales_automation.sql)
- `sales_qualifications` (from 022_phase1_phase2_billing_sales_automation.sql)
- `sales_referrals` (from 023_phase3_outcome_billing_marketing.sql)
- `sales_reminders` (from 022_phase1_phase2_billing_sales_automation.sql)
- `sales_script_usage` (from 022_phase1_phase2_billing_sales_automation.sql)
- `sales_scripts` (from 022_phase1_phase2_billing_sales_automation.sql)
- `sales_stage_automation` (from 022_phase1_phase2_billing_sales_automation.sql)
- `security_anomaly_events` (from 028_insider_threat_protection_schema.sql)
- `security_approval_requests` (from 028_insider_threat_protection_schema.sql)
- `security_data_access_rules` (from 028_insider_threat_protection_schema.sql)
- `security_data_exports` (from 028_insider_threat_protection_schema.sql)
- `security_data_modifications` (from 028_insider_threat_protection_schema.sql)
- `security_llm_audit_trail` (from 027_security_llm_guardrails_schema.sql)
- `security_llm_guardrail_rules` (from 027_security_llm_guardrails_schema.sql)
- `security_llm_input_logs` (from 027_security_llm_guardrails_schema.sql)
- `security_llm_output_logs` (from 027_security_llm_guardrails_schema.sql)
- `security_llm_rate_limit_violations` (from 027_security_llm_guardrails_schema.sql)
- `security_llm_rate_limits` (from 027_security_llm_guardrails_schema.sql)
- `security_llm_threat_events` (from 027_security_llm_guardrails_schema.sql)
- `security_prompt_injection_patterns` (from 027_security_llm_guardrails_schema.sql)
- `security_user_activity_logs` (from 028_insider_threat_protection_schema.sql)
- `security_user_sessions` (from 028_insider_threat_protection_schema.sql)
- `sms_consent` (from 010_tenant_app_schema_standardized.sql)
- `sso_configurations` (from 023_sso_2fa.sql)
- `sso_sessions` (from 023_sso_2fa.sql)
- `staff_availability` (from 021_create_staff_availability.sql)
- `subscription_history` (from 004_saas_admin_schema_improved.sql)
- `subscription_plan_features` (from 004_saas_admin_schema_improved.sql)
- `subscription_plans` (from 003_saas_admin_schema.sql)
- `subscription_tenants` (from 003_saas_admin_schema.sql)
- `support_agent_performance_metrics` (from 027_agent_performance_metrics.sql)
- `support_ai_config` (from 012_knowledge_base_schema.sql)
- `support_ai_responses` (from 012_knowledge_base_schema.sql)
- `support_analytics_metrics` (from 020_email_templates_collision_detection.sql)
- `support_auto_assignment_rules` (from 018_missing_tables_from_docs.sql)
- `support_automation_workflow_executions` (from 022_advanced_automation_workflows.sql)
- `support_automation_workflow_templates` (from 022_advanced_automation_workflows.sql)
- `support_automation_workflows` (from 022_advanced_automation_workflows.sql)
- `support_channel_files` (from 015_realtime_websocket_schema.sql)
- `support_channel_members` (from 015_realtime_websocket_schema.sql)
- `support_channel_messages` (from 015_realtime_websocket_schema.sql)
- `support_conversation_participants` (from 014_multi_llm_module_config.sql)
- `support_cs_territory_assignments` (from 025_escalation_sla_system.sql)
- `support_csat_surveys` (from 020_email_templates_collision_detection.sql)
- `support_email_templates` (from 020_email_templates_collision_detection.sql)
- `support_escalation_history` (from 014_multi_llm_module_config.sql)
- `support_escalation_rules` (from 014_multi_llm_module_config.sql)
- `support_interaction_recordings` (from 028_truevow_customer_interaction_recording.sql)
- `support_kb_article_feedback` (from 012_knowledge_base_schema.sql)
- `support_kb_articles` (from 012_knowledge_base_schema.sql)
- `support_kb_categories` (from 012_knowledge_base_schema.sql)
- `support_on_duty_schedule` (from 025_escalation_sla_system.sql)
- `support_read_receipts` (from 015_realtime_websocket_schema.sql)
- `support_recording_exports` (from 028_truevow_customer_interaction_recording.sql)
- `support_recording_reminders` (from 028_truevow_customer_interaction_recording.sql)
- `support_sla_policies` (from 025_escalation_sla_system.sql)
- `support_sla_tracking` (from 018_missing_tables_from_docs.sql)
- `support_team_activity_feed` (from 026_team_activity_feed.sql)
- `support_team_channels` (from 015_realtime_websocket_schema.sql)
- `support_team_members` (from 019_additional_missing_tables_round2.sql)
- `support_teams` (from 018_missing_tables_from_docs.sql)
- `support_ticket_collisions` (from 020_email_templates_collision_detection.sql)
- `support_ticket_sla_tracking` (from 025_escalation_sla_system.sql)
- `support_typing_indicators` (from 015_realtime_websocket_schema.sql)
- `support_websocket_connections` (from 015_realtime_websocket_schema.sql)
- `support_workflow_rules` (from 018_missing_tables_from_docs.sql)
- `system_activity_categories` (from 029_employee_time_tracking_schema.sql)
- `system_activity_time_periods` (from 029_employee_time_tracking_schema.sql)
- `system_admin_permissions` (from 018_missing_tables_from_docs.sql)
- `system_admin_roles` (from 018_missing_tables_from_docs.sql)
- `system_admin_users` (from 003_saas_admin_schema.sql)
- `system_audit_log` (from 003_saas_admin_schema.sql)
- `system_calendar_time_entries` (from 032_outcome_calendar_selfreport_tracking.sql)
- `system_daily_time_summaries` (from 029_employee_time_tracking_schema.sql)
- `system_feature_flags` (from 003_saas_admin_schema.sql)
- `system_health_checks` (from 003_saas_admin_schema.sql)
- `system_idle_time_config` (from 029_employee_time_tracking_schema.sql)
- `system_marketing_integrations` (from 018_missing_tables_from_docs.sql)
- `system_notification_delivery_methods` (from 030_smart_session_management.sql)
- `system_notifications` (from 004_saas_admin_schema_improved.sql)
- `system_outcome_notification_rules` (from 032_outcome_calendar_selfreport_tracking.sql)
- `system_outcome_notifications` (from 032_outcome_calendar_selfreport_tracking.sql)
- `system_outcome_tracking` (from 032_outcome_calendar_selfreport_tracking.sql)
- `system_self_reported_time` (from 032_outcome_calendar_selfreport_tracking.sql)
- `system_session_extension_rules` (from 030_smart_session_management.sql)
- `system_session_extensions` (from 030_smart_session_management.sql)
- `system_session_warnings` (from 030_smart_session_management.sql)
- `system_tags` (from 012_central_tag_system.sql)
- `system_task_collaborators` (from 033_task_management_system.sql)
- `system_task_comments` (from 033_task_management_system.sql)
- `system_task_escalations` (from 033_task_management_system.sql)
- `system_task_monitoring_rules` (from 033_task_management_system.sql)
- `system_task_reminders` (from 033_task_management_system.sql)
- `system_task_time_logs` (from 033_task_management_system.sql)
- `system_tasks` (from 033_task_management_system.sql)
- `system_time_tracking_sessions` (from 029_employee_time_tracking_schema.sql)
- `system_timesheet_entries` (from 031_timesheet_based_on_activity.sql)
- `system_timesheet_summaries` (from 031_timesheet_based_on_activity.sql)
- `system_unified_time_summary` (from 032_outcome_calendar_selfreport_tracking.sql)
- `system_user_presence` (from 015_realtime_websocket_schema.sql)
- `tasks` (from 018_missing_tables_from_docs.sql)
- `tenant_accounts` (from 003_saas_admin_schema.sql)
- `tenant_addresses` (from 004_saas_admin_schema_improved.sql)
- `tenant_api_keys` (from 019_additional_missing_tables_round2.sql)
- `tenant_assignments` (from 010_tenant_app_schema_standardized.sql)
- `tenant_bar_associations` (from 004_saas_admin_schema_improved.sql)
- `tenant_calendar_assignments` (from 015_calendar_tables.sql)
- `tenant_calendar_connections` (from 015_calendar_tables.sql)
- `tenant_calendar_sync_settings` (from 018_missing_tables_from_docs.sql)
- `tenant_configuration` (from 010_tenant_app_schema_standardized.sql)
- `tenant_contacts` (from 004_saas_admin_schema_improved.sql)
- `tenant_custom_blocklist` (from 010_tenant_app_schema_standardized.sql)
- `tenant_fsm_config` (from 019_additional_missing_tables_round2.sql)
- `tenant_integrations` (from 004_saas_admin_schema_improved.sql)
- `tenant_message_templates` (from 010_tenant_app_schema_standardized.sql)
- `tenant_notifications` (from 017_create_tenant_notifications_table.sql)
- `tenant_recording_config` (from 028_truevow_customer_interaction_recording.sql)
- `tenant_settings` (from 003_saas_admin_schema.sql)
- `tenant_subscriptions` (from 010_tenant_app_schema_standardized.sql)
- `tenant_user_permissions` (from 019_additional_missing_tables_round2.sql)
- `tenant_user_roles` (from 019_additional_missing_tables_round2.sql)
- `tenant_users` (from 003_saas_admin_schema.sql)
- `tenants` (from 010_tenant_app_schema_standardized.sql)
- `territories` (from 018_missing_tables_from_docs.sql)
- `timesheet_entries` (from 013_crm_timesheet_tables.sql)
- `truevow_team` (from 010_tenant_app_schema_standardized.sql)
- `usage_events` (from 010_tenant_app_schema_standardized.sql)
- `usage_metrics` (from 003_saas_admin_schema.sql)
- `user_2fa_settings` (from 023_sso_2fa.sql)
- `user_2fa_verification_attempts` (from 023_sso_2fa.sql)
- `user_roles` (from 010_tenant_app_schema_standardized.sql)
