import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * POST /api/v1/sales/referrals/[id]/convert
 * Mark a referral as converted (referred attorney became a paid member)
 */
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { referred_tenant_id, conversion_value } = body

    // Get referral
    const { data: referral, error: referralError } = await adminSupabase
      .from('sales_referrals')
      .select('*')
      .eq('referral_id', params.id)
      .single()

    if (referralError || !referral) {
      return NextResponse.json({ error: 'Referral not found' }, { status: 404 })
    }

    // Update referral status
    const { data: updatedReferral, error: updateError } = await adminSupabase
      .from('sales_referrals')
      .update({
        referral_status: 'converted',
        referred_tenant_id: referred_tenant_id || referral.referred_tenant_id,
        converted_at: new Date().toISOString(),
        conversion_value: conversion_value || 0
      })
      .eq('referral_id', params.id)
      .select()
      .single()

    if (updateError) {
      logger.error('Error updating referral:', updateError)
      return NextResponse.json({ error: updateError.message }, { status: 500 })
    }

    // Update referrer's founding member referral count
    const { data: foundingMember } = await adminSupabase
      .from('sales_founding_members')
      .select('*')
      .eq('tenant_id', referral.referrer_tenant_id)
      .single()

    if (foundingMember) {
      const newReferralCount = (foundingMember.referral_count || 0) + 1
      const referralRequirementMet = newReferralCount >= foundingMember.referral_requirement

      await adminSupabase
        .from('sales_founding_members')
        .update({
          referral_count: newReferralCount,
          last_referral_date: new Date().toISOString().split('T')[0],
          activity_requirement_met: referralRequirementMet || foundingMember.activity_requirement_met,
          updated_at: new Date().toISOString()
        })
        .eq('founding_member_id', foundingMember.founding_member_id)
    }

    return NextResponse.json({
      referral: updatedReferral,
      message: 'Referral marked as converted'
    })
  } catch (error: any) {
    logger.error('Error in POST /api/v1/sales/referrals/[id]/convert:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

