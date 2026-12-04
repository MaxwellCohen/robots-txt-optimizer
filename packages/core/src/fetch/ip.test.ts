import { describe, expect, it } from 'vitest'
import { isPrivateIp } from './ip'

describe('isPrivateIp', () => {
  it('flags common private and special-use IPv4 ranges', () => {
    for (const ip of [
      '10.0.0.1',
      '127.0.0.1',
      '192.168.1.1',
      '172.16.5.5',
      '169.254.1.1',
      '100.64.0.1',
      '0.0.0.0',
      '224.0.0.1',
      '203.0.113.10'
    ]) {
      expect(isPrivateIp(ip), ip).toBe(true)
    }
  })

  it('allows public IPv4 addresses', () => {
    expect(isPrivateIp('8.8.8.8')).toBe(false)
    expect(isPrivateIp('93.184.215.14')).toBe(false)
  })

  it('flags loopback, ULA, and mapped private IPv6', () => {
    expect(isPrivateIp('::1')).toBe(true)
    expect(isPrivateIp('fc00::1')).toBe(true)
    expect(isPrivateIp('fe80::1')).toBe(true)
    expect(isPrivateIp('::ffff:127.0.0.1')).toBe(true)
    expect(isPrivateIp('::ffff:8.8.8.8')).toBe(false)
  })

  it('treats unparsable values as private (fail closed)', () => {
    expect(isPrivateIp('not-an-ip')).toBe(true)
    expect(isPrivateIp('999.999.999.999')).toBe(true)
  })
})
