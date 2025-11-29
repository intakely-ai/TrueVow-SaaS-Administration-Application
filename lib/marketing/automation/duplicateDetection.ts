/**
 * Duplicate Detection Engine
 * 
 * Detects and manages duplicate leads
 */

import { adminSupabase } from '@/lib/supabaseClient'

export interface DuplicateMatch {
  leadId: string
  matchConfidence: number
  matchFactors: {
    email?: number
    phone?: number
    name?: number
    firm?: number
  }
}

export interface DuplicateGroup {
  groupId: string
  leads: DuplicateMatch[]
  masterLeadId?: string
  resolutionStatus: 'pending' | 'merged' | 'not_duplicate' | 'ignored'
}

/**
 * Detect duplicates for a lead
 */
export async function detectDuplicates(leadId: string): Promise<DuplicateMatch[]> {
  try {
    // Get lead data
    const { data: lead, error: leadError } = await adminSupabase
      .from('sales_leads')
      .select('*')
      .eq('lead_id', leadId)
      .single()

    if (leadError || !lead) {
      throw new Error(`Lead not found: ${leadId}`)
    }

    const matches: DuplicateMatch[] = []

    // Search by email
    if (lead.email) {
      const emailMatches = await findMatchesByEmail(lead.email, leadId)
      matches.push(...emailMatches)
    }

    // Search by phone
    if (lead.phone) {
      const phoneMatches = await findMatchesByPhone(lead.phone, leadId)
      matches.push(...phoneMatches)
    }

    // Search by name + firm
    if (lead.contact_name && lead.firm_name) {
      const nameMatches = await findMatchesByNameAndFirm(lead.contact_name, lead.firm_name, leadId)
      matches.push(...nameMatches)
    }

    // Remove duplicates and calculate confidence
    const uniqueMatches = deduplicateMatches(matches)
    const scoredMatches = await scoreMatches(lead, uniqueMatches)

    // Save duplicate records
    await saveDuplicateRecords(leadId, scoredMatches)

    return scoredMatches
  } catch (error: any) {
    console.error('[Duplicate Detection] Error detecting duplicates:', error)
    throw error
  }
}

/**
 * Find matches by email
 */
async function findMatchesByEmail(email: string, excludeLeadId: string): Promise<DuplicateMatch[]> {
  const { data: leads, error } = await adminSupabase
    .from('sales_leads')
    .select('lead_id, email')
    .eq('email', email.toLowerCase())
    .neq('lead_id', excludeLeadId)

  if (error || !leads) {
    return []
  }

  return leads.map(lead => ({
    leadId: lead.lead_id,
    matchConfidence: 100, // Exact email match = 100%
    matchFactors: {
      email: 100
    }
  }))
}

/**
 * Find matches by phone
 */
async function findMatchesByPhone(phone: string, excludeLeadId: string): Promise<DuplicateMatch[]> {
  // Normalize phone number (remove formatting)
  const normalizedPhone = phone.replace(/\D/g, '')

  const { data: leads, error } = await adminSupabase
    .from('sales_leads')
    .select('lead_id, phone')
    .neq('lead_id', excludeLeadId)

  if (error || !leads) {
    return []
  }

  const matches: DuplicateMatch[] = []

  for (const lead of leads) {
    if (lead.phone) {
      const leadPhoneNormalized = lead.phone.replace(/\D/g, '')
      if (leadPhoneNormalized === normalizedPhone) {
        matches.push({
          leadId: lead.lead_id,
          matchConfidence: 95, // Phone match = 95% (slightly lower than email)
          matchFactors: {
            phone: 95
          }
        })
      }
    }
  }

  return matches
}

/**
 * Find matches by name and firm
 */
async function findMatchesByNameAndFirm(
  name: string,
  firm: string,
  excludeLeadId: string
): Promise<DuplicateMatch[]> {
  const { data: leads, error } = await adminSupabase
    .from('sales_leads')
    .select('lead_id, contact_name, firm_name')
    .neq('lead_id', excludeLeadId)

  if (error || !leads) {
    return []
  }

  const matches: DuplicateMatch[] = []
  const nameLower = name.toLowerCase()
  const firmLower = firm.toLowerCase()

  for (const lead of leads) {
    let nameScore = 0
    let firmScore = 0

    // Check name similarity
    if (lead.contact_name) {
      const leadNameLower = lead.contact_name.toLowerCase()
      if (leadNameLower === nameLower) {
        nameScore = 100
      } else if (leadNameLower.includes(nameLower) || nameLower.includes(leadNameLower)) {
        nameScore = 80
      } else {
        // Simple similarity check
        const similarity = calculateSimilarity(nameLower, leadNameLower)
        nameScore = similarity * 100
      }
    }

    // Check firm similarity
    if (lead.firm_name) {
      const leadFirmLower = lead.firm_name.toLowerCase()
      if (leadFirmLower === firmLower) {
        firmScore = 100
      } else if (leadFirmLower.includes(firmLower) || firmLower.includes(leadFirmLower)) {
        firmScore = 80
      } else {
        const similarity = calculateSimilarity(firmLower, leadFirmLower)
        firmScore = similarity * 100
      }
    }

    // If both name and firm match, it's likely a duplicate
    if (nameScore >= 80 && firmScore >= 80) {
      const confidence = Math.round((nameScore * 0.5) + (firmScore * 0.5))
      matches.push({
        leadId: lead.lead_id,
        matchConfidence: confidence,
        matchFactors: {
          name: nameScore,
          firm: firmScore
        }
      })
    }
  }

  return matches
}

/**
 * Calculate string similarity (simple Levenshtein-like)
 */
function calculateSimilarity(str1: string, str2: string): number {
  const longer = str1.length > str2.length ? str1 : str2
  const shorter = str1.length > str2.length ? str2 : str1

  if (longer.length === 0) {
    return 1.0
  }

  const distance = levenshteinDistance(longer, shorter)
  return (longer.length - distance) / longer.length
}

/**
 * Calculate Levenshtein distance
 */
function levenshteinDistance(str1: string, str2: string): number {
  const matrix: number[][] = []

  for (let i = 0; i <= str2.length; i++) {
    matrix[i] = [i]
  }

  for (let j = 0; j <= str1.length; j++) {
    matrix[0][j] = j
  }

  for (let i = 1; i <= str2.length; i++) {
    for (let j = 1; j <= str1.length; j++) {
      if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1]
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        )
      }
    }
  }

  return matrix[str2.length][str1.length]
}

/**
 * Deduplicate matches
 */
function deduplicateMatches(matches: DuplicateMatch[]): DuplicateMatch[] {
  const seen = new Set<string>()
  const unique: DuplicateMatch[] = []

  for (const match of matches) {
    if (!seen.has(match.leadId)) {
      seen.add(match.leadId)
      unique.push(match)
    }
  }

  return unique
}

/**
 * Score matches and calculate final confidence
 */
async function scoreMatches(lead: any, matches: DuplicateMatch[]): Promise<DuplicateMatch[]> {
  return matches.map(match => {
    // Calculate weighted match score
    const emailWeight = match.matchFactors.email ? 0.4 : 0
    const phoneWeight = match.matchFactors.phone ? 0.3 : 0
    const nameWeight = match.matchFactors.name ? 0.2 : 0
    const firmWeight = match.matchFactors.firm ? 0.1 : 0

    const totalWeight = emailWeight + phoneWeight + nameWeight + firmWeight
    if (totalWeight === 0) {
      return match
    }

    const weightedScore = (
      (match.matchFactors.email || 0) * emailWeight +
      (match.matchFactors.phone || 0) * phoneWeight +
      (match.matchFactors.name || 0) * nameWeight +
      (match.matchFactors.firm || 0) * firmWeight
    ) / totalWeight

    return {
      ...match,
      matchConfidence: Math.round(weightedScore)
    }
  })
}

/**
 * Save duplicate records to database
 */
async function saveDuplicateRecords(leadId: string, matches: DuplicateMatch[]): Promise<void> {
  if (matches.length === 0) {
    return
  }

  // Generate or get duplicate group ID
  const groupId = await getOrCreateDuplicateGroup(leadId, matches)

  // Save each duplicate record
  for (const match of matches) {
    if (match.matchConfidence >= 70) { // Only save high-confidence matches
      await adminSupabase
        .from('sales_lead_duplicates')
        .upsert({
          duplicate_group_id: groupId,
          lead_id: match.leadId,
          match_confidence: match.matchConfidence,
          match_factors: match.matchFactors,
          resolution_status: 'pending',
          detection_method: 'automated'
        }, {
          onConflict: 'lead_id'
        })
    }
  }
}

/**
 * Get or create duplicate group
 */
async function getOrCreateDuplicateGroup(leadId: string, matches: DuplicateMatch[]): Promise<string> {
  // Check if lead already has a duplicate group
  const { data: existing } = await adminSupabase
    .from('sales_lead_duplicates')
    .select('duplicate_group_id')
    .eq('lead_id', leadId)
    .limit(1)
    .single()

  if (existing) {
    return existing.duplicate_group_id
  }

  // Create new group
  const groupId = crypto.randomUUID()

  // Create record for the original lead
  await adminSupabase
    .from('sales_lead_duplicates')
    .insert({
      duplicate_group_id: groupId,
      lead_id: leadId,
      match_confidence: 100,
      match_factors: {},
      resolution_status: 'pending',
      detection_method: 'automated'
    })

  return groupId
}

/**
 * Merge duplicate leads
 */
export async function mergeDuplicates(
  masterLeadId: string,
  duplicateLeadIds: string[],
  mergeStrategy: 'master_wins' | 'merge_all' | 'custom' = 'master_wins'
): Promise<void> {
  try {
    // Get duplicate group
    const { data: duplicates } = await adminSupabase
      .from('sales_lead_duplicates')
      .select('duplicate_group_id')
      .eq('lead_id', masterLeadId)
      .single()

    if (!duplicates) {
      throw new Error('Duplicate group not found')
    }

    const groupId = duplicates.duplicate_group_id

    // Get data from duplicate leads to merge
    const { data: duplicateLeads } = await adminSupabase
      .from('sales_leads')
      .select('*')
      .in('lead_id', duplicateLeadIds)

    if (!duplicateLeads || duplicateLeads.length === 0) {
      throw new Error('Duplicate leads not found')
    }

    // Merge data based on strategy
    const mergedData = await mergeLeadData(masterLeadId, duplicateLeads, mergeStrategy)

    // Update master lead with merged data
    await adminSupabase
      .from('sales_leads')
      .update(mergedData)
      .eq('lead_id', masterLeadId)

    // Mark duplicates as merged
    await adminSupabase
      .from('sales_lead_duplicates')
      .update({
        resolution_status: 'merged',
        master_lead_id: masterLeadId,
        resolved_at: new Date().toISOString()
      })
      .in('lead_id', duplicateLeadIds)

    // Create merge history record
    await adminSupabase
      .from('sales_lead_duplicate_merges')
      .insert({
        duplicate_group_id: groupId,
        master_lead_id: masterLeadId,
        merged_lead_ids: duplicateLeadIds,
        merged_data: mergedData,
        merge_strategy: mergeStrategy,
        merged_by: 'system' // Would be actual user ID in production
      })

    // Delete or archive duplicate leads (soft delete)
    // For now, just mark them as merged
  } catch (error: any) {
    console.error('[Duplicate Detection] Error merging duplicates:', error)
    throw error
  }
}

/**
 * Merge lead data
 */
async function mergeLeadData(
  masterLeadId: string,
  duplicateLeads: any[],
  strategy: string
): Promise<Record<string, any>> {
  const merged: Record<string, any> = {}

  for (const duplicate of duplicateLeads) {
    for (const [key, value] of Object.entries(duplicate)) {
      if (key === 'lead_id' || key === 'created_at' || key === 'updated_at') {
        continue
      }

      if (strategy === 'master_wins') {
        // Keep master's data, only fill in missing fields
        if (!merged[key] && value) {
          merged[key] = value
        }
      } else if (strategy === 'merge_all') {
        // Merge all non-null values
        if (value && (!merged[key] || merged[key] === null)) {
          merged[key] = value
        }
      }
    }
  }

  return merged
}

