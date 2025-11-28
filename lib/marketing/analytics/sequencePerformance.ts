/**
 * Sequence Performance Analytics
 * 
 * Deterministic analytics for sequence performance
 * NO LLM - Pure statistical analysis
 */

import { adminSupabase } from '@/lib/supabaseClient'

export interface SequencePerformanceMetrics {
  sequenceId: string
  sequenceName: string
  totalExecutions: number
  activeExecutions: number
  completedExecutions: number
  averageCompletionRate: number
  averageOpenRate: number
  averageClickRate: number
  averageReplyRate: number
  averageConversionRate: number
  averageDurationDays: number
  topPerformingSteps: Array<{
    stepNumber: number
    channel: string
    openRate: number
    clickRate: number
    replyRate: number
  }>
}

/**
 * Get sequence performance metrics
 */
export async function getSequencePerformance(sequenceId: string): Promise<SequencePerformanceMetrics | null> {
  try {
    // Get sequence
    const { data: sequence } = await adminSupabase
      .from('sales_outreach_sequences')
      .select('sequence_name')
      .eq('sequence_id', sequenceId)
      .single()

    if (!sequence) {
      return null
    }

    // Get all executions
    const { data: executions } = await adminSupabase
      .from('sales_outreach_executions')
      .select('*')
      .eq('sequence_id', sequenceId)

    if (!executions || executions.length === 0) {
      return {
        sequenceId,
        sequenceName: sequence.sequence_name,
        totalExecutions: 0,
        activeExecutions: 0,
        completedExecutions: 0,
        averageCompletionRate: 0,
        averageOpenRate: 0,
        averageClickRate: 0,
        averageReplyRate: 0,
        averageConversionRate: 0,
        averageDurationDays: 0,
        topPerformingSteps: []
      }
    }

    // Calculate metrics
    const totalExecutions = executions.length
    const activeExecutions = executions.filter(e => e.execution_status === 'active').length
    const completedExecutions = executions.filter(e => e.execution_status === 'completed').length

    // Average completion rate
    const completionRates = executions
      .filter(e => e.total_steps > 0)
      .map(e => (e.steps_completed / e.total_steps) * 100)
    const averageCompletionRate = completionRates.length > 0
      ? completionRates.reduce((a, b) => a + b, 0) / completionRates.length
      : 0

    // Average open rate
    const openRates = executions
      .filter(e => e.open_rate !== null)
      .map(e => e.open_rate || 0)
    const averageOpenRate = openRates.length > 0
      ? openRates.reduce((a, b) => a + b, 0) / openRates.length
      : 0

    // Average click rate
    const clickRates = executions
      .filter(e => e.click_rate !== null)
      .map(e => e.click_rate || 0)
    const averageClickRate = clickRates.length > 0
      ? clickRates.reduce((a, b) => a + b, 0) / clickRates.length
      : 0

    // Average reply rate
    const replyRates = executions
      .filter(e => e.reply_rate !== null)
      .map(e => e.reply_rate || 0)
    const averageReplyRate = replyRates.length > 0
      ? replyRates.reduce((a, b) => a + b, 0) / replyRates.length
      : 0

    // Average conversion rate
    const conversionRates = executions
      .filter(e => e.conversion_rate !== null)
      .map(e => e.conversion_rate || 0)
    const averageConversionRate = conversionRates.length > 0
      ? conversionRates.reduce((a, b) => a + b, 0) / conversionRates.length
      : 0

    // Average duration
    const durations = executions
      .filter(e => e.completed_at && e.started_at)
      .map(e => {
        const start = new Date(e.started_at)
        const end = new Date(e.completed_at)
        return (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24) // Days
      })
    const averageDurationDays = durations.length > 0
      ? durations.reduce((a, b) => a + b, 0) / durations.length
      : 0

    // Top performing steps (would need step-level tracking)
    const topPerformingSteps: Array<{
      stepNumber: number
      channel: string
      openRate: number
      clickRate: number
      replyRate: number
    }> = []

    return {
      sequenceId,
      sequenceName: sequence.sequence_name,
      totalExecutions,
      activeExecutions,
      completedExecutions,
      averageCompletionRate: Math.round(averageCompletionRate * 100) / 100,
      averageOpenRate: Math.round(averageOpenRate * 100) / 100,
      averageClickRate: Math.round(averageClickRate * 100) / 100,
      averageReplyRate: Math.round(averageReplyRate * 100) / 100,
      averageConversionRate: Math.round(averageConversionRate * 100) / 100,
      averageDurationDays: Math.round(averageDurationDays * 100) / 100,
      topPerformingSteps
    }
  } catch (error) {
    console.error('[Sequence Analytics] Error getting performance:', error)
    return null
  }
}

/**
 * Get campaign performance metrics
 */
export async function getCampaignPerformance(campaignId: string, channel: 'email' | 'sms' | 'whatsapp'): Promise<any> {
  try {
    let tableName: string
    switch (channel) {
      case 'email':
        tableName = 'marketing_email_campaigns'
        break
      case 'sms':
        tableName = 'marketing_sms_campaigns'
        break
      case 'whatsapp':
        tableName = 'marketing_whatsapp_campaigns'
        break
      default:
        throw new Error(`Invalid channel: ${channel}`)
    }

    const { data: campaign } = await adminSupabase
      .from(tableName)
      .select('*')
      .eq('campaign_id', campaignId)
      .single()

    if (!campaign) {
      return null
    }

    return {
      campaignId,
      campaignName: campaign.campaign_name,
      totalRecipients: campaign.total_recipients || 0,
      delivered: campaign.delivered_count || 0,
      opened: campaign.opened_count || 0,
      clicked: campaign.clicked_count || 0,
      replied: campaign.replied_count || 0,
      bounced: campaign.bounced_count || 0,
      unsubscribed: campaign.unsubscribed_count || 0,
      openRate: campaign.open_rate || 0,
      clickRate: campaign.click_rate || 0,
      deliveryRate: campaign.delivery_rate || 0
    }
  } catch (error) {
    console.error('[Campaign Analytics] Error getting performance:', error)
    return null
  }
}

/**
 * Get all sequences performance summary
 */
export async function getAllSequencesPerformance(): Promise<SequencePerformanceMetrics[]> {
  try {
    const { data: sequences } = await adminSupabase
      .from('sales_outreach_sequences')
      .select('sequence_id, sequence_name')
      .eq('is_active', true)

    if (!sequences) {
      return []
    }

    const performances = await Promise.all(
      sequences.map(seq => getSequencePerformance(seq.sequence_id))
    )

    return performances.filter(p => p !== null) as SequencePerformanceMetrics[]
  } catch (error) {
    console.error('[Sequence Analytics] Error getting all performances:', error)
    return []
  }
}

