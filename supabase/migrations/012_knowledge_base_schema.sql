-- =====================================================
-- Knowledge Base Schema for LLM-Powered Support
-- Migration: 012_knowledge_base_schema
-- Created: 2025-01-19
-- =====================================================
-- 
-- PURPOSE: Enable LLM-powered first-line support with knowledge base
-- - Store support articles, FAQs, documentation
-- - Vector embeddings for semantic search
-- - Categories and tagging for organization
-- - Versioning and approval workflow
-- =====================================================

-- Enable pgvector extension for embeddings (must be done first)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'vector') THEN
        CREATE EXTENSION vector;
    END IF;
END $$;

-- =====================================================
-- SECTION 1: KNOWLEDGE BASE CORE TABLES
-- =====================================================

-- 1.1 KNOWLEDGE BASE CATEGORIES
CREATE TABLE support_kb_categories (
    category_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    category_name VARCHAR(255) NOT NULL,
    category_slug VARCHAR(255) UNIQUE NOT NULL,
    description TEXT,
    parent_category_id UUID REFERENCES support_kb_categories(category_id) ON DELETE SET NULL,
    display_order INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID REFERENCES system_admin_users(admin_id),
    updated_by UUID REFERENCES system_admin_users(admin_id)
);

COMMENT ON TABLE support_kb_categories IS 'Categories for organizing knowledge base articles';

-- 1.2 KNOWLEDGE BASE ARTICLES
CREATE TABLE support_kb_articles (
    article_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Article Identification
    title VARCHAR(500) NOT NULL,
    slug VARCHAR(500) UNIQUE NOT NULL,
    summary TEXT,  -- Short summary for preview
    content TEXT NOT NULL,  -- Full article content (markdown supported)
    
    -- Organization
    category_id UUID REFERENCES support_kb_categories(category_id) ON DELETE SET NULL,
    tags TEXT[],  -- ['billing', 'technical', 'feature-request']
    
    -- Status & Workflow
    status VARCHAR(50) NOT NULL DEFAULT 'draft' CHECK (status IN (
        'draft',      -- Being written
        'review',     -- Awaiting review
        'approved',   -- Approved and published
        'archived'    -- No longer active
    )),
    is_featured BOOLEAN DEFAULT FALSE,
    is_internal BOOLEAN DEFAULT FALSE,  -- Internal-only (not visible to tenants)
    
    -- Metadata
    view_count INTEGER DEFAULT 0,
    helpful_count INTEGER DEFAULT 0,
    not_helpful_count INTEGER DEFAULT 0,
    last_viewed_at TIMESTAMPTZ,
    
    -- Vector Embedding (for semantic search)
    embedding vector(1536),  -- OpenAI ada-002 dimension
    
    -- Versioning
    version_number INTEGER DEFAULT 1,
    parent_article_id UUID REFERENCES support_kb_articles(article_id) ON DELETE SET NULL,  -- For version history
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    published_at TIMESTAMPTZ,
    deleted_at TIMESTAMPTZ,
    created_by UUID REFERENCES system_admin_users(admin_id),
    updated_by UUID REFERENCES system_admin_users(admin_id),
    approved_by UUID REFERENCES system_admin_users(admin_id)
);

COMMENT ON TABLE support_kb_articles IS 'Knowledge base articles for LLM-powered support';
COMMENT ON COLUMN support_kb_articles.embedding IS 'Vector embedding for semantic search (OpenAI ada-002)';

CREATE INDEX idx_support_kb_articles_category ON support_kb_articles(category_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_support_kb_articles_status ON support_kb_articles(status) WHERE deleted_at IS NULL;
CREATE INDEX idx_support_kb_articles_slug ON support_kb_articles(slug) WHERE deleted_at IS NULL;
CREATE INDEX idx_support_kb_articles_tags ON support_kb_articles USING GIN(tags) WHERE deleted_at IS NULL;
CREATE INDEX idx_support_kb_articles_embedding ON support_kb_articles USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100) WHERE embedding IS NOT NULL AND deleted_at IS NULL;

-- 1.3 KNOWLEDGE BASE ARTICLE FEEDBACK
CREATE TABLE support_kb_article_feedback (
    feedback_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    article_id UUID NOT NULL REFERENCES support_kb_articles(article_id) ON DELETE CASCADE,
    -- tenant_id removed - knowledge base is global, not tenant-specific
    user_id UUID,  -- Tenant user or admin user
    feedback_type VARCHAR(50) NOT NULL CHECK (feedback_type IN ('helpful', 'not_helpful', 'needs_update')),
    comment TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE support_kb_article_feedback IS 'User feedback on knowledge base articles';

-- =====================================================
-- SECTION 2: AI SUPPORT WORKFLOW
-- =====================================================

-- 2.1 AI SUPPORT RESPONSES
CREATE TABLE support_ai_responses (
    response_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    ticket_id UUID NOT NULL REFERENCES support_tickets(ticket_id) ON DELETE CASCADE,
    
    -- AI Analysis
    query_text TEXT NOT NULL,  -- Original customer query
    retrieved_articles UUID[],  -- Article IDs retrieved from knowledge base
    confidence_score DECIMAL(5,4) CHECK (confidence_score >= 0 AND confidence_score <= 1),  -- 0.0 to 1.0
    reasoning TEXT,  -- Why this response was generated
    
    -- Generated Response
    response_text TEXT NOT NULL,  -- AI-generated response
    response_type VARCHAR(50) NOT NULL CHECK (response_type IN (
        'auto_responded',  -- AI responded automatically
        'suggested',       -- Suggested to human agent
        'escalated'        -- Escalated to human (low confidence)
    )),
    
    -- LLM Metadata
    llm_provider VARCHAR(50),  -- 'openai', 'anthropic', etc.
    llm_model VARCHAR(100),   -- 'gpt-4', 'claude-3', etc.
    llm_tokens_used INTEGER,
    llm_cost DECIMAL(10,6),   -- Cost in USD
    
    -- Human Review
    human_reviewed BOOLEAN DEFAULT FALSE,
    human_approved BOOLEAN,
    human_feedback TEXT,
    reviewed_by UUID REFERENCES system_admin_users(admin_id),
    reviewed_at TIMESTAMPTZ,
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE support_ai_responses IS 'AI-generated support responses with confidence scoring';

CREATE INDEX idx_support_ai_responses_ticket ON support_ai_responses(ticket_id);
CREATE INDEX idx_support_ai_responses_confidence ON support_ai_responses(confidence_score);
CREATE INDEX idx_support_ai_responses_type ON support_ai_responses(response_type);

-- 2.2 AI SUPPORT CONFIGURATION
CREATE TABLE support_ai_config (
    config_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- LLM Provider Settings
    llm_provider VARCHAR(50) NOT NULL DEFAULT 'openai' CHECK (llm_provider IN ('openai', 'anthropic', 'custom')),
    llm_model VARCHAR(100) NOT NULL DEFAULT 'gpt-4',
    llm_api_key_encrypted TEXT,  -- Encrypted API key
    llm_temperature DECIMAL(3,2) DEFAULT 0.7 CHECK (llm_temperature >= 0 AND llm_temperature <= 2),
    llm_max_tokens INTEGER DEFAULT 1000,
    
    -- Response Thresholds
    auto_respond_confidence_threshold DECIMAL(5,4) DEFAULT 0.8 CHECK (auto_respond_confidence_threshold >= 0 AND auto_respond_confidence_threshold <= 1),
    escalate_confidence_threshold DECIMAL(5,4) DEFAULT 0.5 CHECK (escalate_confidence_threshold >= 0 AND escalate_confidence_threshold <= 1),
    
    -- Knowledge Base Settings
    max_articles_to_retrieve INTEGER DEFAULT 5,
    embedding_model VARCHAR(100) DEFAULT 'text-embedding-ada-002',
    
    -- Feature Flags
    is_enabled BOOLEAN DEFAULT TRUE,
    auto_respond_enabled BOOLEAN DEFAULT TRUE,
    suggest_responses_enabled BOOLEAN DEFAULT TRUE,
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    updated_by UUID REFERENCES system_admin_users(admin_id)
);

COMMENT ON TABLE support_ai_config IS 'Configuration for AI support system';

-- Insert default config
INSERT INTO support_ai_config (config_id, llm_provider, llm_model, auto_respond_confidence_threshold, escalate_confidence_threshold)
VALUES (uuid_generate_v4(), 'openai', 'gpt-4', 0.8, 0.5);

-- =====================================================
-- SECTION 3: HELPER FUNCTIONS
-- =====================================================

-- Function to update article embedding (to be called after article creation/update)
CREATE OR REPLACE FUNCTION update_kb_article_embedding()
RETURNS TRIGGER AS $$
BEGIN
    -- Embedding will be updated via API call to OpenAI
    -- This function is a placeholder for future automation
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to update updated_at timestamp
CREATE TRIGGER update_support_kb_articles_updated_at
    BEFORE UPDATE ON support_kb_articles
    FOR EACH ROW
    EXECUTE FUNCTION update_timestamp();

CREATE TRIGGER update_support_kb_categories_updated_at
    BEFORE UPDATE ON support_kb_categories
    FOR EACH ROW
    EXECUTE FUNCTION update_timestamp();

-- =====================================================
-- SECTION 4: ROW LEVEL SECURITY
-- =====================================================

-- Enable RLS on knowledge base tables
ALTER TABLE support_kb_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_kb_articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_kb_article_feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_ai_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_ai_config ENABLE ROW LEVEL SECURITY;

-- Policies: System admins can manage everything
CREATE POLICY "System admins can manage KB categories"
    ON support_kb_categories FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM system_admin_users
            WHERE admin_id = auth.uid()::UUID
            AND role IN ('super_admin', 'admin')
        )
    );

CREATE POLICY "System admins can manage KB articles"
    ON support_kb_articles FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM system_admin_users
            WHERE admin_id = auth.uid()::UUID
            AND role IN ('super_admin', 'admin', 'support')
        )
    );

-- Public read access for approved, non-internal articles (for future tenant-facing views)
CREATE POLICY "Public can read approved KB articles"
    ON support_kb_articles FOR SELECT
    USING (
        status = 'approved'
        AND is_internal = FALSE
        AND deleted_at IS NULL
    );

-- =====================================================
-- SECTION 5: COMMENTS
-- =====================================================

COMMENT ON TABLE support_kb_categories IS 'Categories for organizing knowledge base articles';
COMMENT ON TABLE support_kb_articles IS 'Knowledge base articles with vector embeddings for LLM-powered support';
COMMENT ON TABLE support_kb_article_feedback IS 'User feedback on knowledge base articles';
COMMENT ON TABLE support_ai_responses IS 'AI-generated support responses with confidence scoring and human review';
COMMENT ON TABLE support_ai_config IS 'Configuration for AI support system (LLM provider, thresholds, etc.)';

