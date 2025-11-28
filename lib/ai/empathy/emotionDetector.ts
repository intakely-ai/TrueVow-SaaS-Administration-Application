/**
 * Emotion Detection for AI Customer Service
 * Analyzes customer messages to detect emotions and sentiment
 */

export type Emotion = 'frustrated' | 'angry' | 'confused' | 'neutral' | 'happy' | 'sad' | 'anxious'

export interface EmotionAnalysis {
  emotion: Emotion
  confidence: number
  sentimentScore: number // -1.0 to 1.0
  urgencyScore: number // 0.0 to 1.0
  keywords: string[]
}

// Emotion indicators (keywords and patterns)
const emotionIndicators: Record<Emotion, { keywords: string[]; patterns: RegExp[] }> = {
  frustrated: {
    keywords: ['frustrated', 'frustrating', 'annoyed', 'fed up', 'tired of', 'disappointed'],
    patterns: [/why (can't|can not|won't)/i, /this is (ridiculous|unacceptable)/i, /i've been (waiting|trying)/i],
  },
  angry: {
    keywords: ['angry', 'mad', 'outraged', 'furious', 'livid', 'terrible', 'awful', 'horrible'],
    patterns: [/this is (unacceptable|ridiculous|terrible)/i, /i (demand|want|need) (a|an) (refund|immediate)/i],
  },
  confused: {
    keywords: ['confused', 'unclear', "don't understand", "don't know", 'how does', 'what is', 'why'],
    patterns: [/how (does|do|can)/i, /what (is|are|does)/i, /i (don't|do not) (understand|know)/i],
  },
  neutral: {
    keywords: ['ok', 'okay', 'sure', 'thanks', 'thank you'],
    patterns: [],
  },
  happy: {
    keywords: ['great', 'excellent', 'wonderful', 'thank you', 'thanks', 'appreciate'],
    patterns: [],
  },
  sad: {
    keywords: ['disappointed', 'sad', 'unhappy', 'upset'],
    patterns: [],
  },
  anxious: {
    keywords: ['worried', 'concerned', 'anxious', 'nervous', 'urgent', 'asap', 'immediately'],
    patterns: [/asap/i, /urgent/i, /immediately/i, /right away/i],
  },
}

export function detectEmotion(message: string): EmotionAnalysis {
  const lowerMessage = message.toLowerCase()
  const emotionScores: Record<Emotion, number> = {
    frustrated: 0,
    angry: 0,
    confused: 0,
    neutral: 0,
    happy: 0,
    sad: 0,
    anxious: 0,
  }

  const foundKeywords: string[] = []

  // Check keywords
  for (const [emotion, indicators] of Object.entries(emotionIndicators)) {
    for (const keyword of indicators.keywords) {
      if (lowerMessage.includes(keyword)) {
        emotionScores[emotion as Emotion] += 1
        foundKeywords.push(keyword)
      }
    }

    // Check patterns
    for (const pattern of indicators.patterns) {
      if (pattern.test(message)) {
        emotionScores[emotion as Emotion] += 2
      }
    }
  }

  // Calculate sentiment score
  const positiveEmotions = emotionScores.happy
  const negativeEmotions = emotionScores.angry + emotionScores.frustrated + emotionScores.sad
  const sentimentScore = Math.max(-1, Math.min(1, (positiveEmotions - negativeEmotions) / 10))

  // Calculate urgency score
  const urgencyScore = Math.min(1, (emotionScores.anxious + emotionScores.angry) / 5)

  // Determine dominant emotion
  let dominantEmotion: Emotion = 'neutral'
  let maxScore = 0
  for (const [emotion, score] of Object.entries(emotionScores)) {
    if (score > maxScore) {
      maxScore = score
      dominantEmotion = emotion as Emotion
    }
  }

  // If no strong emotion detected, default to neutral
  if (maxScore === 0) {
    dominantEmotion = 'neutral'
  }

  return {
    emotion: dominantEmotion,
    confidence: Math.min(1, maxScore / 5),
    sentimentScore,
    urgencyScore,
    keywords: foundKeywords,
  }
}

export function shouldEscalate(analysis: EmotionAnalysis, aiResponseCount: number): boolean {
  // Escalate if:
  // 1. High frustration/anger
  if (analysis.emotion === 'angry' && analysis.confidence > 0.7) return true
  if (analysis.emotion === 'frustrated' && analysis.confidence > 0.8) return true

  // 2. Very negative sentiment
  if (analysis.sentimentScore < -0.7) return true

  // 3. Too many AI responses without resolution
  if (aiResponseCount >= 5) return true

  // 4. High urgency
  if (analysis.urgencyScore > 0.8) return true

  return false
}

