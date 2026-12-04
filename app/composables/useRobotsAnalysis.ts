import { useDebounceFn } from '@vueuse/core'
import { analyzeRobotsTxt, type RobotsAnalysis } from '@robots-txt-optimizer/core'

export interface RunAnalysisOptions {
  /** Analyze an empty string as an allow-all robots.txt (e.g. HTTP 404). */
  allowEmpty?: boolean
}

export function useRobotsAnalysis() {
  const analysis = ref<RobotsAnalysis | null>(null)
  const analyzing = ref(false)

  async function runAnalysis(text: string, options: RunAnalysisOptions = {}) {
    if (!text.trim() && !options.allowEmpty) {
      analysis.value = null
      return
    }

    analyzing.value = true
    try {
      analysis.value = analyzeRobotsTxt(text)
    } finally {
      analyzing.value = false
    }
  }

  const debouncedAnalyze = useDebounceFn((text: string, options: RunAnalysisOptions = {}) => {
    runAnalysis(text, options)
  }, 400)

  return {
    analysis,
    analyzing: readonly(analyzing),
    runAnalysis,
    debouncedAnalyze
  }
}
