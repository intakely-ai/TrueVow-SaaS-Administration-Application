'use client'

import { useState, useEffect } from 'react'
import { getCurrentUser } from '@/lib/auth'

interface UserProfile {
  id: string
  email: string
  first_name?: string
  last_name?: string
  phone?: string
  avatar_url?: string
  role?: string
  created_at?: string
  last_sign_in_at?: string
}

export default function ProfileSettingsPage() {
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    phone: '',
    email: '',
  })

  useEffect(() => {
    fetchProfile()
  }, [])

  async function fetchProfile() {
    try {
      setLoading(true)
      // TODO: Replace with actual API call
      // For now, using mock data structure
      const mockProfile: UserProfile = {
        id: 'user-1',
        email: 'admin@truevow.com',
        first_name: 'Admin',
        last_name: 'User',
        phone: '+1 (555) 123-4567',
        role: 'admin',
      }
      setProfile(mockProfile)
      setFormData({
        first_name: mockProfile.first_name || '',
        last_name: mockProfile.last_name || '',
        phone: mockProfile.phone || '',
        email: mockProfile.email || '',
      })
    } catch (error: any) {
      console.error('Error fetching profile:', error)
    } finally {
      setLoading(false)
    }
  }

  async function handleSave() {
    try {
      setSaving(true)
      // TODO: Implement API call to update profile
      await new Promise((resolve) => setTimeout(resolve, 1000)) // Simulate API call
      alert('Profile updated successfully!')
      fetchProfile()
    } catch (error: any) {
      alert(`Error: ${error.message}`)
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <p className="text-sm text-tv-text-secondary">Loading profile...</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-tv-text-primary">Profile Settings</h1>
        <p className="mt-1 text-sm text-tv-text-secondary">
          Manage your personal information and account preferences.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Personal Information */}
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
          <h2 className="text-lg font-semibold text-tv-text-primary mb-4">Personal Information</h2>
          <div className="space-y-4">
            <div className="space-y-1 text-xs">
              <label className="font-medium text-tv-text-primary">First Name</label>
              <input
                type="text"
                value={formData.first_name}
                onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
              />
            </div>
            <div className="space-y-1 text-xs">
              <label className="font-medium text-tv-text-primary">Last Name</label>
              <input
                type="text"
                value={formData.last_name}
                onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
              />
            </div>
            <div className="space-y-1 text-xs">
              <label className="font-medium text-tv-text-primary">Email</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
              />
            </div>
            <div className="space-y-1 text-xs">
              <label className="font-medium text-tv-text-primary">Phone</label>
              <input
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Account Information */}
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
          <h2 className="text-lg font-semibold text-tv-text-primary mb-4">Account Information</h2>
          <dl className="space-y-4">
            <div>
              <dt className="text-xs font-medium text-tv-text-secondary">User ID</dt>
              <dd className="mt-1 text-sm text-tv-text-primary">{profile?.id}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-tv-text-secondary">Role</dt>
              <dd className="mt-1">
                <span className="inline-flex rounded-pill px-2 py-[2px] text-[10px] font-semibold bg-tv-accent-primary/10 text-tv-accent-primary">
                  {profile?.role || 'admin'}
                </span>
              </dd>
            </div>
            {profile?.created_at && (
              <div>
                <dt className="text-xs font-medium text-tv-text-secondary">Member Since</dt>
                <dd className="mt-1 text-sm text-tv-text-primary">
                  {new Date(profile.created_at).toLocaleDateString()}
                </dd>
              </div>
            )}
            {profile?.last_sign_in_at && (
              <div>
                <dt className="text-xs font-medium text-tv-text-secondary">Last Sign In</dt>
                <dd className="mt-1 text-sm text-tv-text-primary">
                  {new Date(profile.last_sign_in_at).toLocaleString()}
                </dd>
              </div>
            )}
          </dl>
        </div>
      </div>

      {/* Actions */}
      <div className="flex justify-end gap-2">
        <button
          onClick={handleSave}
          disabled={saving}
          className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-xs font-medium text-tv-text-primary shadow-md disabled:opacity-50"
        >
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </div>
    </div>
  )
}


