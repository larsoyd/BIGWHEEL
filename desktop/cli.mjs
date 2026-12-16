import {readFile,writeFile,mkdir,copyFile,rm,readdir,realpath,lstat} from 'node:fs/promises'
import {spawnSync} from 'node:child_process'
import {createRequire} from 'node:module'
import {parseArgs} from 'node:util'
import path from 'node:path'
import {makeIcons} from './icons.mjs'
import policy from './policy.cjs'

const require = createRequire(import.meta.url)
const here = import.meta.dirname
const root = path.dirname(here)
const {positionals:[command],values} = parseArgs({
  allowPositionals:true,options:{
    config:{type:'string'},content:{type:'string'},icon:{type:'string'},
    platform:{type:'string',default:process.platform},arch:{type:'string',default:process.arch}
  }
})
if (!['play','pack','smoke'].includes(command)) throw Error('Expected play, pack or smoke')
const {platform,arch} = values
if (!['linux','darwin','win32'].includes(platform) || !['x64','arm64'].includes(arch)) throw Error('Unsupported desktop target')
const game = policy.validateGame(JSON.parse(await readFile(values.config || path.join(here,'game.json'),'utf8')))
if (Boolean(values.content) !== Boolean(values.config)) throw Error('Pass --content and --config together for a different game')
const working = path.join(here,'.stage',command+'-'+platform+'-'+arch)
const stage = path.join(working,'app')
const content = path.join(stage,'content')
const out = path.join(here,'releases')
function run(bin,args,options={}) {
  const result = spawnSync(bin,args,{cwd:root,stdio:'inherit',...options})
  if (result.error) throw result.error
  if (result.status !== 0) throw Error(path.basename(bin)+' stopped with '+(result.signal || result.status))
}
async function json(name,value) {
  await writeFile(path.join(stage,name+'.json'),JSON.stringify(value)+'\n')
}
async function copyAssets(source, dest) {
  await mkdir(dest,{recursive:true})
  for (const item of await readdir(source,{withFileTypes:true})) {
    if (item.name.startsWith('.') || item.name==='node_modules') continue
    const src = path.join(source,item.name), target = path.join(dest,item.name)
    if (item.isDirectory()) await copyAssets(src,target)
    else if (item.isFile()) await copyFile(src,target)
    else throw Error('Cannot package links or special files: '+src)
  }
}
let source
if (values.content) {
  source = await realpath(values.content)
  const contains = (parent,child) => {
    const rel = path.relative(parent,child)
    return rel !== '..' && !rel.startsWith('..'+path.sep) && !path.isAbsolute(rel)
  }
  if (contains(source,working) || contains(working,source) || contains(out,source)) {
    throw Error('Use a dedicated build directory for --content')
  }
  if (!(await lstat(path.join(source,'index.html'))).isFile()) throw Error('Expected index.html inside --content')
}
await rm(working,{recursive:true,force:true})
await mkdir(content,{recursive:true})
if (source) await copyAssets(source,content)
else run(process.execPath,['build.mjs',content,'--site'])
for (const file of ['main.cjs','policy.cjs']) await copyFile(path.join(here,file),path.join(stage,file))
const icons = source && !values.icon ? null : await makeIcons(working,values.icon)
if (icons) await copyFile(icons+'.png',path.join(stage,'icon.png'))
await json('game',game)
if (command==='smoke') {
  if (source) throw Error('The game smoke test targets the stock game')
  await copyFile(path.join(here,'smoke.cjs'),path.join(stage,'smoke.cjs'))
  const clip = (await readdir(content)).find(f=>/^press-.*\.mp3$/.test(f))
  if (!clip) throw Error('Missing button audio')
  const probe = await readFile(path.join(here,'probe.js'),'utf8')
  await writeFile(path.join(content,'probe.js'),probe.replace('BUTTON_AUDIO',clip))
  const page = path.join(content,'index.html')
  await writeFile(page,(await readFile(page,'utf8')).replace('</body>','<script defer src="./probe.js"></script></body>'))
}
const list = (await readdir(content,{recursive:true,withFileTypes:true})).filter(f=>f.isFile())
const files = list.map(f=>path.relative(content,path.join(f.parentPath,f.name)).split(path.sep).join('/')).sort()
policy.assetHandler(content,files)
await json('files',files)
await json('package',{name:game.executable.toLowerCase(),productName:game.name,version:game.version,
  main:command==='smoke'?'smoke.cjs':'main.cjs'})
if (command==='pack') {
  const {packager} = await import('@electron/packager')
  const bundle = await packager({
    dir:stage,out,overwrite:true,prune:false,asar:true,
    electronVersion:require('electron/package.json').version,
    download:{checksums:require('electron/checksums.json')},
    platform,arch,appBundleId:game.id,name:game.name,executableName:game.executable,
    appVersion:game.version,appCategoryType:'public.app-category.games',
    icon:icons || undefined,
    asarIntegrityDigest:process.platform==='darwin'
  })
  if (bundle.length!==1) throw Error('Expected one package')
  console.log('Built '+bundle[0])
} else {
  const args = [stage]
  if (command==='smoke' && process.platform==='linux' && !process.env.DISPLAY && !process.env.WAYLAND_DISPLAY) {
    args.unshift('--ozone-platform=headless','--use-gl=angle','--use-angle=swiftshader')
  }
  const env = {...process.env}
  delete env.ELECTRON_RUN_AS_NODE
  if (command==='smoke') {
    // All profile data stays in the test staging area.
    env.BW_TEST_DATA = path.join(working,'test-data')
    await mkdir(env.BW_TEST_DATA,{recursive:true})
    for (const pass of ['write','read']) run(require('electron'),args,{env:{...env,BW_TEST_PASS:pass},timeout:60000})
  } else run(require('electron'),args,{env})
}
