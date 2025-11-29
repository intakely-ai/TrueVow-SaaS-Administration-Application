import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { hasPermission, Permissions } from '@/lib/rbac'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * GET /api/v1/support/kb/articles
 * Get knowledge base articles
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check permission
    const hasViewPermission = await hasPermission(user.id, Permissions.VIEW_KB_ARTICLES)
    if (!hasViewPermission) {
      return NextResponse.json({ error: 'Forbidden: No permission to view articles' }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const category = searchParams.get('category')
    const search = searchParams.get('search')
    const status = searchParams.get('status') || 'published' // 'draft', 'published', 'archived'
    const tenantId = searchParams.get('tenant_id')
    const limit = parseInt(searchParams.get('limit') || '50')
    const offset = parseInt(searchParams.get('offset') || '0')

    let query = adminSupabase
      .from('knowledge_base_articles')
      .select('*')
      .eq('status', status)
      .is('deleted_at', null)
      .order('updated_at', { ascending: false })
      .range(offset, offset + limit - 1)

    if (category) {
      query = query.eq('category', category)
    }

    if (tenantId) {
      query = query.eq('tenant_id', tenantId)
    }

    if (search) {
      query = query.or(`title.ilike.%${search}%,content.ilike.%${search}%,tags.cs.{${search}}`)
    }

    const { data: articles, error } = await query

    if (error) {
      logger.error('Error fetching articles:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Get total count
    let countQuery = adminSupabase
      .from('knowledge_base_articles')
      .select('article_id', { count: 'exact', head: true })
      .eq('status', status)
      .is('deleted_at', null)

    if (category) {
      countQuery = countQuery.eq('category', category)
    }

    if (tenantId) {
      countQuery = countQuery.eq('tenant_id', tenantId)
    }

    if (search) {
      countQuery = countQuery.or(`title.ilike.%${search}%,content.ilike.%${search}%,tags.cs.{${search}}`)
    }

    const { count } = await countQuery

    return NextResponse.json({
      articles: articles || [],
      total: count || 0,
      limit,
      offset,
    })
  } catch (error: any) {
    logger.error('Error fetching articles:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * POST /api/v1/support/kb/articles
 * Create a new knowledge base article
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check permission
    const hasManagePermission = await hasPermission(user.id, Permissions.MANAGE_KB_ARTICLES)
    if (!hasManagePermission) {
      return NextResponse.json({ error: 'Forbidden: No permission to create articles' }, { status: 403 })
    }

    const body = await request.json()
    const { title, content, category, tags, status, tenant_id, is_featured, meta_description, meta_keywords } = body

    if (!title || !content) {
      return NextResponse.json({ error: 'Missing required fields: title, content' }, { status: 400 })
    }

    const { data: article, error } = await adminSupabase
      .from('knowledge_base_articles')
      .insert({
        title,
        content,
        category: category || 'general',
        tags: tags || [],
        status: status || 'draft',
        tenant_id: tenant_id || null,
        is_featured: is_featured || false,
        meta_description: meta_description || null,
        meta_keywords: meta_keywords || null,
        author_id: user.id,
        view_count: 0,
        helpful_count: 0,
        not_helpful_count: 0,
      })
      .select()
      .single()

    if (error) {
      logger.error('Error creating article:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ article }, { status: 201 })
  } catch (error: any) {
    logger.error('Error creating article:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}
