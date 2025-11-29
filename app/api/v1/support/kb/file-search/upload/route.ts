import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { hasPermission, Permissions } from '@/lib/rbac'
import { GoogleFileSearchClient } from '@/lib/integrations/google/fileSearch'
import { logger } from '@/lib/api/logger';

/**
 * POST /api/v1/support/kb/file-search/upload
 * Upload a file to Google File Search store for knowledge base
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
      return NextResponse.json({ error: 'Forbidden: No permission to upload files' }, { status: 403 })
    }

    const apiKey = process.env.GOOGLE_GEMINI_API_KEY
    if (!apiKey) {
      return NextResponse.json({ error: 'Google Gemini API key not configured' }, { status: 500 })
    }

    const formData = await request.formData()
    const file = formData.get('file') as File
    const fileName = formData.get('fileName') as string || file.name
    const displayName = formData.get('displayName') as string || fileName

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 })
    }

    // Initialize file search client
    const storeName = process.env.GOOGLE_FILE_SEARCH_STORE_NAME || 'truevow-knowledge-base'
    const client = new GoogleFileSearchClient({ apiKey, fileSearchStoreName: storeName })

    // Upload file
    const { fileId, operationId } = await client.uploadFile(storeName, {
      file,
      fileName,
      mimeType: file.type,
      displayName,
    })

    // Wait for upload to complete (async, don't block)
    client.waitForUpload(operationId).catch(console.error)

    return NextResponse.json({
      success: true,
      file_id: fileId,
      operation_id: operationId,
      message: 'File uploaded successfully. Processing in background.',
    })
  } catch (error: any) {
    logger.error('Error uploading file:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

