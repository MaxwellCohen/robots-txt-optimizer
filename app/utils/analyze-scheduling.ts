/** Large pastes run in a worker so typing stays responsive. */
export const ANALYZE_WORKER_CHARS = 16_384

export function shouldAnalyzeInWorker(textLength: number): boolean {
  return textLength >= ANALYZE_WORKER_CHARS
}
