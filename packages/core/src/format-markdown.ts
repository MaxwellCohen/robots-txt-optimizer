import type { DirectiveSummaryRow } from './types'
import { explainOtherDirective, explainPattern } from './explain-pattern'
import { escapeMarkdownTableCell } from './markdown-escape'

function mdCode(value: string): string {
  return `\`${value.replace(/`/g, '\\`')}\``
}

function formatPatternList(
  patterns: string[],
  effect: 'allow' | 'disallow',
  allowPatterns: string[] = []
): string {
  if (patterns.length === 0) {
    return '—'
  }

  return patterns
    .map(pattern => escapeMarkdownTableCell(`${mdCode(pattern)} — ${explainPattern(
      pattern,
      effect,
      effect === 'disallow' ? { allowPatterns } : undefined
    )}`))
    .join('<br>')
}

function formatOtherList(items: DirectiveSummaryRow['other']): string {
  if (items.length === 0) {
    return '—'
  }

  return items
    .map(item => escapeMarkdownTableCell(
      `${mdCode(`${item.name}: ${item.value}`)} — ${explainOtherDirective(item.name, item.value)}`
    ))
    .join('<br>')
}

function formatUserAgents(agents: string[]): string {
  if (agents.length === 0) {
    return '—'
  }

  return agents.map(agent => escapeMarkdownTableCell(mdCode(agent))).join(', ')
}

export function formatDirectiveSummaryMarkdown(rows: DirectiveSummaryRow[]): string {
  if (rows.length === 0) {
    return '## Directive summary\n\n_No user-agent groups found._'
  }

  const lines = [
    '## Directive summary',
    '',
    '| User-agent | Allow | Disallow | Other |',
    '| --- | --- | --- | --- |'
  ]

  for (const row of rows) {
    lines.push([
      '|',
      formatUserAgents(row.userAgents),
      formatPatternList(row.allow, 'allow'),
      formatPatternList(row.disallow, 'disallow', row.allow),
      formatOtherList(row.other),
      '|'
    ].join('|'))
  }

  return lines.join('\n')
}
