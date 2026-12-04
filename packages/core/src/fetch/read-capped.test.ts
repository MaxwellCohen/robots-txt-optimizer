import { describe, expect, it } from 'vitest'
import { BodyTooLargeError, readBodyCapped } from './read-capped'

function responseFromChunks(chunks: Uint8Array[]): Response {
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) {
        controller.enqueue(chunk)
      }
      controller.close()
    }
  })
  return new Response(stream)
}

describe('readBodyCapped', () => {
  it('concatenates chunks under the limit', async () => {
    const bytes = await readBodyCapped(
      responseFromChunks([new TextEncoder().encode('ab'), new TextEncoder().encode('cd')]),
      100
    )
    expect(new TextDecoder().decode(bytes)).toBe('abcd')
  })

  it('throws when the body exceeds maxBytes', async () => {
    await expect(readBodyCapped(
      responseFromChunks([new Uint8Array(20), new Uint8Array(20)]),
      30
    )).rejects.toBeInstanceOf(BodyTooLargeError)
  })

  it('returns an empty buffer when the response has no body', async () => {
    const bytes = await readBodyCapped(new Response(null), 10)
    expect(bytes.byteLength).toBe(0)
  })

  it('aborts when the signal fires', async () => {
    const controller = new AbortController()
    const stream = new ReadableStream<Uint8Array>({
      start(streamController) {
        streamController.enqueue(new Uint8Array(4))
        controller.abort()
      }
    })
    await expect(readBodyCapped(new Response(stream), 100, controller.signal))
      .rejects
      .toSatisfy((err: unknown) => err instanceof DOMException || err instanceof Error)
  })
})
