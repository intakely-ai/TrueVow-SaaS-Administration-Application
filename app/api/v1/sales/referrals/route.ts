import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'

/**
 * POST /api/v1/sales/referrals
 * Create a referral
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const {
      referrer_tenant_id,
      referred_email,
      referred_name,
      referral_source
    } = body

    if (!referrer_tenant_id || !referred_email) {
      return NextResponse.json(
        { error: 'Missing required fields: referrer_tenant_id, referred_email' },
        { status: 400 }
      )
    }

    // Generate unique referral code
    const referralCode = `REF-${Date.now()}-${Math.random().toString(36).substring(2, 9).toUpperCase()}`

    const { data, error } = await adminSupabase
      .from('sales_referrals')
      .insert({
        referrer_tenant_id,
        referred_email,
        referred_name,
        referral_code: referralCode,
        referral_source: referral_source || 'direct',
        referral_status: 'pending'
      })
      .select()
      .single()

    if (error) {
      console.error('Error creating referral:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ referral: data }, { status: 201 })
  } catch (error: any) {
    console.error('Error in POST /api/v1/sales/referrals:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * GET /api/v1/sales/referrals
 * Get referrals
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const referrerTenantId = searchParams.get('referrer_tenant_id')
    const referralStatus = searchParams.get('referral_status')

    let query = adminSupabase
      .from('sales_referrals')
      .select('*')
      .order('created_at', { ascending: false })

    if (referrerTenantId) {
      query = query.eq('referrer_tenant_id', referrerTenantId)
    }
    if (referralStatus) {
      query = query.eq('referral_status', referralStatus)
    }

    const { data, error } = await query

    if (error) {
      console.error('Error fetching referrals:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ referrals: data || [] })
  } catch (error: any) {
    console.error('Error in GET /api/v1/sales/referrals:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

