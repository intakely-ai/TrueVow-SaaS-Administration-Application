import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { hasPermission, Permissions } from '@/lib/rbac'
import { GoogleFileSearchClient } from '@/lib/integrations/google/fileSearch'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * POST /api/v1/support/kb/file-search/generate
 * Generate AI response using file search context (RAG)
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
      return NextResponse.json({ error: 'Forbidden: No permission to use AI search' }, { status: 403 })
    }

    const apiKey = process.env.GOOGLE_GEMINI_API_KEY
    if (!apiKey) {
      return NextResponse.json({ error: 'Google Gemini API key not configured' }, { status: 500 })
    }

    const body = await request.json()
    const { query, model = 'gemini-2.5-flash' } = body

    if (!query) {
      return NextResponse.json({ error: 'Missing required field: query' }, { status: 400 })
    }

    // Initialize file search client
    const storeName = process.env.GOOGLE_FILE_SEARCH_STORE_NAME || 'truevow-knowledge-base'
    const client = new GoogleFileSearchClient({ apiKey, fileSearchStoreName: storeName })

    // Generate response with file search context
    const response = await client.generateWithFileSearch(query, storeName, model)

    return NextResponse.json({
      response,
      query,
      model,
      sources: [], // Would include file citations in production
    })
  } catch (error: any) {
    logger.error('Error generating with file search:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

