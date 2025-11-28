'use client'

import { useState } from 'react'

interface AIResponseSuggestionProps {
  ticketId: string
  suggestion: {
    text: string
    confidence: number
    retrievedArticles?: string[]
  }
  onUse: (text: string) => void
  onDismiss: () => void
}

export default function AIResponseSuggestion({
  ticketId,
  suggestion,
  onUse,
  onDismiss,
}: AIResponseSuggestionProps) {
  const [using, setUsing] = useState(false)

  async function handleUse() {
    setUsing(true)
    onUse(suggestion.text)
    setUsing(false)
  }

  const confidenceColor =
    suggestion.confidence >= 0.8
      ? 'bg-emerald-500/10 text-emerald-300'
      : suggestion.confidence >= 0.5
      ? 'bg-tv-accent-warning/10 text-tv-accent-warning'
      : 'bg-red-500/10 text-red-300'

  return (
    <div className="mb-4 rounded-lg border border-tv-border bg-tv-bg-secondary p-4">
      <div className="mb-2 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex h-6 w-6 items-center justify-center rounded-full bg-tv-accent-primary/20">
            <svg className="h-4 w-4 text-tv-accent-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
            </svg>
          </div>
          <span className="text-sm font-medium text-tv-text-primary">AI Suggestion</span>
          <span className={`rounded-pill px-2 py-0.5 text-xs font-semibold ${confidenceColor}`}>
            {Math.round(suggestion.confidence * 100)}% confidence
          </span>
        </div>
        <button
          onClick={onDismiss}
          className="text-tv-text-secondary hover:text-tv-text-primary"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
      <div className="mb-3 rounded-lg bg-tv-bg-primary p-3 text-sm text-tv-text-secondary">
        {suggestion.text}
      </div>
      <div className="flex items-center justify-between">
        <div className="text-xs text-tv-text-secondary">
          {suggestion.retrievedArticles && suggestion.retrievedArticles.length > 0 && (
            <span>Based on {suggestion.retrievedArticles.length} knowledge base article(s)</span>
          )}
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleUse}
            disabled={using}
            className="rounded-lg bg-tv-accent-primary px-3 py-1.5 text-xs font-medium text-tv-text-primary hover:bg-tv-accent-primary/90 disabled:opacity-50"
          >
            {using ? 'Using...' : 'Use Suggestion'}
          </button>
          <button
            onClick={onDismiss}
            className="rounded-lg border border-tv-border bg-tv-bg-secondary px-3 py-1.5 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-primary"
          >
            Dismiss
          </button>
        </div>
      </div>
    </div>
  )
}

