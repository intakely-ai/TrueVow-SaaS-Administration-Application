'use client'

import { useState, useEffect } from 'react'
import { Send, User, Clock } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent } from '@/components/ui/card'
import { formatDistanceToNow } from '@/lib/utils/timeFormat'

interface Comment {
  commentId: string
  taskId: string
  userId: string
  userName?: string
  userEmail?: string
  commentText: string
  isInternal: boolean
  createdAt: string
  updatedAt?: string
}

interface TaskCommentsProps {
  taskId: string
}

export default function TaskComments({ taskId }: TaskCommentsProps) {
  const [comments, setComments] = useState<Comment[]>([])
  const [newComment, setNewComment] = useState('')
  const [isInternal, setIsInternal] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    loadComments()
  }, [taskId])

  async function loadComments() {
    setLoading(true)
    try {
      const res = await fetch(`/api/v1/tasks/${taskId}/comments`)
      if (res.ok) {
        const { comments } = await res.json()
        setComments(comments || [])
      }
    } catch (error) {
      console.error('Error loading comments:', error)
    } finally {
      setLoading(false)
    }
  }

  async function handleSubmit() {
    if (!newComment.trim()) return

    setSaving(true)
    try {
      const res = await fetch(`/api/v1/tasks/${taskId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          commentText: newComment,
          isInternal,
        }),
      })

      if (!res.ok) {
        throw new Error('Failed to add comment')
      }

      setNewComment('')
      setIsInternal(false)
      await loadComments()
    } catch (error) {
      console.error('Error adding comment:', error)
      alert('Failed to add comment')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <div className="text-sm text-tv-text-secondary">Loading comments...</div>
  }

  return (
    <div className="space-y-4">
      {/* Comments List */}
      <div className="space-y-3">
        {comments.length === 0 ? (
          <div className="text-center py-8 text-sm text-tv-text-secondary">
            No comments yet. Be the first to comment!
          </div>
        ) : (
          comments.map((comment) => (
            <Card key={comment.commentId} className="bg-tv-bg-secondary border-tv-border">
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0 w-8 h-8 rounded-full bg-tv-accent-primary/20 flex items-center justify-center">
                    <User className="h-4 w-4 text-tv-accent-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium text-tv-text-primary">
                        {comment.userName || comment.userEmail || 'Unknown User'}
                      </span>
                      {comment.isInternal && (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-yellow-500/20 text-yellow-600">
                          Internal
                        </span>
                      )}
                      <span className="text-xs text-tv-text-secondary">
                        {formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true })}
                      </span>
                    </div>
                    <p className="text-sm text-tv-text-secondary whitespace-pre-wrap">
                      {comment.commentText}
                    </p>
                    {comment.updatedAt && comment.updatedAt !== comment.createdAt && (
                      <p className="text-xs text-tv-text-secondary mt-1">
                        Edited {formatDistanceToNow(new Date(comment.updatedAt), { addSuffix: true })}
                      </p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Add Comment Form */}
      <div className="border-t border-tv-border pt-4">
        <div className="space-y-3">
          <Textarea
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            className="bg-tv-bg-secondary border-tv-border text-tv-text-primary"
            placeholder="Add a comment..."
            rows={3}
          />
          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 text-sm text-tv-text-secondary">
              <input
                type="checkbox"
                checked={isInternal}
                onChange={(e) => setIsInternal(e.target.checked)}
                className="rounded border-tv-border"
              />
              Internal comment (only visible to team)
            </label>
            <Button
              onClick={handleSubmit}
              disabled={saving || !newComment.trim()}
              className="bg-tv-accent-primary hover:bg-tv-accent-primary/90"
              size="sm"
            >
              <Send className="h-4 w-4 mr-2" />
              {saving ? 'Posting...' : 'Post Comment'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

