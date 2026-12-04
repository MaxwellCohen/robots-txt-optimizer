import { describe, expect, it } from 'vitest'
import { analyzeRobotsTxt } from './index'
import { formatAnalysisReport } from './format-report'

const sample = `User-agent: *
Disallow: /admin
Disallow: /admin

User-agent: GPTBot
Disallow: /

Sitemap: https://example.com/sitemap.xml
`

describe('formatAnalysisReport', () => {
  it('includes validation, crawlers, directives, paths, and suggestions', () => {
    const analysis = analyzeRobotsTxt(sample)
    const report = formatAnalysisReport(analysis, {
      source: 'https://example.com/robots.txt',
      diagnostics: [{ severity: 'ok', title: 'HTTP 200', detail: 'OK' }]
    })

    expect(report).toContain('# robots.txt analysis')
    expect(report).toContain('Source: https://example.com/robots.txt')
    expect(report).toContain('## Validation')
    expect(report).toContain('## Fetch diagnostics')
    expect(report).toContain('HTTP 200')
    expect(report).toContain('## Search & AI crawlers')
    expect(report).toContain('GPTBot')
    expect(report).toContain('## Directive summary')
    expect(report).toContain('## Path simulation')
    expect(report).toContain('## Optimization suggestions')
    expect(report).toContain('duplicate')
    expect(report).toContain('## Optimized robots.txt')
    expect(report).toContain('```robots.txt')
  })

  it('omits the optimized section when includeOptimized is false', () => {
    const analysis = analyzeRobotsTxt(sample)
    const report = formatAnalysisReport(analysis, { includeOptimized: false })
    expect(report).not.toContain('## Optimized robots.txt')
  })

  it('handles a clean empty file', () => {
    const report = formatAnalysisReport(analyzeRobotsTxt(''))
    expect(report).toContain('Validation: **passed**')
    expect(report).toContain('_No optimizations suggested._')
  })
})
