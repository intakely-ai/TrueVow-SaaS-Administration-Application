import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * GET /api/v1/integrations/crm/providers
 * Get list of available CRM providers
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get CRM integrations from catalog
    const { data: crmProviders, error } = await adminSupabase
      .from('integration_catalog')
      .select('*')
      .eq('integration_type', 'crm')
      .eq('is_active', true)
      .is('deleted_at', null)
      .order('integration_name', { ascending: true })

    if (error) {
      logger.error('Error fetching CRM providers:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Add metadata about PI firm priority
    const providersWithMetadata = (crmProviders || []).map((provider: any) => {
      const metadata: any = {
        ...provider,
        pi_priority: null,
        pi_specific: false,
      }

      // Mark PI-specific CRMs
      const providerName = provider.integration_name?.toLowerCase() || ''
      if (providerName.includes('casepeer')) {
        metadata.pi_priority = 1
        metadata.pi_specific = true
      } else if (providerName.includes('cloudlex')) {
        metadata.pi_priority = 2
        metadata.pi_specific = true
      } else if (providerName.includes('filevine')) {
        metadata.pi_priority = 3
        metadata.pi_specific = true
      }

      return metadata
    })

    return NextResponse.json({ providers: providersWithMetadata })
  } catch (error: any) {
    logger.error('Error fetching CRM providers:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * POST /api/v1/integrations/crm/providers
 * Add a new CRM provider to the catalog
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const {
      integration_name,
      provider_type,
      api_endpoint,
      api_config,
      is_active,
    } = body

    if (!integration_name || !provider_type) {
      return NextResponse.json(
        { error: 'Missing required fields: integration_name, provider_type' },
        { status: 400 }
      )
    }

    const { data: provider, error } = await adminSupabase
      .from('integration_catalog')
      .insert({
        integration_type: 'crm',
        integration_name,
        provider_type,
        api_endpoint: api_endpoint || null,
        api_config: api_config || {},
        is_active: is_active !== undefined ? is_active : true,
        created_by: user.id,
      })
      .select()
      .single()

    if (error) {
      logger.error('Error creating CRM provider:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ provider }, { status: 201 })
  } catch (error: any) {
    logger.error('Error creating CRM provider:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

