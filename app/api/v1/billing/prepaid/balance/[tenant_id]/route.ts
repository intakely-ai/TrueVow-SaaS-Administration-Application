import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';

/**
 * GET /api/v1/billing/prepaid/balance/[tenant_id]
 * Get prepaid balance for tenant
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { tenant_id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get or create balance record
    let { data: balance, error: balanceError } = await adminSupabase
      .from('billing_prepaid_balance')
      .select('*')
      .eq('tenant_id', params.tenant_id)
      .single()

    if (balanceError && balanceError.code === 'PGRST116') {
      // Create balance record if it doesn't exist
      const { data: newBalance, error: createError } = await adminSupabase
        .from('billing_prepaid_balance')
        .insert({
          tenant_id: params.tenant_id,
          total_credits: 0,
          used_credits: 0
        })
        .select()
        .single()

      if (createError) {
        logger.error('Error creating prepaid balance:', createError)
        return NextResponse.json({ error: createError.message }, { status: 500 })
      }

      balance = newBalance
    } else if (balanceError) {
      logger.error('Error fetching prepaid balance:', balanceError)
      return NextResponse.json({ error: balanceError.message }, { status: 500 })
    }

    // Get active credits
    const { data: credits, error: creditsError } = await adminSupabase
      .from('billing_prepaid_credits')
      .select('*')
      .eq('tenant_id', params.tenant_id)
      .eq('status', 'active')
      .order('expires_at', { ascending: true, nullsFirst: true })

    if (creditsError) {
      logger.error('Error fetching prepaid credits:', creditsError)
      return NextResponse.json({ error: creditsError.message }, { status: 500 })
    }

    return NextResponse.json({
      balance: {
        ...balance,
        available_credits: balance.total_credits - balance.used_credits
      },
      active_credits: credits || []
    })
  } catch (error: any) {
    logger.error('Error in GET /api/v1/billing/prepaid/balance/[tenant_id]:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

