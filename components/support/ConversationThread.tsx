'use client'

import { useState, useEffect } from 'react'
import RichTextEditor from './RichTextEditor'
import ReadReceipt from './ReadReceipt'

interface Message {
  id: string
  messageText: string
  messageType: 'reply' | 'note' | 'call' | 'sms' | 'chat' | 'facebook' | 'form'
  senderName: string
  senderEmail?: string
  isInternal: boolean
  attachments?: any[]
  createdAt: string
}

interface ConversationThreadProps {
  messages: Message[]
  onReply?: (message: string, isInternal: boolean) => void
}

export default function ConversationThread({ messages, onReply }: ConversationThreadProps) {
  const [replyText, setReplyText] = useState('')
  const [isInternalNote, setIsInternalNote] = useState(false)

  const handleSend = () => {
    if (!replyText.trim() || !onReply) return
    onReply(replyText, isInternalNote)
    setReplyText('')
    setIsInternalNote(false)
  }

  const handleTyping = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setReplyText(e.target.value)
    // Typing indicator will be handled by parent component
  }

  // Poll for new messages
  useEffect(() => {
    if (!onReply) return // Don't poll if no reply handler (read-only mode)

    const interval = setInterval(async () => {
      // TODO: Fetch new messages for this conversation
      // For now, just refresh the component
    }, 10000) // Poll every 10 seconds

    return () => clearInterval(interval)
  }, [onReply])

  return (
    <div className="flex flex-col h-full">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="text-center py-8 text-sm text-tv-text-secondary">
            No messages yet. Start the conversation below.
          </div>
        ) : (
          messages.map((message) => (
            <div
              key={message.id}
              className={`flex gap-3 ${message.isInternal ? 'border-l-4 border-l-amber-500/50' : ''}`}
            >
              <div className="flex-shrink-0">
                <div className={`h-8 w-8 rounded-full flex items-center justify-center text-xs font-semibold ${
                  message.isInternal 
                    ? 'bg-amber-500/20 text-amber-400' 
                    : 'bg-tv-accent-primary/20 text-tv-accent-primary'
                }`}>
                  {message.senderName.charAt(0).toUpperCase()}
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs font-semibold text-tv-text-primary">{message.senderName}</span>
                  {message.isInternal && (
                    <span className="rounded-pill bg-amber-500/20 border border-amber-500/30 px-2 py-[2px] text-[10px] font-medium text-amber-400 flex items-center gap-1">
                      <span>🔒</span>
                      Internal Note
                    </span>
                  )}
                  <span className="text-[10px] text-tv-text-secondary">
                    {new Date(message.createdAt).toLocaleString()}
                  </span>
                  {message.messageType !== 'reply' && message.messageType !== 'note' && (
                    <span className="rounded-pill bg-tv-bg-primary px-2 py-[2px] text-[10px] font-medium text-tv-text-secondary capitalize">
                      {message.messageType}
                    </span>
                  )}
                </div>
                <div className={`rounded-lg border p-3 ${
                  message.isInternal 
                    ? 'border-amber-500/30 bg-amber-500/5' 
                    : 'border-tv-border bg-tv-bg-secondary'
                }`}>
                  <p className={`text-sm whitespace-pre-wrap ${
                    message.isInternal ? 'text-amber-200' : 'text-tv-text-primary'
                  }`}>{message.messageText}</p>
                  {/* Read Receipt */}
                  {!message.isInternal && (
                    <ReadReceipt messageId={message.id} messageType="support_message" />
                  )}
                  {message.attachments && message.attachments.length > 0 && (
                    <div className="mt-2 space-y-1">
                      {message.attachments.map((att, idx) => (
                        <a
                          key={idx}
                          href={att.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-tv-accent-primary hover:underline"
                        >
                          📎 {att.name || 'Attachment'}
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Reply Form */}
      {onReply && (
        <div className="border-t border-tv-border bg-tv-bg-secondary p-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <label className="flex items-center gap-2 text-xs text-tv-text-secondary">
                <input
                  type="checkbox"
                  checked={isInternalNote}
                  onChange={(e) => setIsInternalNote(e.target.checked)}
                  className="rounded border-tv-border"
                />
                Internal note (customer won't see this)
              </label>
            </div>
            <div className="flex gap-2">
              <div className="flex-1">
                <RichTextEditor
                  value={replyText}
                  onChange={setReplyText}
                  placeholder={isInternalNote ? 'Add an internal note...' : 'Type your reply...'}
                  disabled={!onReply}
                  onSend={handleSend}
                />
              </div>
              <button
                onClick={handleSend}
                disabled={!replyText.trim()}
                className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-xs font-medium text-tv-text-primary shadow-md disabled:opacity-50 disabled:cursor-not-allowed self-end"
              >
                Send
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

