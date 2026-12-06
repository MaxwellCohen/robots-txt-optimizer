import { describe, expect, it } from 'vitest'
import { compareRobotsTxt } from './compare'
import { formatComparisonReport } from './format-comparison'

describe('formatComparisonReport', () => {
  it('summarizes crawler and path changes with a text diff', () => {
    const comparison = compareRobotsTxt(
      'User-agent: *\nDisallow: /a\n',
      'User-agent: *\nDisallow: /b\nUser-agent: GPTBot\nDisallow: /\n'
    )
    const report = formatComparisonReport(comparison, {
      beforeSource: 'staging.example.com',
      afterSource: 'example.com'
    })

    expect(report).toContain('# robots.txt comparison')
    expect(report).toContain('Before: staging.example.com')
    expect(report).toContain('## Crawler access changes')
    expect(report).toContain('## Path verdict changes')
    expect(report).toContain('## Text diff')
    expect(report).toContain('```diff')
    expect(report).toMatch(/[+-] /)
  })

  it('reports when nothing changed', () => {
    const text = 'User-agent: *\nDisallow: /admin\n'
    const report = formatComparisonReport(compareRobotsTxt(text, text), { includeDiff: false })
    expect(report).toContain('_No crawler status changes._')
    expect(report).toContain('_No path verdict changes')
    expect(report).not.toContain('## Text diff')
  })
})
