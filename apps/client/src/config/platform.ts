export type Platform = 'android' | 'windows' | 'mac' | 'linux'

/** Tebakan sederhana dari user agent. iPhone dan iPad tidak punya versi unduhan, jadi null. */
export function deteksiPlatform(ua: string = typeof navigator === 'undefined' ? '' : navigator.userAgent): Platform | null {
  if (/iPhone|iPad|iPod/i.test(ua)) return null
  if (/Android/i.test(ua)) return 'android'
  if (/Windows/i.test(ua)) return 'windows'
  if (/Macintosh|Mac OS X/i.test(ua)) return 'mac'
  if (/Linux|X11|CrOS/i.test(ua)) return 'linux'
  return null
}
