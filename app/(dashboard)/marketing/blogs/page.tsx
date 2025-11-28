'use client'

import Link from 'next/link'

interface BlogPost {
  id: string
  title: string
  status: 'draft' | 'published' | 'scheduled' | 'archived'
  author: string
  publishDate?: string
  views: number
  uniqueVisitors: number
  avgTimeOnPage: number
  bounceRate: number
  seoScore: number
  keywordRankings: number
  backlinks: number
  socialShares: number
}

const MOCK_BLOG_POSTS: BlogPost[] = [
  {
    id: 'blog-1',
    title: 'Legal Tech Trends for 2025: What Law Firms Need to Know',
    status: 'published',
    author: 'Sarah Johnson',
    publishDate: '2025-01-10',
    views: 3420,
    uniqueVisitors: 2890,
    avgTimeOnPage: 245,
    bounceRate: 42.3,
    seoScore: 87,
    keywordRankings: 12,
    backlinks: 45,
    socialShares: 128,
  },
  {
    id: 'blog-2',
    title: 'How to Improve Client Intake with Automated Systems',
    status: 'published',
    author: 'Michael Chen',
    publishDate: '2025-01-15',
    views: 2150,
    uniqueVisitors: 1890,
    avgTimeOnPage: 312,
    bounceRate: 38.5,
    seoScore: 92,
    keywordRankings: 8,
    backlinks: 32,
    socialShares: 89,
  },
  {
    id: 'blog-3',
    title: 'TCPA Compliance Guide for Law Firm Marketing',
    status: 'draft',
    author: 'Sarah Johnson',
    views: 0,
    uniqueVisitors: 0,
    avgTimeOnPage: 0,
    bounceRate: 0,
    seoScore: 75,
    keywordRankings: 0,
    backlinks: 0,
    socialShares: 0,
  },
]

export default function BlogMarketingPage() {
  const totalViews = MOCK_BLOG_POSTS.reduce((sum, p) => sum + p.views, 0)
  const totalVisitors = MOCK_BLOG_POSTS.reduce((sum, p) => sum + p.uniqueVisitors, 0)
  const avgSEOScore =
    MOCK_BLOG_POSTS.filter((p) => p.seoScore > 0).reduce((sum, p) => sum + p.seoScore, 0) /
    MOCK_BLOG_POSTS.filter((p) => p.seoScore > 0).length
  const totalBacklinks = MOCK_BLOG_POSTS.reduce((sum, p) => sum + p.backlinks, 0)

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Link href="/marketing" className="text-xs text-tv-text-secondary hover:text-tv-text-primary">
              Marketing
            </Link>
            <span className="text-xs text-tv-text-secondary">/</span>
            <span className="text-xs font-medium text-tv-text-primary">Blogs</span>
          </div>
          <h1 className="mt-2 text-2xl font-semibold text-tv-text-primary">Blog Management</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Manage blog posts, track SEO performance, and monitor engagement metrics.
          </p>
        </div>
        <div className="flex gap-2">
          <button className="rounded-pill border border-tv-border bg-tv-bg-secondary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-primary">
            Last 30 days
          </button>
          <button className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-xs font-medium text-tv-text-primary shadow-md">
            + New Post
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Total Views</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{totalViews.toLocaleString()}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Unique Visitors</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{totalVisitors.toLocaleString()}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Avg SEO Score</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{avgSEOScore.toFixed(0)}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Total Backlinks</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{totalBacklinks}</p>
        </div>
      </div>

      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-tv-text-primary">Blog Posts</h2>
          <div className="flex gap-2">
            <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary">
              Filter
            </button>
            <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary">
              Export
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-xs">
            <thead className="bg-tv-bg-primary/60">
              <tr>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Title</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Author</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Status</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Publish Date</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Views</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Visitors</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">SEO Score</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Rankings</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Backlinks</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Actions</th>
              </tr>
            </thead>
            <tbody>
              {MOCK_BLOG_POSTS.map((post, idx) => {
                const statusColor =
                  post.status === 'published'
                    ? 'bg-emerald-500/10 text-emerald-300'
                    : post.status === 'scheduled'
                    ? 'bg-blue-500/10 text-blue-300'
                    : post.status === 'archived'
                    ? 'bg-tv-accent-primary/10 text-tv-accent-primary'
                    : 'bg-tv-bg-primary text-tv-text-secondary'
                const seoColor =
                  post.seoScore >= 90
                    ? 'text-emerald-300'
                    : post.seoScore >= 70
                    ? 'text-tv-accent-primary'
                    : 'text-tv-accent-warning'
                return (
                  <tr
                    key={post.id}
                    className={`border-t border-tv-border ${
                      idx % 2 === 0 ? 'bg-tv-bg-primary' : 'bg-tv-bg-secondary/60'
                    } hover:bg-tv-bg-secondary`}
                  >
                    <td className="px-4 py-3 font-medium text-tv-text-primary">{post.title}</td>
                    <td className="px-4 py-3 text-tv-text-secondary">{post.author}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-pill px-2 py-[2px] text-[10px] font-semibold ${statusColor}`}>
                        {post.status.charAt(0).toUpperCase() + post.status.slice(1)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-tv-text-secondary">
                      {post.publishDate ? new Date(post.publishDate).toLocaleDateString() : '-'}
                    </td>
                    <td className="px-4 py-3 text-right text-tv-text-secondary">{post.views.toLocaleString()}</td>
                    <td className="px-4 py-3 text-right text-tv-text-secondary">
                      {post.uniqueVisitors.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className={`font-semibold ${seoColor}`}>{post.seoScore}</span>
                    </td>
                    <td className="px-4 py-3 text-right text-tv-text-secondary">{post.keywordRankings}</td>
                    <td className="px-4 py-3 text-right text-tv-text-secondary">{post.backlinks}</td>
                    <td className="px-4 py-3 text-right">
                      <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-[11px] font-medium text-tv-text-secondary hover:bg-tv-bg-secondary">
                        View
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

