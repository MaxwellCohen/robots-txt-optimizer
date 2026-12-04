import type { RobotsComparison } from './compare'
import { CRAWLER_CATEGORY_LABELS } from './crawlers-data'
import type { DiffLine } from './diff'
import { escapeMarkdownTableCell, fenceMarkdownCodeBlock } from './markdown-escape'

export interface ComparisonReportOptions {
  beforeLabel?: string
  afterLabel?: string
  beforeSource?: string
  afterSource?: string
  includeDiff?: boolean
}

function mdInlineCode(value: string): string {
  return `\`${value.replace(/`/g, '')}\``
}

function formatDiffLines(lines: readonly DiffLine[]): string {
  return lines.map((line) => {
    if (line.type === 'add') {
      return `+ ${line.text}`
    }
    if (line.type === 'remove') {
      return `- ${line.text}`
    }
    return `  ${line.text}`
  }).join('\n')
}

/** Stakeholder Markdown for a robots.txt comparison. */
export function formatComparisonReport(
  comparison: RobotsComparison,
  options: ComparisonReportOptions = {}
): string {
  const beforeLabel = options.beforeLabel ?? 'Before'
  const afterLabel = options.afterLabel ?? 'After'
  const includeDiff = options.includeDiff ?? true

  const sections: string[][] = [
    [
      '# robots.txt comparison',
      '',
      ...(options.beforeSource || options.afterSource
        ? [
            ...(options.beforeSource ? [`${beforeLabel}: ${options.beforeSource}`] : []),
            ...(options.afterSource ? [`${afterLabel}: ${options.afterSource}`] : []),
            ''
          ]
        : []),
      `${comparison.verdictChanges.length} path verdict change(s) · `
      + `${comparison.crawlerChanges.length} crawler status change(s) · `
      + `checked ${comparison.checkedUserAgents.length} user-agent(s) × ${comparison.checkedPaths.length} path(s)`
    ]
  ]

  if (comparison.crawlerChanges.length) {
    sections.push([
      '## Crawler access changes',
      '',
      `| Crawler | Category | ${beforeLabel} | ${afterLabel} |`,
      '| --- | --- | --- | --- |',
      ...comparison.crawlerChanges.map(change =>
        `| ${mdInlineCode(change.crawler.token)} | ${escapeMarkdownTableCell(CRAWLER_CATEGORY_LABELS[change.crawler.category])} | ${change.before} | ${change.after} |`
      )
    ])
  } else {
    sections.push(['## Crawler access changes', '', '_No crawler status changes._'])
  }

  if (comparison.verdictChanges.length) {
    sections.push([
      '## Path verdict changes',
      '',
      `| User-agent | Path | ${beforeLabel} | ${afterLabel} |`,
      '| --- | --- | --- | --- |',
      ...comparison.verdictChanges.slice(0, 200).map(change =>
        `| ${mdInlineCode(change.userAgent)} | ${mdInlineCode(change.path)} | ${change.before ? 'Allowed' : 'Blocked'} | ${change.after ? 'Allowed' : 'Blocked'} |`
      ),
      ...(comparison.verdictChanges.length > 200
        ? ['', `_Showing the first 200 of ${comparison.verdictChanges.length} changes._`]
        : [])
    ])
  } else {
    sections.push([
      '## Path verdict changes',
      '',
      '_No path verdict changes for the sampled agents and paths._'
    ])
  }

  if (includeDiff) {
    const body = formatDiffLines(comparison.diff)
    sections.push([
      '## Text diff',
      '',
      fenceMarkdownCodeBlock(body || '(identical)', 'diff')
    ])
  }

  return `${sections.map(section => section.join('\n').trimEnd()).filter(Boolean).join('\n\n')}\n`
}
