import { describe, expect, it } from 'vitest'
import { escapeMarkdownTableCell, fenceMarkdownCodeBlock } from './markdown-escape'

describe('escapeMarkdownTableCell', () => {
  it('escapes pipes, HTML, and newlines', () => {
    expect(escapeMarkdownTableCell('a|b\n<script>')).toBe('a\\|b<br>&lt;script&gt;')
    expect(escapeMarkdownTableCell('a & b')).toBe('a &amp; b')
  })
})

describe('fenceMarkdownCodeBlock', () => {
  it('uses a longer fence when the body contains triple backticks', () => {
    const body = 'User-agent: *\n# ```example```\nDisallow: /'
    const fenced = fenceMarkdownCodeBlock(body, 'robots.txt')
    expect(fenced.startsWith('````robots.txt\n')).toBe(true)
    expect(fenced.endsWith('\n````')).toBe(true)
    expect(fenced).toContain(body)
  })

  it('keeps a standard fence for ordinary bodies', () => {
    expect(fenceMarkdownCodeBlock('Disallow: /', 'robots.txt')).toBe('```robots.txt\nDisallow: /\n```')
  })
})
