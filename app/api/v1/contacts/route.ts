import { NextRequest } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * GET /api/v1/contacts
 * Get all contacts (with optional filters)
 */
export const GET = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const searchParams = request.nextUrl.searchParams
    const type = searchParams.get('type')
    const status = searchParams.get('status')
    const search = searchParams.get('search')
    const limit = parseInt(searchParams.get('limit') || '100')
    const offset = parseInt(searchParams.get('offset') || '0')

    let query = adminSupabase
      .from('core_contacts')
      .select('*')
      .is('deleted_at', null) // Only non-deleted contacts
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1)

    // Apply filters
    if (type) {
      query = query.eq('contact_type', type)
    }
    if (status) {
      query = query.eq('status', status)
    }
    if (search) {
      query = query.or(
        `first_name.ilike.%${search}%,last_name.ilike.%${search}%,email.ilike.%${search}%,phone.ilike.%${search}%`
      )
    }

    const { data, error } = await query

    if (error) {
      logger.error('Error fetching contacts:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    return createSuccessResponse({ contacts: data || [], count: data?.length || 0  })
  } catch (error: any) {
    logger.error('Unexpected error in GET /api/v1/contacts:', error)
    throw ApiErrors.INTERNAL_ERROR()
  }
  })
)

/**
 * POST /api/v1/contacts
 * Create a new contact
 */
export const POST = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const body = await request.json()

    // Validate required fields
    if (!body.firstName || !body.lastName) {
      throw ApiErrors.BAD_REQUEST('First name and last name are required')
    }

    // Transform frontend format to database format
    const contactData = {
      first_name: body.firstName,
      last_name: body.lastName,
      email: body.email || null,
      phone: body.phone || null,
      company: body.company || null,
      job_title: body.jobTitle || null,
      contact_type: body.type || 'attorney',
      status: body.status || 'active',
      contact_source: body.contactSource || null,
      tags: body.tags ? (Array.isArray(body.tags) ? body.tags : body.tags.split(',').map((t: string) => t.trim())) : [],
      // Legal info
      bar_number: body.legal_info?.bar_number || null,
      law_school: body.legal_info?.law_school || null,
      graduation_year: body.legal_info?.graduation_year || null,
      license_status: body.legal_info?.license_status || null,
      jurisdiction: body.legal_info?.jurisdiction || null,
      years_of_experience: body.legal_info?.years_of_experience || null,
      practice_areas: body.legal_info?.practice_areas || [],
      specialization: body.legal_info?.specialization || null,
      // Client details
      client_id: body.client_details?.client_id || null,
      matter_number: body.client_details?.matter_number || null,
      case_type: body.client_details?.case_type || null,
      referral_source: body.client_details?.referral_source || null,
      intake_date: body.client_details?.intake_date || null,
      client_status: body.client_details?.status || null,
      client_notes: body.client_details?.notes || null,
      // Address
      street_address: body.address?.street_address || null,
      address_line_2: body.address?.address_line_2 || null,
      city: body.address?.city || null,
      state_province: body.address?.state_province || null,
      postal_code: body.address?.postal_code || null,
      country: body.address?.country || null,
      address_type: body.address?.address_type || null,
      // Personal info
      date_of_birth: body.personal_info?.date_of_birth || null,
      gender: body.personal_info?.gender || null,
      marital_status: body.personal_info?.marital_status || null,
      nationality: body.personal_info?.nationality || null,
      languages: body.personal_info?.languages || [],
      // Employment
      employer_name: body.employment?.employer_name || null,
      job_title: body.employment?.job_title || null,
      department: body.employment?.department || null,
      work_phone: body.employment?.work_phone || null,
      work_email: body.employment?.work_email || null,
      employment_start_date: body.employment?.start_date || null,
      employment_end_date: body.employment?.end_date || null,
      employment_status: body.employment?.employment_status || null,
      // Family/Spouse
      spouse_name: body.family_spouse?.spouse_name || null,
      spouse_email: body.family_spouse?.spouse_email || null,
      spouse_phone: body.family_spouse?.spouse_phone || null,
      children: body.family_spouse?.children || null,
      dependents: body.family_spouse?.dependents || null,
      family_notes: body.family_spouse?.family_notes || null,
      // Financial info
      annual_income: body.financial_info?.annual_income || null,
      income_range: body.financial_info?.income_range || null,
      payment_method: body.financial_info?.payment_method || null,
      billing_address_same: body.financial_info?.billing_address_same || false,
      financial_notes: body.financial_info?.financial_notes || null,
      // Emergency contact
      emergency_name: body.emergency_contact?.emergency_name || null,
      emergency_relationship: body.emergency_contact?.emergency_relationship || null,
      emergency_phone: body.emergency_contact?.emergency_phone || null,
      emergency_email: body.emergency_contact?.emergency_email || null,
      emergency_address: body.emergency_contact?.emergency_address || null,
      // Communication
      preferred_contact_method: body.communication?.preferred_contact_method || null,
      email_opt_in: body.communication?.email_opt_in || false,
      sms_opt_in: body.communication?.sms_opt_in || false,
      mail_opt_in: body.communication?.mail_opt_in || false,
      do_not_contact: body.communication?.do_not_contact || false,
      communication_notes: body.communication?.communication_notes || null,
      // Social media
      linkedin_url: body.social_media?.linkedin || null,
      facebook_url: body.social_media?.facebook || null,
      twitter_url: body.social_media?.twitter || null,
      instagram_url: body.social_media?.instagram || null,
      website_url: body.social_media?.website || null,
    }

    const { data, error } = await adminSupabase
      .from('core_contacts')
      .insert([contactData])
      .select()
      .single()

    if (error) {
      logger.error('Error creating contact:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    return createSuccessResponse({ contact: data  }, 201)
  } catch (error: any) {
    logger.error('Unexpected error in POST /api/v1/contacts:', error)
    throw ApiErrors.INTERNAL_ERROR()
  }
  })
)

