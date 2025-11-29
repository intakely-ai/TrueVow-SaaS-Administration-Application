import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { hasPermission, Permissions } from '@/lib/rbac'
import { GoogleFileSearchClient } from '@/lib/integrations/google/fileSearch'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * POST /api/v1/support/kb/file-search/ingest-faq
 * Ingest TrueVow FAQ content into Google File Search for RAG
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
      return NextResponse.json({ error: 'Forbidden: No permission to ingest content' }, { status: 403 })
    }

    const apiKey = process.env.GOOGLE_GEMINI_API_KEY
    if (!apiKey) {
      return NextResponse.json({ error: 'Google Gemini API key not configured' }, { status: 500 })
    }

    const body = await request.json()
    const { faqContent, fileName = 'truevow-faq.md' } = body

    if (!faqContent) {
      return NextResponse.json({ error: 'Missing required field: faqContent' }, { status: 400 })
    }

    // Initialize file search client
    const storeName = process.env.GOOGLE_FILE_SEARCH_STORE_NAME || 'truevow-knowledge-base'
    const client = new GoogleFileSearchClient({ apiKey, fileSearchStoreName: storeName })

    // Convert FAQ content to Buffer
    const faqBuffer = Buffer.from(faqContent, 'utf-8')

    // Upload to Google File Search
    const { fileId, operationId } = await client.uploadFile(storeName, {
      file: faqBuffer,
      fileName,
      mimeType: 'text/markdown',
      displayName: 'TrueVow FAQ - Complete Knowledge Base',
    })

    // Wait for upload to complete (async, but we'll wait a bit)
    const uploadComplete = await client.waitForUpload(operationId, 60) // 60 second timeout

    return NextResponse.json({
      success: true,
      file_id: fileId,
      operation_id: operationId,
      upload_complete: uploadComplete,
      message: uploadComplete
        ? 'FAQ content successfully ingested into RAG system'
        : 'FAQ content uploaded. Processing in background.',
    })
  } catch (error: any) {
    logger.error('Error ingesting FAQ:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

