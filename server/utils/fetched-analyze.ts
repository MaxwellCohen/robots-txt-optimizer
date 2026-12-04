import type { FetchResult } from '@robots-txt-optimizer/core'
import { diagnoseFetch, validateFetchResult } from '@robots-txt-optimizer/core/fetch'
import { buildAnalyzeResponse, type AnalyzeRequestOptions } from './analyze-response'

/** Shared JSON shape for GET /api/robots/analyze after a robots.txt fetch. */
export function buildFetchedAnalyzePayload(
  fetched: FetchResult,
  requestedUrl: string,
  options: AnalyzeRequestOptions = {}
) {
  const validated = validateFetchResult(fetched)
  const fetchInfo = {
    finalUrl: fetched.finalUrl,
    status: fetched.status,
    contentType: fetched.contentType,
    source: fetched.source,
    redirected: fetched.redirected,
    bytes: fetched.bytes,
    hasBom: fetched.hasBom
  }

  return {
    url: fetched.finalUrl,
    fetch: fetchInfo,
    diagnostics: diagnoseFetch(fetched, requestedUrl),
    analysis: validated
      ? buildAnalyzeResponse(validated.text, options)
      : null
  }
}
