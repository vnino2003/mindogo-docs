/**
 * Claude, through the official Anthropic SDK. Server-side only: the key is read
 * from the server's environment and never reaches the browser.
 * (Ported from the portfolio's src/server/ai/anthropic.ts.)
 *
 * answer() resolves to one of:
 *   { kind: 'answer', text }   the model answered
 *   { kind: 'declined' }       the model declined the question
 *   { kind: 'busy' }           rate limited or overloaded: worth trying again shortly
 *   { kind: 'unavailable' }    can't be used right now (bad key, timeout, outage)
 */
import Anthropic from '@anthropic-ai/sdk'

export function anthropicProvider(apiKey, model) {
  // One short question, one short answer: fail fast instead of making a reader wait.
  const client = new Anthropic({ apiKey, timeout: 20_000, maxRetries: 1 })

  return {
    name: 'anthropic',
    async answer({ system, question }) {
      try {
        const response = await client.messages.create({
          model,
          // A ceiling on thinking plus the reply. Replies are three sentences; this is the cost cap.
          max_tokens: 1024,
          output_config: { effort: 'low' },
          // The docs prompt is identical on every request, so it can be cached.
          system: [{ type: 'text', text: system, cache_control: { type: 'ephemeral' } }],
          messages: [{ role: 'user', content: question }],
        })

        if (response.stop_reason === 'refusal') return { kind: 'declined' }
        const text = response.content
          .filter((block) => block.type === 'text')
          .map((block) => block.text)
          .join('')
          .trim()
        return text ? { kind: 'answer', text } : { kind: 'unavailable' }
      } catch (error) {
        if (error instanceof Anthropic.AuthenticationError || error instanceof Anthropic.PermissionDeniedError) {
          console.error('[assistant] The AI key was rejected. Check ANTHROPIC_API_KEY.')
          return { kind: 'unavailable' }
        }
        if (error instanceof Anthropic.RateLimitError) return { kind: 'busy' }
        if (error instanceof Anthropic.APIConnectionError) return { kind: 'unavailable' }
        if (error instanceof Anthropic.APIError) {
          // 529 overloaded and 5xx are worth a retry by the reader; the rest are not.
          if (typeof error.status === 'number' && error.status >= 500) return { kind: 'busy' }
          console.error(`[assistant] AI request failed with status ${error.status ?? 'unknown'}.`)
          return { kind: 'unavailable' }
        }
        console.error('[assistant] AI request failed.')
        return { kind: 'unavailable' }
      }
    },
  }
}
