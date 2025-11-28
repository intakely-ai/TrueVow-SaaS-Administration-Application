-- =====================================================
-- Vector Search Function for Knowledge Base
-- Migration: 013_kb_vector_search_function
-- Created: 2025-01-19
-- =====================================================
-- 
-- PURPOSE: Enable semantic search using vector embeddings
-- =====================================================

-- Function to match KB articles by vector similarity
CREATE OR REPLACE FUNCTION match_kb_articles(
    query_embedding vector(1536),
    match_threshold float DEFAULT 0.7,
    match_count int DEFAULT 5
)
RETURNS TABLE (
    article_id UUID,
    title VARCHAR(500),
    summary TEXT,
    content TEXT,
    similarity float
)
LANGUAGE plpgsql
AS $$
BEGIN
    RETURN QUERY
    SELECT
        support_kb_articles.article_id,
        support_kb_articles.title,
        support_kb_articles.summary,
        support_kb_articles.content,
        1 - (support_kb_articles.embedding <=> query_embedding) as similarity
    FROM support_kb_articles
    WHERE
        support_kb_articles.embedding IS NOT NULL
        AND support_kb_articles.status = 'approved'
        AND support_kb_articles.is_internal = FALSE
        AND support_kb_articles.deleted_at IS NULL
        AND 1 - (support_kb_articles.embedding <=> query_embedding) > match_threshold
    ORDER BY support_kb_articles.embedding <=> query_embedding
    LIMIT match_count;
END;
$$;

COMMENT ON FUNCTION match_kb_articles IS 'Semantic search for knowledge base articles using vector similarity';

