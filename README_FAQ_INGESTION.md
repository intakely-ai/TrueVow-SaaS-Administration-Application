# FAQ RAG Ingestion - Quick Start

## ⚠️ Important: You Need Your Own Google Cloud API Key

The system **does NOT use any hardcoded Google account**. You must provide your own Google Cloud API key.

## Quick Setup

1. **Get Google Cloud API Key**:
   - Go to [Google Cloud Console](https://console.cloud.google.com/)
   - Create project → Enable "Generative Language API"
   - Create API key → Copy it

2. **Set Environment Variable**:
   ```bash
   # In .env.local
   GOOGLE_GEMINI_API_KEY=your_api_key_here
   ```

3. **Run Ingestion**:
   ```bash
   npm run ingest-faq
   ```

## What Gets Created?

- **File Search Store**: `truevow-knowledge-base` (or custom name)
- **FAQ File**: All TrueVow FAQ content uploaded and indexed
- **RAG System**: Ready to answer questions using FAQ content

## Account & Billing

- ✅ **Your Google Cloud Account**: All usage billed to you
- ✅ **Your Data**: Files stored in your project
- ✅ **Your Control**: You manage access and billing

## Cost

- Storage: ~$0.10/GB/month (FAQ is ~50KB = $0.000005/month)
- Queries: ~$0.001 per search
- **Total**: < $1/month for typical usage

## Next Steps

After ingestion, the FAQ is searchable via:
- API: `/api/v1/support/kb/file-search/search`
- AI Chat: `/api/v1/support/ai/chat` (uses FAQ context)

See `docs/GOOGLE_FILE_SEARCH_SETUP.md` for detailed setup instructions.

