/**
 * Tax Calculator Utility
 * Calculates tax based on tenant location and invoice amount
 */

import { adminSupabase } from '@/lib/supabaseClient'

interface TaxCalculation {
  taxRate: number // As decimal (e.g., 0.08 for 8%)
  taxAmount: number
  taxType: 'sales_tax' | 'vat' | 'gst' | 'none'
  taxJurisdiction?: string
}

/**
 * Get tax rate for a tenant based on their location
 */
async function getTaxRate(tenantId: string): Promise<number> {
  try {
    // Get tenant address to determine tax jurisdiction
    const { data: tenant, error } = await adminSupabase
      .from('core_tenants')
      .select('primary_address_id, tenant_addresses(state_province, country_code)')
      .eq('tenant_id', tenantId)
      .is('deleted_at', null)
      .single()

    if (error || !tenant) {
      return 0 // Default to no tax if tenant not found
    }

    // Get address details
    let state = ''
    let country = 'US'

    if (tenant.primary_address_id) {
      const { data: address } = await adminSupabase
        .from('tenant_addresses')
        .select('state_province, country_code')
        .eq('address_id', tenant.primary_address_id)
        .single()

      if (address) {
        state = address.state_province || ''
        country = address.country_code || 'US'
      }
    }

    // US Sales Tax Rates (simplified - in production, use a tax service like Avalara or TaxJar)
    if (country === 'US' || country === '') {
      // Default rates by state (simplified - should use actual tax service)
      const stateTaxRates: Record<string, number> = {
        CA: 0.0725, // California
        NY: 0.08, // New York
        TX: 0.0625, // Texas
        FL: 0.06, // Florida
        IL: 0.0625, // Illinois
        PA: 0.06, // Pennsylvania
        OH: 0.0575, // Ohio
        GA: 0.04, // Georgia
        NC: 0.0475, // North Carolina
        MI: 0.06, // Michigan
      }

      return stateTaxRates[state] || 0.05 // Default 5% if state not found
    }

    // For non-US countries, return 0 (would need VAT/GST calculation)
    // In production, integrate with tax service for international tax calculation
    return 0
  } catch (error) {
    console.error('Error getting tax rate:', error)
    return 0
  }
}

/**
 * Calculate tax for an invoice
 */
export async function calculateTax(
  tenantId: string,
  subtotal: number,
  taxExempt: boolean = false
): Promise<TaxCalculation> {
  if (taxExempt || subtotal <= 0) {
    return {
      taxRate: 0,
      taxAmount: 0,
      taxType: 'none',
    }
  }

  try {
    const taxRate = await getTaxRate(tenantId)

    if (taxRate <= 0) {
      return {
        taxRate: 0,
        taxAmount: 0,
        taxType: 'none',
      }
    }

    const taxAmount = Math.round(subtotal * taxRate * 100) / 100 // Round to 2 decimal places

    // Determine tax type based on location
    const { data: tenant } = await adminSupabase
      .from('core_tenants')
      .select('tenant_addresses(country_code)')
      .eq('tenant_id', tenantId)
      .single()

    const country = tenant?.tenant_addresses?.country_code || 'US'
    let taxType: 'sales_tax' | 'vat' | 'gst' | 'none' = 'sales_tax'

    if (['GB', 'DE', 'FR', 'IT', 'ES'].includes(country)) {
      taxType = 'vat'
    } else if (['AU', 'NZ', 'SG', 'IN'].includes(country)) {
      taxType = 'gst'
    }

    return {
      taxRate,
      taxAmount,
      taxType,
      taxJurisdiction: country === 'US' ? 'US' : country,
    }
  } catch (error) {
    console.error('Error calculating tax:', error)
    return {
      taxRate: 0,
      taxAmount: 0,
      taxType: 'none',
    }
  }
}

