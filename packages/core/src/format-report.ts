import { CRAWLER_CATEGORY_LABELS, type CrawlerCategory } from './crawlers-data'
import { formatDirectiveSummaryMarkdown } from './format-markdown'
import { escapeMarkdownTableCell, fenceMarkdownCodeBlock } from './markdown-escape'
import type { RobotsAnalysis } from './types'

/** Subset of fetch diagnostics suitable for embedding in a Markdown report. */
export interface AnalysisReportDiagnostic {
  severity: string
  title: string
  detail: string
}

export interface AnalysisReportOptions {
  /** Where the robots.txt came from (URL, file path, or label). */
  source?: string
  diagnostics?: AnalysisReportDiagnostic[]
  /** Include the fully optimized file at the end. Default: true when suggestions exist. */
  includeOptimized?: boolean
}

function mdCode(value: string): string {
  return `\`${value.replace(/`/g, '\\`')}\``
}

function formatValidation(analysis: RobotsAnalysis): string[] {
  const { validation } = analysis
  const lines = [
    '## Validation',
    '',
    validation.ok ? '_No syntax errors._' : `_Failed with ${validation.issues.filter(i => i.severity === 'error').length} error(s)._`
  ]
  if (validation.issues.length === 0) {
    return lines
  }
  lines.push('', '| Severity | Line | Message |', '| --- | --- | --- |')
  for (const issue of validation.issues) {
    lines.push(`| ${issue.severity} | ${issue.line ?? '—'} | ${escapeMarkdownTableCell(issue.message)} |`)
  }
  return lines
}

function formatDiagnostics(diagnostics: AnalysisReportDiagnostic[]): string[] {
  if (diagnostics.length === 0) {
    return []
  }
  const lines = ['## Fetch diagnostics', '', '| Severity | Finding | Detail |', '| --- | --- | --- |']
  for (const diagnostic of diagnostics) {
    lines.push(
      `| ${diagnostic.severity} | ${escapeMarkdownTableCell(diagnostic.title)} | ${escapeMarkdownTableCell(diagnostic.detail)} |`
    )
  }
  return lines
}

function formatCrawlers(analysis: RobotsAnalysis): string[] {
  const order: CrawlerCategory[] = ['search', 'ai-training', 'ai-search', 'ai-user']
  const lines = ['## Search & AI crawlers', '']
  for (const category of order) {
    const entries = analysis.crawlerAccess.filter(entry => entry.crawler.category === category)
    if (entries.length === 0) {
      continue
    }
    lines.push(`### ${CRAWLER_CATEGORY_LABELS[category]}`, '', '| Crawler | Status | Notes |', '| --- | --- | --- |')
    for (const entry of entries) {
      const notes = entry.hasSpecificGroup
        ? `Own group (${entry.matchedAgents.join(', ')})${entry.line ? `; line ${entry.line}` : ''}`
        : 'Uses the * group'
      lines.push(`| ${mdCode(entry.crawler.token)} | ${entry.status} | ${escapeMarkdownTableCell(notes)} |`)
    }
    lines.push('')
  }
  return lines
}

function formatPathSimulation(analysis: RobotsAnalysis): string[] {
  const lines = [
    '## Path simulation',
    '',
    '| User-agent | Path | Verdict | Matched rule |',
    '| --- | --- | --- | --- |'
  ]
  if (analysis.pathSimulation.length === 0) {
    lines.push('| — | — | — | _No paths simulated._ |')
    return lines
  }
  for (const verdict of analysis.pathSimulation) {
    const rule = verdict.matchingLine > 0
      ? `Line ${verdict.matchingLine}: ${verdict.matchedRuleType} ${verdict.matchedRule}`
      : verdict.matchedRule
    lines.push(
      `| ${mdCode(verdict.userAgent)} | ${mdCode(verdict.path)} | ${verdict.allowed ? 'Allowed' : 'Blocked'} | ${escapeMarkdownTableCell(String(rule))} |`
    )
  }
  return lines
}

function formatSuggestions(analysis: RobotsAnalysis): string[] {
  const lines = ['## Optimization suggestions', '']
  if (analysis.suggestions.length === 0) {
    lines.push('_No optimizations suggested._')
    return lines
  }
  lines.push('| Type | Lines | Message |', '| --- | --- | --- |')
  for (const suggestion of analysis.suggestions) {
    lines.push(
      `| ${suggestion.type} | ${suggestion.lines.join(', ') || '—'} | ${escapeMarkdownTableCell(suggestion.message)} |`
    )
  }
  return lines
}

/** Full stakeholder-friendly Markdown report for a robots.txt analysis. */
export function formatAnalysisReport(
  analysis: RobotsAnalysis,
  options: AnalysisReportOptions = {}
): string {
  const includeOptimized = options.includeOptimized ?? analysis.suggestions.length > 0
  const sections: string[][] = [
    [
      '# robots.txt analysis',
      '',
      ...(options.source ? [`Source: ${options.source}`, ''] : []),
      `Validation: **${analysis.validation.ok ? 'passed' : 'failed'}** · `
      + `${analysis.suggestions.length} suggestion(s) · `
      + `${analysis.crawlerAccess.filter(e => e.status === 'blocked').length} known crawler(s) blocked at \`/\``
    ],
    formatValidation(analysis)
  ]

  if (options.diagnostics?.length) {
    sections.push(formatDiagnostics(options.diagnostics))
  }

  sections.push(
    formatCrawlers(analysis),
    formatDirectiveSummaryMarkdown(analysis.directiveSummary).split('\n'),
    formatPathSimulation(analysis),
    formatSuggestions(analysis)
  )

  if (includeOptimized && analysis.optimizedText.trim()) {
    sections.push([
      '## Optimized robots.txt',
      '',
      fenceMarkdownCodeBlock(analysis.optimizedText.trimEnd(), 'robots.txt')
    ])
  }

  return `${sections.map(section => section.join('\n').trimEnd()).filter(Boolean).join('\n\n')}\n`
}
