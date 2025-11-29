import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { hasPermission, Permissions } from '@/lib/rbac'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * GET /api/v1/support/kb/articles/[id]
 * Get a single knowledge base article
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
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

    const articleId = params.id

    // Get article
    const { data: article, error } = await adminSupabase
      .from('knowledge_base_articles')
      .select('*')
      .eq('article_id', articleId)
      .is('deleted_at', null)
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        return NextResponse.json({ error: 'Article not found' }, { status: 404 })
      }
      logger.error('Error fetching article:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Increment view count (async, don't wait)
    adminSupabase
      .from('knowledge_base_articles')
      .update({ view_count: (article.view_count || 0) + 1 })
      .eq('article_id', articleId)
      .catch(console.error)

    return NextResponse.json({ article })
  } catch (error: any) {
    logger.error('Error fetching article:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * PATCH /api/v1/support/kb/articles/[id]
 * Update a knowledge base article
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check permission
    const hasManagePermission = await hasPermission(user.id, Permissions.MANAGE_KB_ARTICLES)
    if (!hasManagePermission) {
      return NextResponse.json({ error: 'Forbidden: No permission to update articles' }, { status: 403 })
    }

    const articleId = params.id
    const body = await request.json()

    const { data: article, error } = await adminSupabase
      .from('knowledge_base_articles')
      .update({
        ...body,
        updated_at: new Date().toISOString(),
        updated_by: user.id,
      })
      .eq('article_id', articleId)
      .select()
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        return NextResponse.json({ error: 'Article not found' }, { status: 404 })
      }
      logger.error('Error updating article:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ article })
  } catch (error: any) {
    logger.error('Error updating article:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * DELETE /api/v1/support/kb/articles/[id]
 * Delete a knowledge base article (soft delete)
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check permission
    const hasManagePermission = await hasPermission(user.id, Permissions.MANAGE_KB_ARTICLES)
    if (!hasManagePermission) {
      return NextResponse.json({ error: 'Forbidden: No permission to delete articles' }, { status: 403 })
    }

    const articleId = params.id

    const { error } = await adminSupabase
      .from('knowledge_base_articles')
      .update({ deleted_at: new Date().toISOString() })
      .eq('article_id', articleId)

    if (error) {
      logger.error('Error deleting article:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error: any) {
    logger.error('Error deleting article:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}


