/**
 * Empathetic AI Response Generator
 * Generates empathetic, transparent, and helpful responses
 */

import { EmotionAnalysis, Emotion } from './emotionDetector'

export interface ResponseContext {
  emotion: Emotion
  sentimentScore: number
  urgencyScore: number
  capabilities: string[]
  limitations: string[]
  canHandle: boolean
  shouldEscalate: boolean
  conversationHistory: string[]
  customerName?: string
}

// Empathetic opening phrases based on emotion
const empatheticOpenings: Record<Emotion, string[]> = {
  frustrated: [
    "I understand your frustration",
    "I can see why this is frustrating",
    "I'm sorry to hear about this frustrating situation",
    "I understand this has been frustrating for you",
  ],
  angry: [
    "I'm sorry to hear about this",
    "I understand your concern",
    "I can see why you're upset",
    "I apologize for the inconvenience",
  ],
  confused: [
    "I'd be happy to help clarify",
    "Let me help explain",
    "I understand this can be confusing",
    "I can help you understand",
  ],
  neutral: [
    "I'd be happy to help",
    "Let me assist you with that",
    "I can help you with this",
  ],
  happy: [
    "I'm glad I could help",
    "Happy to assist",
    "Great to hear",
  ],
  sad: [
    "I'm sorry to hear that",
    "I understand this is disappointing",
    "I can help resolve this",
  ],
  anxious: [
    "I understand the urgency",
    "I can help you right away",
    "Let me address this quickly",
  ],
}

// Transparency phrases
const transparencyPhrases = {
  limitation: [
    "I want to be transparent with you",
    "I should let you know",
    "I want to be clear about",
    "I need to be upfront",
  ],
  capability: [
    "I can help you with",
    "I'm able to assist with",
    "I can handle",
  ],
  escalation: [
    "I can prepare a support case for you",
    "I can escalate this to our support team",
    "Let me connect you with a human agent",
    "I'll create a support case so our team can review this",
  ],
}

export function generateEmpatheticResponse(
  context: ResponseContext,
  message: string,
  responseContent: string
): string {
  let response = ''

  // 1. Empathetic opening
  const openings = empatheticOpenings[context.emotion]
  const opening = openings[Math.floor(Math.random() * openings.length)]
  response += `${opening}. `

  // 2. Main response content
  response += responseContent

  // 3. Capability disclosure (if applicable)
  if (context.capabilities.length > 0 && context.canHandle) {
    response += `\n\nI can help you with: ${context.capabilities.join(', ')}.`
  }

  // 4. Limitation disclosure
  if (context.limitations.length > 0) {
    const limitationPhrase = transparencyPhrases.limitation[0]
    response += `\n\n${limitationPhrase}: ${context.limitations.join('. ')}.`
  }

  // 5. Escalation offer (if needed)
  if (context.shouldEscalate || !context.canHandle) {
    const escalationPhrase = transparencyPhrases.escalation[0]
    response += `\n\n${escalationPhrase}. Would you like me to do that?`
  }

  // 6. AI nature disclosure (optional, based on config)
  // This would be added based on configuration

  return response.trim()
}

export function generateCapabilityListResponse(capabilities: Array<{ name: string; limitations: string[] }>): string {
  let response = "Here's what I can help with:\n\n"

  for (const cap of capabilities) {
    response += `**${cap.name}**`
    if (cap.limitations.length > 0) {
      response += `\n- Limitations: ${cap.limitations.join(', ')}`
    }
    response += '\n\n'
  }

  response += "If you need help beyond these capabilities, I can create a support case for you."

  return response
}

export function generateEscalationMessage(reason: string): string {
  const openings = [
    "I understand this situation requires additional attention",
    "I want to make sure you get the best help possible",
    "This is something that needs to be reviewed by our support team",
  ]

  const opening = openings[Math.floor(Math.random() * openings.length)]

  return `${opening}. I'll prepare a support case for you so our team can review this properly. They'll work with you directly to resolve this.`
}

