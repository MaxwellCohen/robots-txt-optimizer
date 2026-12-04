import { describe, expect, it } from 'vitest'
import type { FetchResult } from '@robots-txt-optimizer/core'
import { buildFetchedAnalyzePayload } from './fetched-analyze'

const base: FetchResult = {
  text: 'User-agent: *\nDisallow: /admin\n',
  finalUrl: 'https://example.com/robots.txt',
  status: 200,
  contentType: 'text/plain',
  source: 'server'
}

describe('buildFetchedAnalyzePayload', () => {
  it('returns analysis for a successful robots.txt', () => {
    const payload = buildFetchedAnalyzePayload(base, 'https://example.com/robots.txt')
    expect(payload.url).toBe(base.finalUrl)
    expect(payload.analysis).not.toBeNull()
    expect(payload.analysis?.validation.ok).toBe(true)
    expect(payload.fetch).not.toHaveProperty('text')
  })

  it('returns empty-file analysis for HTTP 404', () => {
    const payload = buildFetchedAnalyzePayload(
      { ...base, status: 404, text: 'Not Found' },
      'https://example.com/robots.txt'
    )
    expect(payload.analysis).not.toBeNull()
    expect(payload.diagnostics[0]?.title).toContain('no restrictions')
    // Empty robots.txt: default path simulation allows /
    const root = payload.analysis?.pathSimulation.find(v => v.path === '/' && v.userAgent === 'Googlebot')
    expect(root?.allowed).toBe(true)
  })

  it('returns null analysis for HTTP 503', () => {
    const payload = buildFetchedAnalyzePayload(
      { ...base, status: 503, text: 'down' },
      'https://example.com/robots.txt'
    )
    expect(payload.analysis).toBeNull()
    expect(payload.diagnostics[0]?.severity).toBe('error')
  })
})
