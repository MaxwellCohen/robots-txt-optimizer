import { afterEach, describe, expect, it } from 'vitest'
import { enforceRateLimit, resetRateLimitForTests } from './rate-limit'

function eventFor(ip: string) {
  return {
    req: new Request('https://example.com/api/robots/fetch', {
      headers: { 'x-forwarded-for': ip }
    })
  }
}

describe('enforceRateLimit', () => {
  afterEach(() => {
    resetRateLimitForTests()
  })

  it('allows requests under the limit', () => {
    const event = eventFor('203.0.113.10')
    for (let i = 0; i < 30; i++) {
      expect(() => enforceRateLimit(event)).not.toThrow()
    }
  })

  it('rejects the 31st request from the same IP', () => {
    const event = eventFor('203.0.113.11')
    for (let i = 0; i < 30; i++) {
      enforceRateLimit(event)
    }
    try {
      enforceRateLimit(event)
      expect.unreachable('expected rate limit error')
    } catch (err) {
      expect(err).toMatchObject({ statusCode: 429 })
    }
  })

  it('tracks IPs independently', () => {
    const a = eventFor('203.0.113.20')
    const b = eventFor('203.0.113.21')
    for (let i = 0; i < 30; i++) {
      enforceRateLimit(a)
    }
    expect(() => enforceRateLimit(b)).not.toThrow()
  })
})
