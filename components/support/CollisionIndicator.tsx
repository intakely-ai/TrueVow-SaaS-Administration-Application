'use client'

interface CollisionIndicatorProps {
  activeUsers: Array<{
    user_id: string
    name: string
    email: string
    activity_type: 'viewing' | 'typing' | 'editing'
    last_activity_at: string
  }>
}

export default function CollisionIndicator({ activeUsers }: CollisionIndicatorProps) {
  if (activeUsers.length === 0) return null

  return (
    <div className="mb-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-2">
      <div className="flex items-center gap-2">
        <span className="text-xs font-medium text-amber-300">👥 Active Users:</span>
        <div className="flex flex-wrap gap-2">
          {activeUsers.map((user) => (
            <div
              key={user.user_id}
              className="flex items-center gap-1 rounded-pill bg-amber-500/20 border border-amber-500/30 px-2 py-1"
            >
              <span className="text-[10px] font-medium text-amber-300">
                {user.name}
                {user.activity_type === 'typing' && ' (typing...)'}
                {user.activity_type === 'editing' && ' (editing...)'}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

