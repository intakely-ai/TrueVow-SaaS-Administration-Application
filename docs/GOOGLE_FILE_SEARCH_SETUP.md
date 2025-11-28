# Google File Search Setup Guide

## Overview

The TrueVow FAQ RAG system uses **Google Gemini File Search** to store and retrieve FAQ content. You need to set up your own Google Cloud project and API key.

## ⚠️ Important: Account Ownership

**The system does NOT use any hardcoded Google account.** All API calls use **YOUR Google Cloud API key** from environment variables.

## Setup Steps

### 1. Create Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project (or use existing)
3. Enable the **Generative Language API**:
   - Navigate to "APIs & Services" > "Library"
   - Search for "Generative Language API"
   - Click "Enable"

### 2. Create API Key

1. Go to "APIs & Services" > "Credentials"
2. Click "Create Credentials" > "API Key"
3. Copy the API key
4. (Optional) Restrict the API key to "Generative Language API" for security

### 3. Set Environment Variable

Add to your `.env.local` file:

```bash
GOOGLE_GEMINI_API_KEY=your_api_key_here
GOOGLE_FILE_SEARCH_STORE_NAME=truevow-knowledge-base
```

### 4. Run Ingestion Script

```bash
npm run ingest-faq
# or
npx tsx scripts/ingest-faq-to-rag.ts
```

## Account & Billing

- **Billing**: All API usage is billed to **YOUR Google Cloud account**
- **Data Storage**: Files are stored in **YOUR Google Cloud project**
- **Access Control**: You control who has access via your Google Cloud IAM settings

## Cost Estimate

Google Gemini File Search pricing (as of 2024):
- **File Storage**: ~$0.10 per GB/month
- **Search Queries**: ~$0.001 per query
- **FAQ Size**: ~50KB text = ~$0.000005/month storage

**Estimated Monthly Cost**: < $1 for typical FAQ usage

## Security Best Practices

1. **Restrict API Key**: Limit to specific APIs (Generative Language API only)
2. **IP Restrictions**: (Optional) Restrict to your server IPs
3. **Environment Variables**: Never commit API keys to git
4. **Rotate Keys**: Regularly rotate API keys for security

## Troubleshooting

### Error: "API key not valid"
- Check that `GOOGLE_GEMINI_API_KEY` is set correctly
- Verify the API key is enabled in Google Cloud Console
- Ensure Generative Language API is enabled

### Error: "Permission denied"
- Check Google Cloud IAM permissions
- Ensure your account has "Editor" or "Owner" role on the project

### Error: "File search store not found"
- The store will be created automatically on first upload
- Check that the store name matches in environment variables

## Verification

After ingestion, verify the FAQ is searchable:

```bash
curl -X POST http://localhost:3000/api/v1/support/kb/file-search/search \
  -H "Content-Type: application/json" \
  -d '{"query": "What is the pricing?"}'
```

You should receive relevant FAQ content in the response.

