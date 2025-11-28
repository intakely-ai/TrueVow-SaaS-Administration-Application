import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'

/**
 * GET /api/v1/tags
 * Get all tags (central tag management system)
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const category = searchParams.get('category') // 'support', 'contact', 'lead', 'tenant', etc.
    const is_active = searchParams.get('is_active')

    let query = adminSupabase
      .from('system_tags')
      .select('*')
      .is('deleted_at', null)
      .order('tag_name', { ascending: true })

    if (category) {
      query = query.eq('category', category)
    }

    if (is_active !== null) {
      query = query.eq('is_active', is_active === 'true')
    }

    const { data: tags, error } = await query

    if (error) {
      console.error('Error fetching tags:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ tags: tags || [] })
  } catch (error: any) {
    console.error('Error fetching tags:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * POST /api/v1/tags
 * Create a new tag
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { tag_name, category, color, description, is_active, metadata } = body

    if (!tag_name || !category) {
      return NextResponse.json(
        { error: 'Missing required fields: tag_name, category' },
        { status: 400 }
      )
    }

    const { data: tag, error } = await adminSupabase
      .from('system_tags')
      .insert({
        tag_name,
        category,
        color: color || '#6B7280',
        description: description || null,
        is_active: is_active !== undefined ? is_active : true,
        metadata: metadata || {},
        created_by: user.id,
      })
      .select()
      .single()

    if (error) {
      console.error('Error creating tag:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ tag }, { status: 201 })
  } catch (error: any) {
    console.error('Error creating tag:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * PATCH /api/v1/tags/[id]
 * Update a tag
 */
export async function PATCH(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const tagId = searchParams.get('id')
    const body = await request.json()

    if (!tagId) {
      return NextResponse.json({ error: 'Missing tag ID' }, { status: 400 })
    }

    const updates: any = {
      updated_at: new Date().toISOString(),
      updated_by: user.id,
    }

    if (body.tag_name) updates.tag_name = body.tag_name
    if (body.category) updates.category = body.category
    if (body.color) updates.color = body.color
    if (body.description !== undefined) updates.description = body.description
    if (body.is_active !== undefined) updates.is_active = body.is_active
    if (body.metadata) updates.metadata = body.metadata

    const { data: tag, error } = await adminSupabase
      .from('system_tags')
      .update(updates)
      .eq('tag_id', tagId)
      .select()
      .single()

    if (error) {
      console.error('Error updating tag:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ tag })
  } catch (error: any) {
    console.error('Error updating tag:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * DELETE /api/v1/tags/[id]
 * Delete a tag (soft delete)
 */
export async function DELETE(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const tagId = searchParams.get('id')

    if (!tagId) {
      return NextResponse.json({ error: 'Missing tag ID' }, { status: 400 })
    }

    const { error } = await adminSupabase
      .from('system_tags')
      .update({
        deleted_at: new Date().toISOString(),
        updated_by: user.id,
      })
      .eq('tag_id', tagId)

    if (error) {
      console.error('Error deleting tag:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('Error deleting tag:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

