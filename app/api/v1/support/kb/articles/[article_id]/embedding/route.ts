import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware';

// POST /api/v1/support/kb/articles/[article_id]/embedding - Generate and store embedding
export const POST = withErrorHandler(
  withAuth(async (
  request: NextRequest,
  { params }: { params: { article_id: string } }
) {
  try {
    // Get article content
    const { data: article, error: fetchError } = await adminSupabase
      .from('support_kb_articles')
      .select('title, summary, content')
      .eq('article_id', params.article_id)
      .single()

    if (fetchError) throw fetchError
    if (!article) {
      return NextResponse.json({ error: 'Article not found' }, { status: 404 })
    }

    // Prepare text for embedding (title + summary + content)
    const textToEmbed = `${article.title}\n\n${article.summary || ''}\n\n${article.content}`

    // Call OpenAI API to generate embedding
    const openaiApiKey = process.env.OPENAI_API_KEY
    if (!openaiApiKey) {
      return NextResponse.json(
        { error: 'OpenAI API key not configured' },
        { status: 500 }
      )
    }

    const embeddingResponse = await fetch('https://api.openai.com/v1/embeddings', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openaiApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'text-embedding-ada-002',
        input: textToEmbed,
      }),
    })

    if (!embeddingResponse.ok) {
      const error = await embeddingResponse.json()
      throw new Error(`OpenAI API error: ${error.error?.message || 'Unknown error'}`)
    }

    const embeddingData = await embeddingResponse.json()
    const embedding = embeddingData.data[0].embedding

    // Store embedding in database
    const { error: updateError } = await adminSupabase
      .from('support_kb_articles')
      .update({ embedding })
      .eq('article_id', params.article_id)

    if (updateError) throw updateError

    return NextResponse.json({ success: true, embedding_length: embedding.length })
  } catch (error: any) {
    logger.error('Error generating embedding:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

