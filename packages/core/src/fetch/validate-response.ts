import type { FetchResult } from '../types'
import { looksLikeHtml, looksLikeJsonDocument } from './diagnose'

export function isTextResponse(contentType: string | null): boolean {
  if (!contentType) {
    return false
  }
  const type = contentType.split(';')[0]?.trim().toLowerCase() ?? ''
  return type === 'text/plain' || type.startsWith('text/')
}

export function isSuccessfulRobotsFetch(status: number, contentType: string | null): boolean {
  return status >= 200 && status < 300 && isTextResponse(contentType)
}

/**
 * Returns a result suitable for analysis, or null when the response cannot be treated as robots.txt.
 * HTTP 404 is mapped to an empty file (crawlers assume no restrictions). Non-HTML 2xx bodies are
 * accepted even when servers omit or mislabel Content-Type, unless the body is a JSON document.
 */
export function validateFetchResult(result: FetchResult): FetchResult | null {
  if (result.status === 429 || result.status >= 500) {
    return null
  }

  if (result.status >= 400 && result.status < 500) {
    return { ...result, text: '' }
  }

  if (result.status < 200 || result.status >= 300) {
    return null
  }

  if (looksLikeHtml(result.text) || looksLikeJsonDocument(result.text, result.contentType)) {
    return null
  }

  if (isSuccessfulRobotsFetch(result.status, result.contentType)) {
    return result
  }

  // application/octet-stream, missing Content-Type, mislabeled application/json, etc.
  return result
}
