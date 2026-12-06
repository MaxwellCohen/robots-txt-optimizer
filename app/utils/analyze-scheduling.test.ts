import { describe, expect, it } from 'vitest'
import { ANALYZE_WORKER_CHARS, shouldAnalyzeInWorker } from './analyze-scheduling'

describe('shouldAnalyzeInWorker', () => {
  it('keeps small files on the main thread', () => {
    expect(shouldAnalyzeInWorker(0)).toBe(false)
    expect(shouldAnalyzeInWorker(ANALYZE_WORKER_CHARS - 1)).toBe(false)
  })

  it('offloads large files to a worker', () => {
    expect(shouldAnalyzeInWorker(ANALYZE_WORKER_CHARS)).toBe(true)
    expect(shouldAnalyzeInWorker(ANALYZE_WORKER_CHARS * 4)).toBe(true)
  })
})
