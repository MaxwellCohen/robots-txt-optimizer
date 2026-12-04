import { useDebounceFn } from '@vueuse/core'
import { analyzeRobotsTxt, type RobotsAnalysis } from '@robots-txt-optimizer/core'
import { shouldAnalyzeInWorker } from '../utils/analyze-scheduling'
import type { AnalyzeWorkerRequest, AnalyzeWorkerResponse } from '../workers/analyze.worker'

export interface RunAnalysisOptions {
  /** Analyze an empty string as an allow-all robots.txt (e.g. HTTP 404). */
  allowEmpty?: boolean
}

export function useRobotsAnalysis() {
  const analysis = ref<RobotsAnalysis | null>(null)
  const analyzing = ref(false)

  let generation = 0
  let worker: Worker | null = null
  let nextRequestId = 1
  const pending = new Map<number, {
    resolve: (value: RobotsAnalysis) => void
    reject: (reason?: unknown) => void
  }>()

  function getWorker(): Worker {
    if (worker) {
      return worker
    }
    worker = new Worker(new URL('../workers/analyze.worker.ts', import.meta.url), {
      type: 'module'
    })
    worker.addEventListener('message', (event: MessageEvent<AnalyzeWorkerResponse>) => {
      const payload = event.data
      const waiters = pending.get(payload.id)
      if (!waiters) {
        return
      }
      pending.delete(payload.id)
      if (payload.ok) {
        waiters.resolve(payload.analysis)
      } else {
        waiters.reject(new Error(payload.error))
      }
    })
    worker.addEventListener('error', () => {
      for (const [, waiters] of pending) {
        waiters.reject(new Error('Analysis worker failed'))
      }
      pending.clear()
      worker?.terminate()
      worker = null
    })
    return worker
  }

  function analyzeInWorker(text: string): Promise<RobotsAnalysis> {
    const id = nextRequestId++
    return new Promise((resolve, reject) => {
      pending.set(id, { resolve, reject })
      const message: AnalyzeWorkerRequest = { id, text }
      getWorker().postMessage(message)
    })
  }

  async function runAnalysis(text: string, options: RunAnalysisOptions = {}) {
    if (!text.trim() && !options.allowEmpty) {
      generation++
      analysis.value = null
      return
    }

    const gen = ++generation
    analyzing.value = true
    try {
      const result = import.meta.client && shouldAnalyzeInWorker(text.length)
        ? await analyzeInWorker(text)
        : analyzeRobotsTxt(text)
      if (gen === generation) {
        analysis.value = result
      }
    } catch {
      if (gen === generation) {
        // Fall back to the main thread if the worker fails to load or run.
        analysis.value = analyzeRobotsTxt(text)
      }
    } finally {
      if (gen === generation) {
        analyzing.value = false
      }
    }
  }

  const debouncedAnalyze = useDebounceFn((text: string, options: RunAnalysisOptions = {}) => {
    runAnalysis(text, options)
  }, 400)

  if (import.meta.client) {
    onBeforeUnmount(() => {
      generation++
      for (const [, waiters] of pending) {
        waiters.reject(new Error('Analysis worker disposed'))
      }
      pending.clear()
      worker?.terminate()
      worker = null
    })
  }

  return {
    analysis,
    analyzing: readonly(analyzing),
    runAnalysis,
    debouncedAnalyze
  }
}
