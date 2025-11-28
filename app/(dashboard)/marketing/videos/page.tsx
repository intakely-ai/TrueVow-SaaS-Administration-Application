'use client'

import Link from 'next/link'

interface Video {
  id: string
  title: string
  platform: 'youtube' | 'vimeo' | 'internal'
  status: 'draft' | 'published' | 'scheduled' | 'archived'
  publishDate?: string
  views: number
  likes: number
  comments: number
  shares: number
  watchTime: number
  avgWatchPercentage: number
  thumbnailUrl?: string
}

const MOCK_VIDEOS: Video[] = [
  {
    id: 'video-1',
    title: 'TrueVow Intake Demo: How It Works',
    platform: 'youtube',
    status: 'published',
    publishDate: '2025-01-08',
    views: 12450,
    likes: 342,
    comments: 89,
    shares: 156,
    watchTime: 12450 * 180,
    avgWatchPercentage: 68.5,
  },
  {
    id: 'video-2',
    title: 'Legal Tech Trends 2025',
    platform: 'youtube',
    status: 'published',
    publishDate: '2025-01-12',
    views: 8920,
    likes: 245,
    comments: 67,
    shares: 98,
    watchTime: 8920 * 240,
    avgWatchPercentage: 72.3,
  },
]

export default function VideoMarketingPage() {
  const totalViews = MOCK_VIDEOS.reduce((sum, v) => sum + v.views, 0)
  const totalWatchTime = MOCK_VIDEOS.reduce((sum, v) => sum + v.watchTime, 0)
  const totalLikes = MOCK_VIDEOS.reduce((sum, v) => sum + v.likes, 0)
  const avgWatchPercentage =
    MOCK_VIDEOS.filter((v) => v.views > 0).reduce((sum, v) => sum + v.avgWatchPercentage, 0) /
    MOCK_VIDEOS.filter((v) => v.views > 0).length

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Link href="/marketing" className="text-xs text-tv-text-secondary hover:text-tv-text-primary">
              Marketing
            </Link>
            <span className="text-xs text-tv-text-secondary">/</span>
            <span className="text-xs font-medium text-tv-text-primary">Videos</span>
          </div>
          <h1 className="mt-2 text-2xl font-semibold text-tv-text-primary">Video Content Library</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Manage video content across YouTube, Vimeo, and internal hosting.
          </p>
        </div>
        <div className="flex gap-2">
          <button className="rounded-pill border border-tv-border bg-tv-bg-secondary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-primary">
            Last 30 days
          </button>
          <button className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-xs font-medium text-tv-text-primary shadow-md">
            + New Video
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Total Views</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{totalViews.toLocaleString()}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Watch Time</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">
            {Math.floor(totalWatchTime / 3600).toLocaleString()}h
          </p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Total Likes</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{totalLikes.toLocaleString()}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Avg Watch %</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{avgWatchPercentage.toFixed(1)}%</p>
        </div>
      </div>

      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-tv-text-primary">Videos</h2>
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
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Platform</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Status</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Publish Date</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Views</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Likes</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Comments</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Watch %</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Actions</th>
              </tr>
            </thead>
            <tbody>
              {MOCK_VIDEOS.map((video, idx) => {
                const statusColor =
                  video.status === 'published'
                    ? 'bg-emerald-500/10 text-emerald-300'
                    : video.status === 'scheduled'
                    ? 'bg-blue-500/10 text-blue-300'
                    : video.status === 'archived'
                    ? 'bg-tv-accent-primary/10 text-tv-accent-primary'
                    : 'bg-tv-bg-primary text-tv-text-secondary'
                return (
                  <tr
                    key={video.id}
                    className={`border-t border-tv-border ${
                      idx % 2 === 0 ? 'bg-tv-bg-primary' : 'bg-tv-bg-secondary/60'
                    } hover:bg-tv-bg-secondary`}
                  >
                    <td className="px-4 py-3 font-medium text-tv-text-primary">{video.title}</td>
                    <td className="px-4 py-3 text-tv-text-secondary">
                      <span className="capitalize">{video.platform}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-pill px-2 py-[2px] text-[10px] font-semibold ${statusColor}`}>
                        {video.status.charAt(0).toUpperCase() + video.status.slice(1)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-tv-text-secondary">
                      {video.publishDate ? new Date(video.publishDate).toLocaleDateString() : '-'}
                    </td>
                    <td className="px-4 py-3 text-right text-tv-text-secondary">{video.views.toLocaleString()}</td>
                    <td className="px-4 py-3 text-right text-tv-text-secondary">{video.likes.toLocaleString()}</td>
                    <td className="px-4 py-3 text-right text-tv-text-secondary">{video.comments}</td>
                    <td className="px-4 py-3 text-right font-medium text-tv-text-primary">
                      {video.avgWatchPercentage.toFixed(1)}%
                    </td>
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

