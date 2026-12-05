// Pembungkus Electron. Memuat hasil `npm run build:native` dari apps/client/dist.
const { app, BrowserWindow, Menu, shell } = require('electron')
const path = require('node:path')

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
