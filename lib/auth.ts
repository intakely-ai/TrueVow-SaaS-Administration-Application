/**
 * Authentication utilities for SaaS Admin
 * Uses Supabase Auth for admin user authentication
 */

import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

// Get environment variables
const supabaseUrl = process.env.ADMIN_SUPABASE_URL || process.env.NEXT_PUBLIC_ADMIN_SUPABASE_URL!
const supabaseAnonKey = process.env.ADMIN_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_ADMIN_SUPABASE_ANON_KEY!

/**
 * Create a server-side Supabase client that can read cookies
 */
function createServerSupabaseClient() {
  const cookieStore = cookies()
  
  return createServerClient(
    supabaseUrl,
    supabaseAnonKey,
    {
      cookies: {
        get(name: string) {
          return cookieStore.get(name)?.value
        },
        set(name: string, value: string, options: any) {
          try {
            cookieStore.set(name, value, options)
          } catch (error) {
            // Ignore errors in middleware
          }
        },
        remove(name: string, options: any) {
          try {
            cookieStore.delete(name)
          } catch (error) {
            // Ignore errors in middleware
          }
        },
      },
    }
  )
}

export async function getSession() {
  const supabase = createServerSupabaseClient()
  const { data: { session } } = await supabase.auth.getSession()
  return session
}

export async function getCurrentUser() {
  try {
    const supabase = createServerSupabaseClient()
    const { data: { session } } = await supabase.auth.getSession()
    return session?.user ?? null
  } catch (error) {
    console.error('Error getting current user:', error)
    return null
  }
}

export async function requireAuth() {
  const user = await getCurrentUser()
  if (!user) {
    throw new Error('Unauthorized')
  }
  return user
}

export async function signOut() {
  const supabase = createServerSupabaseClient()
  await supabase.auth.signOut()
}
