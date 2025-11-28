/**
 * Multi-LLM Provider Support
 * Supports OpenAI, Anthropic (Claude), and Kimi K2
 */

export type LLMProvider = 'openai' | 'anthropic' | 'kimi' | 'custom'

export interface LLMConfig {
  provider: LLMProvider
  model: string
  apiKey: string
  temperature?: number
  maxTokens?: number
}

export interface LLMResponse {
  text: string
  tokensUsed: number
  cost: number
  confidence?: number
}

/**
 * Call LLM API based on provider
 */
export async function callLLM(
  config: LLMConfig,
  systemPrompt: string,
  userPrompt: string
): Promise<LLMResponse> {
  switch (config.provider) {
    case 'openai':
      return await callOpenAI(config, systemPrompt, userPrompt)
    case 'anthropic':
      return await callAnthropic(config, systemPrompt, userPrompt)
    case 'kimi':
      return await callKimi(config, systemPrompt, userPrompt)
    default:
      throw new Error(`Unsupported LLM provider: ${config.provider}`)
  }
}

/**
 * Call OpenAI API
 */
async function callOpenAI(
  config: LLMConfig,
  systemPrompt: string,
  userPrompt: string
): Promise<LLMResponse> {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${config.apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: config.model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      temperature: config.temperature || 0.7,
      max_tokens: config.maxTokens || 1000,
    }),
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(`OpenAI API error: ${error.error?.message || 'Unknown error'}`)
  }

  const data = await response.json()
  const tokensUsed = data.usage?.total_tokens || 0
  const cost = calculateOpenAICost(config.model, tokensUsed)

  return {
    text: data.choices[0].message.content,
    tokensUsed,
    cost,
  }
}

/**
 * Call Anthropic (Claude) API
 */
async function callAnthropic(
  config: LLMConfig,
  systemPrompt: string,
  userPrompt: string
): Promise<LLMResponse> {
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': config.apiKey,
      'anthropic-version': '2023-06-01',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: config.model,
      system: systemPrompt,
      messages: [
        { role: 'user', content: userPrompt },
      ],
      temperature: config.temperature || 0.7,
      max_tokens: config.maxTokens || 1000,
    }),
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(`Anthropic API error: ${error.error?.message || 'Unknown error'}`)
  }

  const data = await response.json()
  const tokensUsed = (data.usage?.input_tokens || 0) + (data.usage?.output_tokens || 0)
  const cost = calculateAnthropicCost(config.model, tokensUsed)

  return {
    text: data.content[0].text,
    tokensUsed,
    cost,
  }
}

/**
 * Call Kimi K2 API
 */
async function callKimi(
  config: LLMConfig,
  systemPrompt: string,
  userPrompt: string
): Promise<LLMResponse> {
  // Kimi API endpoint (adjust based on actual API)
  const response = await fetch('https://api.moonshot.cn/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${config.apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: config.model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      temperature: config.temperature || 0.7,
      max_tokens: config.maxTokens || 1000,
    }),
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(`Kimi API error: ${error.error?.message || 'Unknown error'}`)
  }

  const data = await response.json()
  const tokensUsed = data.usage?.total_tokens || 0
  const cost = calculateKimiCost(config.model, tokensUsed)

  return {
    text: data.choices[0].message.content,
    tokensUsed,
    cost,
  }
}

/**
 * Calculate OpenAI cost (USD)
 */
function calculateOpenAICost(model: string, tokens: number): number {
  // Pricing per 1K tokens (as of 2025)
  const pricing: Record<string, { input: number; output: number }> = {
    'gpt-4': { input: 0.03, output: 0.06 },
    'gpt-4-turbo': { input: 0.01, output: 0.03 },
    'gpt-3.5-turbo': { input: 0.0005, output: 0.0015 },
  }

  const modelPricing = pricing[model] || pricing['gpt-4']
  // Assume 50/50 input/output split for simplicity
  const cost = (tokens / 1000) * ((modelPricing.input + modelPricing.output) / 2)
  return cost
}

/**
 * Calculate Anthropic cost (USD)
 */
function calculateAnthropicCost(model: string, tokens: number): number {
  // Pricing per 1K tokens (as of 2025)
  const pricing: Record<string, { input: number; output: number }> = {
    'claude-3-opus': { input: 0.015, output: 0.075 },
    'claude-3-sonnet': { input: 0.003, output: 0.015 },
    'claude-3-haiku': { input: 0.00025, output: 0.00125 },
  }

  const modelPricing = pricing[model] || pricing['claude-3-sonnet']
  const cost = (tokens / 1000) * ((modelPricing.input + modelPricing.output) / 2)
  return cost
}

/**
 * Calculate Kimi cost (USD)
 */
function calculateKimiCost(model: string, tokens: number): number {
  // Pricing per 1K tokens (adjust based on actual pricing)
  const pricing: Record<string, { input: number; output: number }> = {
    'moonshot-v1-8k': { input: 0.0012, output: 0.0012 },
    'moonshot-v1-32k': { input: 0.0024, output: 0.0024 },
    'moonshot-v1-128k': { input: 0.006, output: 0.006 },
  }

  const modelPricing = pricing[model] || pricing['moonshot-v1-32k']
  const cost = (tokens / 1000) * ((modelPricing.input + modelPricing.output) / 2)
  return cost
}

/**
 * Decrypt API key from database
 */
export async function decryptAPIKey(encryptedKey: string): Promise<string> {
  // Use the encryption utility
  const { decrypt } = await import('@/lib/encryption')
  return decrypt(encryptedKey)
}

