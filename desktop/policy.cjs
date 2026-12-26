const path = require('node:path')
const { readFile } = require('node:fs/promises')

const origin = 'game://local/'
const contentPolicy = [
  "default-src 'none'", "script-src 'self' 'wasm-unsafe-eval'", "style-src 'self' 'unsafe-inline'",
  "font-src 'self' data:", "img-src 'self' data: blob:", "media-src 'self' blob:",
  "connect-src 'self'", "worker-src 'self' blob:", "base-uri 'none'",
  "form-action 'none'", "frame-ancestors 'none'"
].join('; ')
const mime = {
  html:'text/html; charset=utf-8', js:'text/javascript', mjs:'text/javascript',
  css:'text/css', json:'application/json', wasm:'application/wasm', txt:'text/plain',
  png:'image/png', jpg:'image/jpeg', jpeg:'image/jpeg', svg:'image/svg+xml',
  webp:'image/webp', avif:'image/avif', ico:'image/x-icon', gif:'image/gif',
  woff:'font/woff', woff2:'font/woff2', ttf:'font/ttf', otf:'font/otf',
  mp3:'audio/mpeg', ogg:'audio/ogg', wav:'audio/wav', webm:'video/webm', mp4:'video/mp4',
  glb:'model/gltf-binary', gltf:'model/gltf+json'
}

function validateGame(game) {
  for (const key of ['id','name','executable','version']) {
    if (typeof game?.[key] !== 'string') throw Error('Invalid '+key)
  }
  if (!/^[a-z][a-z0-9-]*(\.[a-z][a-z0-9-]*)+$/.test(game.id)) throw Error('Expected a stable reverse-DNS game id')
  if (!/^[A-Za-z][A-Za-z0-9-]*$/.test(game.executable) || /^(con|prn|aux|nul|com[0-9]|lpt[0-9])$/i.test(game.executable)) throw Error('Invalid executable name')
  if (!game.name.trim() || game.name.trim()!==game.name || game.name.endsWith('.') || /[<>:"/\\|?*\x00-\x1f]/.test(game.name) || /^\.+$/.test(game.name)) throw Error('Invalid game name')
  if (!/^\d+\.\d+\.\d+$/.test(game.version)) throw Error('Expected a three-part version')
  for (const key of ['width','height']) {
    if (!Number.isSafeInteger(game[key]) || game[key] < 360 || game[key] > 16384) throw Error('Invalid '+key)
  }
  if (game.externalLinks !== undefined && !Array.isArray(game.externalLinks)) throw Error('Invalid external links')
  for (const link of game.externalLinks || []) {
    const url = new URL(link)
    if (url.protocol !== 'https:' || url.username || url.password || url.href !== link) throw Error('Invalid external link')
  }
  return game
}

// Resolve only enumerated build artifacts. Never use URL text as a filesystem path.
function assetHandler(root, manifest, keep) {
  const assets = new Map()
  for (const file of manifest) {
    if (file.split('/').some(s => !s || s.startsWith('.') || /[\\:\0]/.test(s))) throw Error('Invalid asset path')
    assets.set(file, path.join(root, file))
  }
  if (!assets.has('index.html')) throw Error('Missing index.html')
  return async request => {
    // The page asks for its saves to be written to the disk
    if (keep && request.method==='POST' && request.url===origin+'keep') {
      keep()
      return new Response(null, {status:204})
    }
    if (!['GET','HEAD'].includes(request.method)) return new Response(null, {status:405})
    let key
    try {
      const url = new URL(request.url)
      if (!url.href.startsWith(origin)) return new Response(null, {status:403})
      key = decodeURIComponent(url.pathname.slice(1)) || 'index.html'
    } catch { return new Response(null, {status:400}) }
    const filename = assets.get(key)
    if (!filename) return new Response(null, {status:404})
    const headers = {
      'Content-Security-Policy':contentPolicy, 'X-Content-Type-Options':'nosniff',
      'Content-Type':mime[path.extname(key).slice(1).toLowerCase()] || 'application/octet-stream',
      'Cache-Control':'no-store'
    }
    try {
      return new Response(request.method === 'HEAD' ? null : await readFile(filename), {headers})
    } catch { return new Response(null, {status:404}) }
  }
}

function shortcut(input) {
  if (input.type !== 'keyDown' || input.isAutoRepeat) return
  const key = input.key.toLowerCase()
  if (key === 'f11' || (input.alt && key === 'enter')) return 'fullscreen'
  if ((input.control || input.meta) && !input.alt && key === 'q') return 'quit'
}

module.exports = {validateGame,assetHandler,shortcut,origin}
