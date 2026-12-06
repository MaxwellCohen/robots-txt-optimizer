/** Escape user-controlled text for safe use inside a Markdown table cell. */
export function escapeMarkdownTableCell(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\|/g, '\\|')
    .replace(/\r\n|\r|\n/g, '<br>')
}

/**
 * Wrap `code` in a fenced code block whose fence is longer than any run of
 * backticks inside the payload (so ``` inside robots.txt cannot break the fence).
 */
export function fenceMarkdownCodeBlock(code: string, info = ''): string {
  let fence = '```'
  while (code.includes(fence)) {
    fence += '`'
  }
  const infoSuffix = info ? info : ''
  return `${fence}${infoSuffix}\n${code}\n${fence}`
}
