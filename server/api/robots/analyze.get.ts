import { enforceRateLimit } from '../../utils/rate-limit'
import { createError, defineEventHandler, getQuery } from 'nuxt/server'
import { SimulationLimitError } from '../../utils/analyze-response'
import { buildFetchedAnalyzePayload } from '../../utils/fetched-analyze'
import { queryList } from '../../utils/query-list'
import { toHttpError } from '../../utils/robots-errors'
import { validateUrlQuery } from '../../utils/validate-query'
import { normalizeRobotsUrl } from '@robots-txt-optimizer/core/fetch'
import { secureFetchRobotsTxt } from '@robots-txt-optimizer/core/node'

/**
 * GET /api/robots/analyze?url=example.com[&agents=Googlebot,GPTBot][&paths=/,/blog]
 * Fetches a site's robots.txt and returns the full analysis as JSON.
 */
export default defineEventHandler(async (event) => {
  enforceRateLimit(event)
  const q = getQuery(event)
  const query = { url: validateUrlQuery(q).url, agents: queryList(q.agents), paths: queryList(q.paths) }

  let fetched: Awaited<ReturnType<typeof secureFetchRobotsTxt>>
  try {
    fetched = await secureFetchRobotsTxt(query.url)
  } catch (err) {
    return toHttpError(err)
  }

  const requestedUrl = normalizeRobotsUrl(query.url).toString()
  try {
    return buildFetchedAnalyzePayload(fetched, requestedUrl, {
      userAgents: query.agents,
      paths: query.paths
    })
  } catch (err) {
    if (err instanceof SimulationLimitError) {
      throw createError({ statusCode: 400, message: err.message })
    }
    throw err
  }
})
