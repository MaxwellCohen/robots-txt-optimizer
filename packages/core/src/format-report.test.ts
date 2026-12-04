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

  it('uses a longer fence when optimized text contains backticks', () => {
    const text = 'User-agent: *\nDisallow: /admin\nDisallow: /admin\n\n# note ```keep```\n'
    const report = formatAnalysisReport(analyzeRobotsTxt(text))
    expect(report).toMatch(/````robots\.txt\n[\s\S]*note ```keep```[\s\S]*\n````/)
  })

  it('escapes HTML and newlines in issue messages', () => {
    const analysis = analyzeRobotsTxt('User-agent: *\nDisallow: /\n')
    // Force a message through diagnostics options that include HTML-like text
    const report = formatAnalysisReport(analysis, {
      diagnostics: [{ severity: 'warning', title: 'A|B', detail: 'line1\n<script>x</script>' }]
    })
    expect(report).toContain('A\\|B')
    expect(report).toContain('line1<br>&lt;script&gt;x&lt;/script&gt;')
  })
})
