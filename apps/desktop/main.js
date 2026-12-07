// Pembungkus Electron. Memuat hasil `npm run build:native` dari apps/client/dist.
const { app, BrowserWindow, Menu, shell } = require('electron')
const fs = require('node:fs')
const path = require('node:path')

// Mode uji jalan, dipakai CI di Windows, macOS, dan Linux: `GoSave --smoke-test`.
// Membuka aplikasi, memastikan halamannya benar-benar tampil dan penyimpanan lokal (IndexedDB) berfungsi,
// lalu keluar dengan kode 0 (lolos) atau 1 (gagal). Tanpa bendera itu, aplikasi berjalan seperti biasa.
const SMOKE = process.argv.includes('--smoke-test')

function laporSmoke(ok, pesan) {
  const baris = `${ok ? 'SMOKE OK' : 'SMOKE GAGAL'}: ${pesan}`
  if (ok) console.log(baris)
  else console.error(baris)
  // Aplikasi GUI di Windows tidak punya konsol, jadi hasilnya juga ditulis ke berkas bila diminta
  const keluaran = process.env.GOSAVE_SMOKE_OUT
  if (keluaran) {
    try {
      fs.writeFileSync(keluaran, baris + '\n')
    } catch {
      // abaikan: kode keluar tetap menyampaikan hasilnya
    }
  }
  app.exit(ok ? 0 : 1)
}

function jalankanSmokeTest(jendela) {
  const batas = setTimeout(() => laporSmoke(false, 'waktu habis (45 detik)'), 45000)
  const gagal = (pesan) => {
    clearTimeout(batas)
    laporSmoke(false, pesan)
  }

  jendela.webContents.on('did-fail-load', (_e, kode, deskripsi) => gagal(`halaman gagal dimuat (${kode} ${deskripsi})`))
  jendela.webContents.on('render-process-gone', (_e, rincian) => gagal(`proses tampilan berhenti (${rincian.reason})`))

  jendela.webContents.once('did-finish-load', async () => {
    try {
      let terakhir = ''
      for (let i = 0; i < 40; i++) {
        const hasil = await jendela.webContents.executeJavaScript(`
          (async () => {
            const akar = document.querySelector('#app')
            const teks = akar ? akar.innerText : ''
            let idb = false
            try {
              idb = await new Promise((selesai) => {
                const r = indexedDB.open('gosave_smoke_test')
                r.onsuccess = () => { r.result.close(); indexedDB.deleteDatabase('gosave_smoke_test'); selesai(true) }
                r.onerror = () => selesai(false)
              })
            } catch { idb = false }
            return { teks, idb }
          })()
        `)
        terakhir = String(hasil.teks).slice(0, 80)
        // Nama aplikasi tampil di setiap halaman, jadi ini membuktikan Vue terpasang dan router berjalan
        if (String(hasil.teks).includes('GoSave')) {
          clearTimeout(batas)
          if (!hasil.idb) {
            laporSmoke(false, 'aplikasi tampil, tetapi IndexedDB tidak bisa dipakai (Mode Demo tidak akan berjalan)')
          } else {
            laporSmoke(true, 'aplikasi tampil dan IndexedDB berfungsi')
          }
          return
        }
        await new Promise((r) => setTimeout(r, 500))
      }
      gagal(`aplikasi tidak tampil. Isi layar: "${terakhir}"`)
    } catch (e) {
      gagal(`galat saat memeriksa: ${e && e.message}`)
    }
  })
}

function berkasIndex() {
  return app.isPackaged
    ? path.join(process.resourcesPath, 'app', 'index.html')
    : path.join(__dirname, '..', 'client', 'dist', 'index.html')
}

function bukaTautanLuar(url) {
  if (/^https?:\/\//.test(url)) shell.openExternal(url)
}

function buatJendela() {
  const jendela = new BrowserWindow({
    width: 1100,
    height: 760,
    minWidth: 420,
    minHeight: 600,
    backgroundColor: '#F5F8FF',
    title: 'GoSave',
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true },
  })

  if (SMOKE) jalankanSmokeTest(jendela) // dipasang sebelum memuat halaman agar tidak ada peristiwa yang terlewat
  jendela.loadFile(berkasIndex())

  // Tautan ke luar aplikasi dibuka di peramban, bukan di dalam jendela ini.
  jendela.webContents.setWindowOpenHandler(({ url }) => {
    bukaTautanLuar(url)
    return { action: 'deny' }
  })
  jendela.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith('file://')) {
      event.preventDefault()
      bukaTautanLuar(url)
    }
  })
}

// Di macOS menu dibutuhkan untuk salin dan tempel, jadi hanya dihapus di platform lain.
if (process.platform !== 'darwin') Menu.setApplicationMenu(null)

app.whenReady().then(() => {
  buatJendela()
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) buatJendela()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
