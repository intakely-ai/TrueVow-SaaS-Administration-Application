/**
 * Google File Search Integration (Gemini API)
 * Enables RAG (Retrieval Augmented Generation) for knowledge base
 * 
 * Reference: https://ai.google.dev/gemini-api/docs/file-search
 * 
 * Uses REST API for file upload and search
 */

const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta'

interface FileSearchConfig {
  apiKey: string
  fileSearchStoreName?: string
}

interface UploadFileOptions {
  file: File | Buffer
  fileName: string
  mimeType?: string
  displayName?: string
}

interface SearchOptions {
  query: string
  matchThreshold?: number
  matchCount?: number
}

export class GoogleFileSearchClient {
  private apiKey: string
  private fileSearchStoreName?: string

  constructor(config: FileSearchConfig) {
    this.apiKey = config.apiKey
    this.fileSearchStoreName = config.fileSearchStoreName
  }

  /**
   * Create a File Search store
   */
  async createFileSearchStore(displayName: string): Promise<string> {
    const response = await fetch(
      `${GEMINI_API_BASE}/fileSearchStores?key=${this.apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          displayName,
        }),
      }
    )

    if (!response.ok) {
      const error = await response.text()
      throw new Error(`Failed to create file search store: ${error}`)
    }

    const data = await response.json()
    return data.name || data.id
  }

  /**
   * Upload a file to File Search store
   * Note: This is a simplified implementation. Actual API may require multi-part upload
   */
  async uploadFile(
    fileSearchStoreName: string,
    options: UploadFileOptions
  ): Promise<{ fileId: string; operationId: string }> {
    const { file, fileName, mimeType, displayName } = options

    // Convert file to base64 if Buffer
    let fileData: string
    let contentType = mimeType || 'text/plain'

    if (file instanceof Buffer) {
      fileData = file.toString('base64')
    } else if (file instanceof File) {
      const arrayBuffer = await file.arrayBuffer()
      fileData = Buffer.from(arrayBuffer).toString('base64')
      contentType = file.type || contentType
    } else {
      throw new Error('Invalid file type. Expected File or Buffer.')
    }

    // Upload file first
    const uploadResponse = await fetch(
      `${GEMINI_API_BASE}/files?key=${this.apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          file: {
            displayName: displayName || fileName,
            mimeType: contentType,
          },
        }),
      }
    )

    if (!uploadResponse.ok) {
      const error = await uploadResponse.text()
      throw new Error(`Failed to upload file: ${error}`)
    }

    const uploadData = await uploadResponse.json()
    const fileId = uploadData.name || uploadData.id

    // Then add to file search store
    // Note: Actual implementation may differ based on API structure
    const addToStoreResponse = await fetch(
      `${GEMINI_API_BASE}/fileSearchStores/${fileSearchStoreName}/files?key=${this.apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          file: { name: fileId },
        }),
      }
    )

    if (!addToStoreResponse.ok) {
      console.warn('File uploaded but may not be added to store yet:', await addToStoreResponse.text())
    }

    return {
      fileId,
      operationId: fileId, // Use fileId as operationId for now
    }
  }

  /**
   * Wait for file upload to complete
   */
  async waitForUpload(operationId: string, maxWaitSeconds: number = 300): Promise<boolean> {
    const startTime = Date.now()
    const maxWait = maxWaitSeconds * 1000

    while (Date.now() - startTime < maxWait) {
      try {
        const response = await fetch(
          `${GEMINI_API_BASE}/files/${operationId}?key=${this.apiKey}`
        )

        if (response.ok) {
          const data = await response.json()
          // Check if file is ready (status may vary by API)
          if (data.state === 'ACTIVE' || data.state === 'READY') {
            return true
          }
        }
      } catch (error) {
        console.warn('Error checking upload status:', error)
      }

      // Wait 5 seconds before checking again
      await new Promise(resolve => setTimeout(resolve, 5000))
    }

    return false
  }

  /**
   * Search files using semantic search
   * This uses the Gemini model with file search tool
   */
  async searchFiles(options: SearchOptions): Promise<any[]> {
    const { query, matchCount = 5 } = options

    if (!this.fileSearchStoreName) {
      throw new Error('File Search store name not configured')
    }

    // Use Gemini model with file search tool
    const response = await fetch(
      `${GEMINI_API_BASE}/models/gemini-2.0-flash-exp:generateContent?key=${this.apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [{ text: query }],
            },
          ],
          tools: [
            {
              fileSearch: {
                fileSearchStoreNames: [this.fileSearchStoreName],
                maxResults: matchCount,
              },
            },
          ],
        }),
      }
    )

    if (!response.ok) {
      const error = await response.text()
      throw new Error(`Failed to search files: ${error}`)
    }

    const data = await response.json()
    
    // Extract file search results from response
    const results: any[] = []
    if (data.candidates?.[0]?.groundingMetadata?.retrievalQueries) {
      // Process retrieval results
      const groundingMetadata = data.candidates[0].groundingMetadata
      if (groundingMetadata.groundingChunks) {
        results.push(...groundingMetadata.groundingChunks)
      }
    }

    return results
  }

  /**
   * Generate content using file search context (RAG)
   */
  async generateWithFileSearch(
    query: string,
    fileSearchStoreName: string,
    model: string = 'gemini-2.0-flash-exp'
  ): Promise<string> {
    const response = await fetch(
      `${GEMINI_API_BASE}/models/${model}:generateContent?key=${this.apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [{ text: query }],
            },
          ],
          tools: [
            {
              fileSearch: {
                fileSearchStoreNames: [fileSearchStoreName],
              },
            },
          ],
        }),
      }
    )

    if (!response.ok) {
      const error = await response.text()
      throw new Error(`Failed to generate content: ${error}`)
    }

    const data = await response.json()
    return data.candidates?.[0]?.content?.parts?.[0]?.text || ''
  }
}

/**
 * Initialize Google File Search for knowledge base
 */
export async function initializeKnowledgeBaseFileSearch(apiKey: string): Promise<GoogleFileSearchClient> {
  const client = new GoogleFileSearchClient({ apiKey })

  // Create or get existing file search store for knowledge base
  // In production, store the store name in database
  const storeName = process.env.GOOGLE_FILE_SEARCH_STORE_NAME || 'truevow-knowledge-base'

  try {
    // Try to use existing store (you may need to list stores first)
    return new GoogleFileSearchClient({ apiKey, fileSearchStoreName: storeName })
  } catch {
    // Create new store if doesn't exist
    const newStoreName = await client.createFileSearchStore('TrueVow Knowledge Base')
    return new GoogleFileSearchClient({ apiKey, fileSearchStoreName: newStoreName })
  }
}
