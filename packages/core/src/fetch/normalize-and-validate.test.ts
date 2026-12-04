import { describe, expect, it } from 'vitest'
import { RobotsUrlError } from './errors'
import { normalizeRobotsUrl } from './normalize-url'
import { looksLikeJsonDocument } from './diagnose'
import { isSuccessfulRobotsFetch, isTextResponse, validateFetchResult } from './validate-response'
import type { FetchResult } from '../types'

describe('normalizeRobotsUrl', () => {
  it('appends /robots.txt to bare domains', () => {
    const url = normalizeRobotsUrl('example.com')
    expect(url.toString()).toBe('https://example.com/robots.txt')
  })

  it('normalizes site roots to /robots.txt', () => {
    const url = normalizeRobotsUrl('https://example.com/')
    expect(url.pathname).toBe('/robots.txt')
    expect(url.search).toBe('')
    expect(url.hash).toBe('')
  })

  it('preserves explicit robots.txt paths', () => {
    const url = normalizeRobotsUrl('https://example.com/custom/robots.txt')
    expect(url.pathname).toBe('/custom/robots.txt')
  })

  it('does not treat names merely ending in robots.txt as robots.txt', () => {
    expect(normalizeRobotsUrl('https://example.com/notrobots.txt').pathname).toBe('/robots.txt')
    expect(normalizeRobotsUrl('https://example.com/a/myrobots.txt?x=1').search).toBe('')
  })

  it('throws for empty input', () => {
    expect(() => normalizeRobotsUrl('')).toThrow(RobotsUrlError)
  })

  it('throws for invalid URLs', () => {
    expect(() => normalizeRobotsUrl('not a url!!!')).toThrow(RobotsUrlError)
  })

  it('throws for unsupported protocols', () => {
    expect(() => normalizeRobotsUrl('ftp://example.com')).toThrow(RobotsUrlError)
  })
})

describe('validateFetchResult', () => {
  const base: FetchResult = {
    text: 'User-agent: *\nDisallow:',
    finalUrl: 'https://example.com/robots.txt',
    status: 200,
    contentType: 'text/plain',
    source: 'client'
  }

  it('treats client errors as an empty robots.txt', () => {
    for (const status of [401, 403, 404]) {
      expect(validateFetchResult({ ...base, status, text: 'nope' })).toEqual({
        ...base,
        status,
        text: ''
      })
    }
  })

  it('rejects rate limits and server errors', () => {
    expect(validateFetchResult({ ...base, status: 429 })).toBeNull()
    expect(validateFetchResult({ ...base, status: 500 })).toBeNull()
  })

  it('accepts mislabeled application/json when the body is plain robots.txt', () => {
    expect(validateFetchResult({ ...base, contentType: 'application/json' })).toEqual({
      ...base,
      contentType: 'application/json'
    })
  })

  it('rejects JSON API error bodies even when Content-Type is text/plain', () => {
    expect(validateFetchResult({
      ...base,
      contentType: 'text/plain',
      text: '{"error":"not found","status":404}'
    })).toBeNull()
  })

  it('rejects JSON API error bodies with application/json', () => {
    expect(validateFetchResult({
      ...base,
      contentType: 'application/json',
      text: '{"message":"Internal Server Error"}'
    })).toBeNull()
  })

  it('accepts 2xx when Content-Type is missing but the body is plain robots.txt', () => {
    expect(validateFetchResult({ ...base, contentType: null })).toEqual({
      ...base,
      contentType: null
    })
  })

  it('accepts 2xx with a non-text Content-Type when the body is not HTML', () => {
    expect(validateFetchResult({
      ...base,
      contentType: 'application/octet-stream'
    })).toEqual({
      ...base,
      contentType: 'application/octet-stream'
    })
  })

  it('rejects HTML error pages even with text/html', () => {
    expect(validateFetchResult({
      ...base,
      contentType: 'text/html',
      text: '<!doctype html><html><head><title>404</title></head></html>'
    })).toBeNull()
  })

  it('accepts successful text responses', () => {
    expect(validateFetchResult(base)).toEqual(base)
  })
})

describe('looksLikeJsonDocument', () => {
  it('detects object and array JSON documents', () => {
    expect(looksLikeJsonDocument('{"error":true}')).toBe(true)
    expect(looksLikeJsonDocument('[{"id":1}]')).toBe(true)
  })

  it('rejects robots.txt and non-JSON text', () => {
    expect(looksLikeJsonDocument('User-agent: *\nDisallow:')).toBe(false)
    expect(looksLikeJsonDocument('{not json')).toBe(false)
    expect(looksLikeJsonDocument('"just a string"')).toBe(false)
  })

  it('does not treat oversized non-json Content-Type bodies as JSON without parsing', () => {
    const huge = `{${'x'.repeat(70_000)}`
    expect(looksLikeJsonDocument(huge, 'text/plain')).toBe(false)
    expect(looksLikeJsonDocument(huge, 'application/json')).toBe(true)
  })
})

describe('isTextResponse', () => {
  it('treats missing content type as not text', () => {
    expect(isTextResponse(null)).toBe(false)
  })

  it('accepts text/plain and text/*', () => {
    expect(isTextResponse('text/plain; charset=utf-8')).toBe(true)
    expect(isTextResponse('text/html')).toBe(true)
  })

  it('rejects non-text types', () => {
    expect(isTextResponse('application/json')).toBe(false)
  })
})

describe('isSuccessfulRobotsFetch', () => {
  it('requires 2xx and text content', () => {
    expect(isSuccessfulRobotsFetch(200, 'text/plain')).toBe(true)
    expect(isSuccessfulRobotsFetch(301, 'text/plain')).toBe(false)
    expect(isSuccessfulRobotsFetch(200, 'application/json')).toBe(false)
  })
})
