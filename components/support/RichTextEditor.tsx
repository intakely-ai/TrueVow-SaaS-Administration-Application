'use client'

import { useState, useRef, useEffect } from 'react'
import MentionAutocomplete from './MentionAutocomplete'

interface RichTextEditorProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  disabled?: boolean
  onSend?: () => void
  showMentions?: boolean
  ticketId?: string
}

export default function RichTextEditor({
  value,
  onChange,
  placeholder = 'Type your message...',
  disabled = false,
  onSend,
  showMentions = true,
  ticketId,
}: RichTextEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const [showMentionAutocomplete, setShowMentionAutocomplete] = useState(false)
  const [mentionQuery, setMentionQuery] = useState('')
  const [mentionPosition, setMentionPosition] = useState({ top: 0, left: 0 })

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`
    }
  }, [value])

  // Handle @mentions
  useEffect(() => {
    if (!showMentions || !textareaRef.current) return

    const textarea = textareaRef.current
    const handleInput = (e: Event) => {
      const target = e.target as HTMLTextAreaElement
      const cursorPos = target.selectionStart
      const textBeforeCursor = value.substring(0, cursorPos)
      const lastAtIndex = textBeforeCursor.lastIndexOf('@')

      if (lastAtIndex !== -1) {
        const textAfterAt = textBeforeCursor.substring(lastAtIndex + 1)
        // Check if there's a space or newline after @ (meaning mention is complete)
        if (textAfterAt.includes(' ') || textAfterAt.includes('\n')) {
          setShowMentionAutocomplete(false)
          return
        }

        // Show autocomplete
        const rect = textarea.getBoundingClientRect()
        const lineHeight = 20 // Approximate line height
        const lines = textBeforeCursor.split('\n').length
        setMentionPosition({
          top: rect.top + (lines * lineHeight) + 5,
          left: rect.left + 10,
        })
        setMentionQuery(textAfterAt)
        setShowMentionAutocomplete(true)
      } else {
        setShowMentionAutocomplete(false)
      }
    }

    textarea.addEventListener('input', handleInput)
    return () => textarea.removeEventListener('input', handleInput)
  }, [value, showMentions])

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Cmd/Ctrl + Enter to send
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault()
      if (onSend && value.trim()) {
        onSend()
      }
      return
    }

    // Escape to close mention autocomplete
    if (e.key === 'Escape' && showMentionAutocomplete) {
      setShowMentionAutocomplete(false)
      return
    }

    // Tab or Enter to select mention (handled by MentionAutocomplete)
  }

  const handleFormat = (format: 'bold' | 'italic' | 'link' | 'list') => {
    if (!textareaRef.current) return

    const start = textareaRef.current.selectionStart
    const end = textareaRef.current.selectionEnd
    const selectedText = value.substring(start, end)

    let formattedText = ''
    switch (format) {
      case 'bold':
        formattedText = selectedText ? `**${selectedText}**` : '****'
        break
      case 'italic':
        formattedText = selectedText ? `*${selectedText}*` : '**'
        break
      case 'link':
        formattedText = selectedText ? `[${selectedText}](url)` : '[text](url)'
        break
      case 'list':
        formattedText = selectedText
          ? selectedText
              .split('\n')
              .map((line) => (line.trim() ? `- ${line.trim()}` : line))
              .join('\n')
          : '- '
        break
    }

    const newValue = value.substring(0, start) + formattedText + value.substring(end)
    onChange(newValue)

    // Restore cursor position
    setTimeout(() => {
      if (textareaRef.current) {
        const newPos = start + formattedText.length
        textareaRef.current.selectionStart = newPos
        textareaRef.current.selectionEnd = newPos
        textareaRef.current.focus()
      }
    }, 0)
  }

  const handleMentionSelect = (mention: { id: string; name: string; email?: string }) => {
    if (!textareaRef.current) return

    const cursorPos = textareaRef.current.selectionStart
    const textBeforeCursor = value.substring(0, cursorPos)
    const lastAtIndex = textBeforeCursor.lastIndexOf('@')

    if (lastAtIndex !== -1) {
      const newValue =
        value.substring(0, lastAtIndex) + `@${mention.name} ` + value.substring(cursorPos)
      onChange(newValue)
      setShowMentionAutocomplete(false)

      // Restore cursor position
      setTimeout(() => {
        if (textareaRef.current) {
          const newPos = lastAtIndex + mention.name.length + 2
          textareaRef.current.selectionStart = newPos
          textareaRef.current.selectionEnd = newPos
          textareaRef.current.focus()
        }
      }, 0)
    }
  }

  return (
    <div className="relative rounded-md border border-tv-border bg-tv-bg-primary">
      {/* Toolbar */}
      <div className="flex items-center gap-1 border-b border-tv-border p-1">
        <button
          type="button"
          onClick={() => handleFormat('bold')}
          disabled={disabled}
          className="rounded px-2 py-1 text-xs font-semibold text-tv-text-secondary hover:bg-tv-bg-secondary disabled:opacity-50"
          title="Bold (Cmd/Ctrl+B)"
        >
          B
        </button>
        <button
          type="button"
          onClick={() => handleFormat('italic')}
          disabled={disabled}
          className="rounded px-2 py-1 text-xs italic text-tv-text-secondary hover:bg-tv-bg-secondary disabled:opacity-50"
          title="Italic (Cmd/Ctrl+I)"
        >
          I
        </button>
        <button
          type="button"
          onClick={() => handleFormat('link')}
          disabled={disabled}
          className="rounded px-2 py-1 text-xs text-tv-text-secondary hover:bg-tv-bg-secondary disabled:opacity-50"
          title="Link"
        >
          🔗
        </button>
        <button
          type="button"
          onClick={() => handleFormat('list')}
          disabled={disabled}
          className="rounded px-2 py-1 text-xs text-tv-text-secondary hover:bg-tv-bg-secondary disabled:opacity-50"
          title="Bullet List"
        >
          •
        </button>
        <div className="flex-1" />
        {showMentions && (
          <span className="text-[10px] text-tv-text-secondary">Type @ to mention</span>
        )}
        <span className="text-[10px] text-tv-text-secondary">
          Cmd/Ctrl + Enter to send
        </span>
      </div>

      {/* Textarea */}
      <textarea
        ref={textareaRef}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        disabled={disabled}
        rows={3}
        className="w-full resize-none border-0 bg-transparent px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:outline-none"
      />

      {/* Mention Autocomplete */}
      {showMentions && showMentionAutocomplete && ticketId && (
        <div
          className="absolute z-50"
          style={{
            top: `${mentionPosition.top}px`,
            left: `${mentionPosition.left}px`,
          }}
        >
          <MentionAutocomplete
            query={mentionQuery}
            ticketId={ticketId}
            onSelect={handleMentionSelect}
            onClose={() => setShowMentionAutocomplete(false)}
          />
        </div>
      )}
    </div>
  )
}

