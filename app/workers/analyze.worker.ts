/// <reference lib="webworker" />
import { analyzeRobotsTxt } from '@robots-txt-optimizer/core'

export interface AnalyzeWorkerRequest {
  id: number
  text: string
}

export type AnalyzeWorkerResponse
  = { id: number, ok: true, analysis: ReturnType<typeof analyzeRobotsTxt> }
    | { id: number, ok: false, error: string }

addEventListener('message', (event: MessageEvent<AnalyzeWorkerRequest>) => {
  const { id, text } = event.data
  try {
    postMessage({ id, ok: true, analysis: analyzeRobotsTxt(text) } satisfies AnalyzeWorkerResponse)
  } catch (err) {
    postMessage({
      id,
      ok: false,
      error: err instanceof Error ? err.message : String(err)
    } satisfies AnalyzeWorkerResponse)
  }
})
