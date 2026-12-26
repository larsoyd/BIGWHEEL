const {app, BrowserWindow, Menu, dialog, protocol, screen, session, shell} = require('electron')
const {join} = require('node:path')
const {mkdirSync,existsSync} = require('node:fs')
const {validateGame,assetHandler,shortcut,origin} = require('./policy.cjs')
const game = validateGame(require('./game.json'))
const files = require('./files.json')
const links = new Set(game.externalLinks || [])

app.setName(game.name)
const profile = join(app.getPath('appData'),game.id)
mkdirSync(profile,{recursive:true})
app.setPath('userData',profile)
app.setPath('sessionData',profile)
if (process.platform === 'win32') app.setAppUserModelId(game.id)
protocol.registerSchemesAsPrivileged([{
  scheme:'game', privileges:{standard:true,secure:true,supportFetchAPI:true,corsEnabled:true}
}])

let window
function activate() {
  if (!app.isReady()) return
  if (window) {
    if (window.isMinimized()) window.restore()
    window.show()
    window.focus()
    return
  }
  const area = screen.getPrimaryDisplay().workAreaSize
  const icon = join(__dirname,'icon.png')
  const win = window = new BrowserWindow({
    title:game.name, show:false, backgroundColor:'#090b19',
    width:Math.min(game.width,area.width), height:Math.min(game.height,area.height),
    minWidth:Math.min(800,game.width,area.width), minHeight:Math.min(500,game.height,area.height),
    autoHideMenuBar:true, icon:existsSync(icon) ? icon : undefined,
    webPreferences:{
      sandbox:true,contextIsolation:true,nodeIntegration:false,webSecurity:true,
      webviewTag:false,devTools:!app.isPackaged
    }
  })
  const contents = win.webContents
  contents.on('will-navigate', event => event.preventDefault())
  contents.on('will-attach-webview', event => event.preventDefault())
  contents.setWindowOpenHandler(({url}) => {
    if (links.has(url)) shell.openExternal(url).catch(console.error)
    return {action:'deny'}
  })
  contents.on('before-input-event',(event,input) => {
    const action = shortcut(input)
    if (!action) return
    event.preventDefault()
    if (action === 'fullscreen') win.setFullScreen(!win.isFullScreen())
    if (action === 'quit') app.quit()
  })
  win.on('closed',() => {window = null})
  win.once('ready-to-show',() => win.show())
  win.loadURL(origin).catch(fatal)
}
function fatal(error) {
  dialog.showErrorBox(game.name+' could not start',error.message)
  app.exit(1)
}
// The headless test process has a private profile and no desktop IPC socket.
const headless = process.platform==='linux' && app.commandLine.getSwitchValue('ozone-platform')==='headless'
if (!headless && !app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on('second-instance',activate)
  app.on('window-all-closed',() => app.quit())
  app.whenReady().then(() => {
    protocol.handle('game',assetHandler(join(__dirname,'content'),files,() => session.defaultSession.flushStorageData()))
    session.defaultSession.setPermissionRequestHandler((_contents,_permission,callback) => callback(false))
    session.defaultSession.setPermissionCheckHandler(() => false)
    session.defaultSession.on('will-download',event => event.preventDefault())
    Menu.setApplicationMenu(process.platform === 'darwin' ? Menu.buildFromTemplate([
      {role:'appMenu'}, {role:'windowMenu'}, {label:'View',submenu:[{role:'togglefullscreen'}]}
    ]) : null)
    app.on('activate',activate)
    activate()
  }).catch(fatal)
}
