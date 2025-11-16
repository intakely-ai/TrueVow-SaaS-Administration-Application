'use client'

import { useState } from 'react'
import { adminSupabase } from '@/lib/supabaseClient'
import { useRouter } from 'next/navigation'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)

    // Validate inputs
    if (!email || !email.trim()) {
      setError('Please enter your email address')
      setLoading(false)
      return
    }

    if (!password || !password.trim()) {
      setError('Please enter your password')
      setLoading(false)
      return
    }

    console.log('🔐 Attempting login...')
    console.log('Email:', email.trim())
    console.log('Supabase client initialized:', !!adminSupabase)

    try {
      console.log('📡 Calling Supabase auth.signInWithPassword...')
      const { data, error: authError } = await adminSupabase.auth.signInWithPassword({
        email: email.trim(),
        password: password.trim(),
      })

      console.log('📥 Response received:', { 
        hasData: !!data, 
        hasUser: !!data?.user, 
        hasError: !!authError,
        errorMessage: authError?.message 
      })

      if (authError) {
        console.error('❌ Auth error:', authError)
        setError(authError.message)
        setLoading(false)
        return
      }

      if (data?.user) {
        console.log('✅ Login successful! User:', data.user.email)
        console.log('🔄 Waiting for session to be saved...')
        
        // Wait a moment for cookies to be set
        await new Promise(resolve => setTimeout(resolve, 500))
        
        console.log('🔄 Redirecting to dashboard...')
        // Use window.location for a hard redirect to ensure it works
        window.location.href = '/'
      } else {
        console.error('❌ No user data returned')
        setError('Login failed: No user data returned')
        setLoading(false)
      }
    } catch (err: any) {
      console.error('❌ Login exception:', err)
      console.error('Error details:', {
        message: err?.message,
        stack: err?.stack,
        name: err?.name
      })
      setError(err?.message || 'An unexpected error occurred')
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background theme-transition">
      <div className="w-full max-w-4xl mx-4 lg:mx-0 grid grid-cols-1 lg:grid-cols-2 bg-background-secondary border border-border rounded-lg shadow-soft dark:shadow-soft-dark overflow-hidden theme-transition">
        {/* Left: Auth form */}
        <div className="px-8 py-10 lg:px-10 lg:py-12 flex flex-col justify-center">
          <div className="mb-8">
            <p className="text-xs font-semibold tracking-wide uppercase text-primary mb-2">
              TrueVow SaaS Admin
            </p>
            <h2 className="text-2xl lg:text-3xl font-semibold text-foreground">
              Welcome back, admin
            </h2>
            <p className="mt-2 text-sm text-foreground-secondary">
              Sign in to manage tenants, billing and platform configuration.
            </p>
          </div>

          <form className="space-y-6" onSubmit={handleLogin}>
            {error && (
              <div className="rounded-lg bg-destructive/10 border border-destructive/20 p-4 text-sm text-destructive">
                {error}
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label
                  htmlFor="email"
                  className="block text-sm font-medium text-foreground mb-1.5"
                >
                  Email address
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  className="block w-full px-3 py-2.5 border border-border bg-background text-foreground placeholder-foreground-muted rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary sm:text-sm theme-transition"
                  placeholder="admin@truevow.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="block text-sm font-medium text-foreground mb-1.5"
                >
                  Password
                </label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  className="block w-full px-3 py-2.5 border border-border bg-background text-foreground placeholder-foreground-muted rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary sm:text-sm theme-transition"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </div>

            <div className="flex items-center justify-between text-xs sm:text-sm">
              <div className="flex items-center space-x-2">
                <input
                  id="remember"
                  type="checkbox"
                  className="h-4 w-4 rounded border-border text-primary focus:ring-primary"
                />
                <label htmlFor="remember" className="text-foreground-secondary">
                  Keep me signed in
                </label>
              </div>
              <button
                type="button"
                className="text-foreground-muted hover:text-primary font-medium"
              >
                Forgot password?
              </button>
            </div>

            <div>
              <button
                type="submit"
                disabled={loading}
                className="group relative w-full flex justify-center py-2.5 px-4 border border-transparent text-sm font-medium rounded-md text-primary-foreground bg-primary hover:bg-primary-hover focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary disabled:opacity-50 disabled:cursor-not-allowed transition-all theme-transition"
              >
                {loading ? 'Signing in...' : 'Sign in'}
              </button>
            </div>

            <p className="text-xs sm:text-sm text-foreground-muted text-center">
              Access is restricted to TrueVow internal admins. If you need access,
              contact the platform owner.
            </p>
          </form>
        </div>

        {/* Right: Illustration / marketing panel */}
        <div className="hidden lg:flex flex-col justify-center px-10 py-12 bg-background theme-transition border-l border-border">
          <div className="max-w-md mx-auto">
            <div className="mb-8">
              <span className="inline-flex items-center rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                Centralized Control
              </span>
            </div>
            <h3 className="text-2xl font-semibold text-foreground mb-4">
              One place to manage every tenant.
            </h3>
            <p className="text-sm text-foreground-secondary leading-relaxed mb-6">
              Monitor usage, control module access, review billing, and keep every
              TrueVow tenant in sync with your latest product decisions — all from
              a single secure admin console.
            </p>
            <ul className="space-y-2 text-sm text-foreground-muted">
              <li>• Toggle modules on/off per tenant in seconds</li>
              <li>• Track revenue and active usage across all firms</li>
              <li>• Enforce consistent settings and security defaults</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}

