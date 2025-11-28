'use client'

import { useState, useEffect } from 'react'
import { Plus, Search, Edit, Trash2, Eye, FileText, Tag, Calendar } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import AuthGuard from '@/components/auth/AuthGuard'
import { useAuth } from '@/hooks/useAuth'
import { Permissions, Roles, hasPermission } from '@/lib/rbac'
import Link from 'next/link'

interface KBArticle {
  article_id: string
  title: string
  slug: string
  summary?: string
  content: string
  category_id?: string
  tags?: string[]
  status: 'draft' | 'review' | 'approved' | 'archived'
  is_featured: boolean
  view_count: number
  helpful_count: number
  created_at: string
  updated_at: string
}

function KnowledgeBaseContent() {
  const { user, loading: userLoading } = useAuth()
  const [articles, setArticles] = useState<KBArticle[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('approved')
  const [canManage, setCanManage] = useState(false)

  useEffect(() => {
    if (!userLoading && user) {
      checkPermissions()
      fetchArticles()
    }
  }, [user, userLoading, statusFilter])

  async function checkPermissions() {
    if (user) {
      const permission = await hasPermission(user.id, Permissions.MANAGE_KB_ARTICLES)
      setCanManage(permission)
    }
  }

  async function fetchArticles() {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (statusFilter) params.append('status', statusFilter)
      if (search) params.append('search', search)

      const response = await fetch(`/api/v1/support/kb/articles?${params.toString()}`)
      if (!response.ok) {
        if (response.status === 403) {
          setArticles([])
          return
        }
        throw new Error('Failed to fetch articles')
      }
      const data = await response.json()
      setArticles(data.articles || [])
    } catch (error) {
      console.error('Error fetching articles:', error)
      setArticles([])
    } finally {
      setLoading(false)
    }
  }

  async function handleDelete(articleId: string) {
    if (!confirm('Are you sure you want to delete this article?')) return

    try {
      const response = await fetch(`/api/v1/support/kb/articles/${articleId}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to delete article')
      }

      await fetchArticles()
    } catch (error: any) {
      console.error('Error deleting article:', error)
      alert('Failed to delete article: ' + error.message)
    }
  }

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <p className="text-sm text-tv-text-secondary">Loading knowledge base...</p>
      </div>
    )
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-tv-text-primary">Knowledge Base</h1>
          <p className="text-sm text-tv-text-secondary mt-1">Manage support articles and documentation</p>
        </div>
        {canManage && (
          <Link href="/customer-support/knowledge-base/new">
            <Button className="bg-tv-accent-primary hover:bg-tv-accent-primary/90">
              <Plus className="h-4 w-4 mr-2" /> New Article
            </Button>
          </Link>
        )}
      </div>

      {/* Search & Filters */}
      <div className="mb-6 flex gap-4">
        <div className="flex-1">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-tv-text-secondary" />
            <Input
              type="text"
              placeholder="Search articles..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                if (e.target.value) {
                  fetchArticles()
                }
              }}
              onKeyDown={(e) => e.key === 'Enter' && fetchArticles()}
              className="pl-10 bg-tv-bg-primary border-tv-border text-tv-text-primary placeholder:text-tv-text-secondary"
            />
          </div>
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[180px] bg-tv-bg-primary border-tv-border text-tv-text-primary">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="bg-tv-bg-primary border-tv-border text-tv-text-primary">
            <SelectItem value="approved">Published</SelectItem>
            <SelectItem value="draft">Draft</SelectItem>
            <SelectItem value="review">In Review</SelectItem>
            <SelectItem value="archived">Archived</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Articles Grid */}
      {articles.length === 0 ? (
        <Card className="bg-tv-bg-secondary border-tv-border">
          <CardContent className="p-12 text-center">
            <FileText className="h-12 w-12 mx-auto mb-4 text-tv-text-secondary" />
            <p className="text-tv-text-secondary">No articles found</p>
            {canManage && (
              <Link href="/customer-support/knowledge-base/new">
                <Button className="mt-4 bg-tv-accent-primary hover:bg-tv-accent-primary/90">
                  Create First Article
                </Button>
              </Link>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {articles.map((article) => (
            <Card key={article.article_id} className="bg-tv-bg-secondary border-tv-border hover:border-tv-accent-primary/30 transition-colors">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <CardTitle className="text-lg font-semibold text-tv-text-primary line-clamp-2">{article.title}</CardTitle>
                  {article.is_featured && (
                    <span className="rounded-pill bg-tv-accent-primary/20 border border-tv-accent-primary/30 px-2 py-1 text-[10px] font-medium text-tv-accent-primary">
                      Featured
                    </span>
                  )}
                </div>
                {article.summary && (
                  <p className="text-sm text-tv-text-secondary mt-2 line-clamp-2">{article.summary}</p>
                )}
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-4 text-xs text-tv-text-secondary mb-4">
                  <div className="flex items-center gap-1">
                    <Eye className="h-3 w-3" />
                    {article.view_count || 0}
                  </div>
                  <div className="flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    {new Date(article.updated_at).toLocaleDateString()}
                  </div>
                </div>
                {article.tags && article.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1 mb-4">
                    {article.tags.slice(0, 3).map((tag) => (
                      <span
                        key={tag}
                        className="rounded-pill bg-tv-bg-primary border border-tv-border px-2 py-1 text-[10px] font-medium text-tv-text-secondary"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <Link href={`/customer-support/knowledge-base/${article.article_id}`} className="flex-1">
                    <Button variant="outline" className="w-full border-tv-border text-tv-text-secondary hover:bg-tv-bg-primary">
                      <Eye className="h-3 w-3 mr-1" /> View
                    </Button>
                  </Link>
                  {canManage && (
                    <>
                      <Link href={`/customer-support/knowledge-base/${article.article_id}/edit`}>
                        <Button variant="ghost" size="icon" className="text-tv-text-secondary hover:text-tv-text-primary">
                          <Edit className="h-4 w-4" />
                        </Button>
                      </Link>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDelete(article.article_id)}
                        className="text-red-500 hover:text-red-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}

export default function KnowledgeBasePage() {
  const allowedRoles = [Roles.SUPER_ADMIN, Roles.ADMIN, Roles.SUPPORT, Roles.CUSTOMER_SUCCESS]
  return (
    <AuthGuard requiredRole={allowedRoles}>
      <KnowledgeBaseContent />
    </AuthGuard>
  )
}

