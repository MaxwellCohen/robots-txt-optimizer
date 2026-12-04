import { describe, expect, it } from 'vitest'
import { collectCrawlabilityIssues } from './checks'
import { parseRobotsTxt } from './parse'

describe('collectCrawlabilityIssues', () => {
  it('warns when the whole site is blocked', () => {
    const issues = collectCrawlabilityIssues(parseRobotsTxt('User-agent: *\nDisallow: /\n'))
    expect(issues.some(issue => issue.message.includes('entire site'))).toBe(true)
  })

  it('warns when a sitemap is listed on a fully blocked site', () => {
    const issues = collectCrawlabilityIssues(parseRobotsTxt(
      'User-agent: *\nDisallow: /\nSitemap: https://example.com/sitemap.xml\n'
    ))
    expect(issues.some(issue => issue.message.includes('sitemap'))).toBe(true)
  })

  it('warns when Googlebot alone is site-blocked', () => {
    const issues = collectCrawlabilityIssues(parseRobotsTxt(
      'User-agent: *\nDisallow:\n\nUser-agent: Googlebot\nDisallow: /\n'
    ))
    expect(issues.some(issue => issue.message.includes('Googlebot is blocked'))).toBe(true)
  })

  it('warns when CSS/JS paths are disallowed', () => {
    const issues = collectCrawlabilityIssues(parseRobotsTxt(
      'User-agent: *\nDisallow: /_next/\n'
    ))
    expect(issues.some(issue => /CSS\/JavaScript/.test(issue.message))).toBe(true)
  })

  it('suggests replacements for common mistyped crawler tokens', () => {
    const issues = collectCrawlabilityIssues(parseRobotsTxt(
      'User-agent: GPT-Bot\nDisallow: /\n'
    ))
    expect(issues.some(issue => issue.message.includes('did you mean'))).toBe(true)
  })

  it('clarifies Google-Extended when Googlebot is blocked', () => {
    const issues = collectCrawlabilityIssues(parseRobotsTxt(
      'User-agent: Googlebot\nDisallow: /\n\nUser-agent: Google-Extended\nDisallow: /\n'
    ))
    expect(issues.some(issue => issue.message.includes('Google-Extended only controls AI'))).toBe(true)
  })
})
