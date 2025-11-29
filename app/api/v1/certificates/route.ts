import { NextRequest } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * POST /api/v1/certificates
 * Receives blockchain certificates from Tenant App
 * 
 * Authentication: Bearer {tenant_api_key} | X-TrueVow-API-Key: {api_key}
 * 
 * Certificate Types:
 * - intake_session - Completed intake session
 * - lead_qualified - Qualified lead (score >= 60)
 * - booking_created - Booking created
 */
export const POST = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    // NOTE: Implement API key authentication
    // const apiKey = request.headers.get('Authorization')?.replace('Bearer ', '') || 
    //                request.headers.get('X-TrueVow-API-Key')
    // if (!apiKey) {
    //   return ApiErrors.UNAUTHORIZED('Unauthorized')
    // }

    const body = await request.json()
    const {
      tenant_id,
      interaction_type,
      interaction_id,
      hash_sha256,
      ots_proof_file,
      timestamped_at,
      certificate_ref,
      interaction_ref,
      verification_url,
      bitcoin_block_height,
      bitcoin_block_hash,
      metadata,
    } = body

    // Validation
    if (!tenant_id || !interaction_type || !interaction_id || !hash_sha256 || !ots_proof_file || !timestamped_at) {
      return NextResponse.json(
        {
          error: 'Missing required fields: tenant_id, interaction_type, interaction_id, hash_sha256, ots_proof_file, timestamped_at',
        },
        { status: 400 }
      )
    }

    // Validate interaction type
    const validInteractionTypes = ['intake_session', 'lead_qualified', 'booking_created']
    if (!validInteractionTypes.includes(interaction_type)) {
      return NextResponse.json(
        { error: `Invalid interaction_type. Must be one of: ${validInteractionTypes.join(', ')}` },
        { status: 400 }
      )
    }

    // Verify tenant exists
    const { data: tenant, error: tenantError } = await adminSupabase
      .from('core_tenants')
      .select('tenant_id')
      .eq('tenant_id', tenant_id)
      .is('deleted_at', null)
      .single()

    if (tenantError || !tenant) {
      throw ApiErrors.NOT_FOUND('Tenant not found')
    }

    // Insert certificate
    const { data: certificate, error: insertError } = await adminSupabase
      .from('blockchain_certificates')
      .insert({
        tenant_id,
        interaction_type,
        interaction_id,
        hash_sha256,
        ots_proof_file,
        timestamped_at,
        certificate_ref: certificate_ref || null,
        interaction_ref: interaction_ref || null,
        verification_url: verification_url || null,
        bitcoin_block_height: bitcoin_block_height || null,
        bitcoin_block_hash: bitcoin_block_hash || null,
        metadata: metadata || {},
        created_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (insertError) {
      logger.error('Error inserting certificate:', insertError)
      throw ApiErrors.INTERNAL_ERROR()
    }

    // Generate verification URL if not provided
    const finalVerificationUrl = verification_url || 
      `https://verify.truevow.law/cert/${certificate_ref || certificate.certificate_id}`

    return createSuccessResponse({ certificate_id: certificate.certificate_id,
      status: 'stored',
      verification_url: finalVerificationUrl,
     })
  } catch (error: any) {
    logger.error('Error processing certificate:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

