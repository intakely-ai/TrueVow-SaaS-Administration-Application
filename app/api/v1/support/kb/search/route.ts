import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { hasPermission, Permissions } from '@/lib/rbac'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * POST /api/v1/support/kb/search
 * Semantic search for knowledge base articles using vector embeddings
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check permission
    const hasViewPermission = await hasPermission(user.id, Permissions.VIEW_KB_ARTICLES)
    if (!hasViewPermission) {
      return NextResponse.json({ error: 'Forbidden: No permission to search articles' }, { status: 403 })
    }

    const body = await request.json()
    const { query, query_embedding, match_threshold = 0.7, match_count = 5, category_id } = body

    if (!query && !query_embedding) {
      return NextResponse.json({ error: 'Missing required field: query or query_embedding' }, { status: 400 })
    }

    // If query_embedding is provided, use vector search
    if (query_embedding) {
      const { data: results, error } = await adminSupabase.rpc('match_kb_articles', {
        query_embedding: query_embedding,
        match_threshold: match_threshold,
        match_count: match_count,
      })

      if (error) {
        logger.error('Error in vector search:', error)
        return NextResponse.json({ error: error.message }, { status: 500 })
      }

      // Filter by category if provided
      let filteredResults = results || []
      if (category_id) {
        const { data: articles } = await adminSupabase
          .from('knowledge_base_articles')
          .select('article_id, category_id')
          .in('article_id', filteredResults.map((r: any) => r.article_id))
          .eq('category_id', category_id)

        const articleIds = new Set(articles?.map((a: any) => a.article_id) || [])
        filteredResults = filteredResults.filter((r: any) => articleIds.has(r.article_id))
      }

      return NextResponse.json({ articles: filteredResults })
    }

    // Otherwise, use text-based search
    let searchQuery = adminSupabase
      .from('knowledge_base_articles')
      .select('*')
      .eq('status', 'approved')
      .is('deleted_at', null)
      .or(`title.ilike.%${query}%,content.ilike.%${query}%,summary.ilike.%${query}%`)
      .limit(match_count)

    if (category_id) {
      searchQuery = searchQuery.eq('category_id', category_id)
    }

    const { data: articles, error } = await searchQuery

    if (error) {
      logger.error('Error in text search:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ articles: articles || [] })
  } catch (error: any) {
    logger.error('Error searching articles:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

