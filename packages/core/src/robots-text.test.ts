import { describe, expect, it } from 'vitest'
import { parseRobotsTxt } from './parse'
import {
  normalizeUserAgentForLinter,
  normalizeUserAgentForMatch,
  textForLint,
  userAgentMatches
} from './robots-text'

describe('normalizeUserAgentForLinter', () => {
  it('keeps the catch-all and rewrites separators', () => {
    expect(normalizeUserAgentForLinter('*')).toBe('*')
    expect(normalizeUserAgentForLinter('GPT Bot')).toBe('GPT_Bot')
    expect(normalizeUserAgentForLinter('Google-Extended')).toBe('Google_Extended')
  })
})

describe('normalizeUserAgentForMatch', () => {
  it('lowercases and strips punctuation', () => {
    expect(normalizeUserAgentForMatch('Googlebot')).toBe('googlebot')
    expect(normalizeUserAgentForMatch('ChatGPT-User')).toBe('chatgpt_user')
  })
})

describe('userAgentMatches', () => {
  it('does not treat * as a universal match', () => {
    expect(userAgentMatches('*', 'Googlebot')).toBe(false)
    expect(userAgentMatches('*', '*')).toBe(true)
  })

  it('matches when the request agent contains the rule token', () => {
    expect(userAgentMatches('Googlebot', 'Mozilla/5.0 Googlebot/2.1')).toBe(true)
    expect(userAgentMatches('GPTBot', 'Googlebot')).toBe(false)
  })
})

describe('textForLint', () => {
  it('rewrites user-agent values and comments out unknown directives', () => {
    const doc = parseRobotsTxt('User-agent: GPT Bot\nClean-param: a\nDisallow: /a\n')
    const linted = textForLint(doc)
    expect(linted).toContain('User-agent: GPT_Bot')
    expect(linted).toContain('# Clean-param: a')
    expect(linted).toContain('Disallow: /a')
  })
})
