// Tautan unduhan di halaman /unduh (Hari 3). Nama berkas harus sama dengan di release.yml.
export const REPO = 'excebymn/gosave'

const base = `https://github.com/${REPO}/releases/latest/download`

export const DOWNLOADS = {
  android: `${base}/gosave-android.apk`,
  windows: `${base}/gosave-windows.exe`,
  mac: `${base}/gosave-mac.dmg`,
  linux: `${base}/gosave-linux.AppImage`,
} as const

export const RELEASES_PAGE = `https://github.com/${REPO}/releases`
export const LATEST_RELEASE_API = `https://api.github.com/repos/${REPO}/releases/latest`
