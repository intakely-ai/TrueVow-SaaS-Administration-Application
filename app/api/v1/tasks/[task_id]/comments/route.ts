import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { adminSupabase } from '@/lib/supabaseClient'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * GET /api/v1/tasks/[task_id]/comments
 * Get all comments for a task
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { task_id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const taskId = params.task_id

    const { data: comments, error } = await adminSupabase
      .from('system_task_comments')
      .select(`
        *,
        core_users (
          user_id,
          full_name,
          email
        )
      `)
      .eq('task_id', taskId)
      .order('created_at', { ascending: false })

    if (error) {
      logger.error('Error fetching comments:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Format comments
    const formattedComments = (comments || []).map((comment: any) => ({
      commentId: comment.comment_id,
      taskId: comment.task_id,
      userId: comment.user_id,
      userName: comment.core_users?.full_name,
      userEmail: comment.core_users?.email,
      commentText: comment.comment_text,
      isInternal: comment.is_internal || false,
      createdAt: comment.created_at,
      updatedAt: comment.updated_at,
    }))

    return NextResponse.json({ comments: formattedComments })
  } catch (error: any) {
    logger.error('Error in GET comments:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * POST /api/v1/tasks/[task_id]/comments
 * Add a comment to a task
 */
export async function POST(
  request: NextRequest,
  { params }: { params: { task_id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const taskId = params.task_id
    const body = await request.json()
    const { commentText, isInternal } = body

    if (!commentText || !commentText.trim()) {
      return NextResponse.json({ error: 'Comment text is required' }, { status: 400 })
    }

    const { data: comment, error } = await adminSupabase
      .from('system_task_comments')
      .insert({
        task_id: taskId,
        user_id: user.id,
        comment_text: commentText.trim(),
        is_internal: isInternal || false,
      })
      .select()
      .single()

    if (error) {
      logger.error('Error creating comment:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ comment }, { status: 201 })
  } catch (error: any) {
    logger.error('Error in POST comment:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

