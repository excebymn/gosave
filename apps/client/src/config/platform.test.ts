import { describe, expect, it } from 'vitest'
import { deteksiPlatform } from './platform'

describe('deteksiPlatform', () => {
  it('mengenali empat platform', () => {
    expect(deteksiPlatform('Mozilla/5.0 (Linux; Android 14; SM-A546E) AppleWebKit/537.36 Chrome/126 Mobile Safari/537.36')).toBe('android')
    expect(deteksiPlatform('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/126 Safari/537.36')).toBe('windows')
    expect(deteksiPlatform('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Safari/605.1.15')).toBe('mac')
    expect(deteksiPlatform('Mozilla/5.0 (X11; Linux x86_64) Chrome/126 Safari/537.36')).toBe('linux')
  })

  it('Android tidak salah dikenali sebagai Linux, dan iPhone tidak dikenali', () => {
    expect(deteksiPlatform('Mozilla/5.0 (Linux; Android 13)')).toBe('android')
    expect(deteksiPlatform('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)')).toBeNull()
    expect(deteksiPlatform('')).toBeNull()
  })
})
