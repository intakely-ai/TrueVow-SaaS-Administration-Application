import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

// GET /api/v1/support/kb/articles/[article_id] - Get single article
export const GET = withErrorHandler(
  withAuth(async (
  request: NextRequest,
  { params }: { params: { article_id: string } }
) {
  try {
    const { data: article, error } = await adminSupabase
      .from('support_kb_articles')
      .select(`
        *,
        support_kb_categories (
          category_id,
          category_name,
          category_slug
        )
      `)
      .eq('article_id', params.article_id)
      .is('deleted_at', null)
      .single()

    if (error) throw error

    return NextResponse.json({ article })
  } catch (error: any) {
    logger.error('Error fetching KB article:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// PATCH /api/v1/support/kb/articles/[article_id] - Update article
export const PATCH = withErrorHandler(
  withAuth(async (
  request: NextRequest,
  { params }: { params: { article_id: string } }
) {
  try {
    const body = await request.json()
    const updates: any = {}

    if (body.title) updates.title = body.title
    if (body.slug) updates.slug = body.slug
    if (body.summary !== undefined) updates.summary = body.summary
    if (body.content) updates.content = body.content
    if (body.category_id !== undefined) updates.category_id = body.category_id
    if (body.tags) updates.tags = body.tags
    if (body.status) updates.status = body.status
    if (body.is_featured !== undefined) updates.is_featured = body.is_featured
    if (body.is_internal !== undefined) updates.is_internal = body.is_internal

    // If content changed, reset embedding (will be regenerated)
    if (body.content) {
      updates.embedding = null
    }

    const { data: article, error } = await adminSupabase
      .from('support_kb_articles')
      .update(updates)
      .eq('article_id', params.article_id)
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ article })
  } catch (error: any) {
    logger.error('Error updating KB article:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// DELETE /api/v1/support/kb/articles/[article_id] - Soft delete article
export const DELETE = withErrorHandler(
  withAuth(async (
  request: NextRequest,
  { params }: { params: { article_id: string } }
) {
  try {
    const { error } = await adminSupabase
      .from('support_kb_articles')
      .update({ deleted_at: new Date().toISOString() })
      .eq('article_id', params.article_id)

    if (error) throw error

    return NextResponse.json({ success: true })
  } catch (error: any) {
    logger.error('Error deleting KB article:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

