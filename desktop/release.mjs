import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {createReadStream} from 'node:fs'
import {mkdir,readFile,stat,writeFile,rm,copyFile} from 'node:fs/promises'
import path from 'node:path'
import policy from './policy.cjs'

const root=import.meta.dirname
const game=policy.validateGame(JSON.parse(await readFile(path.join(root,'game.json'),'utf8')))
const pkg=JSON.parse(await readFile(path.join(root,'../package.json'),'utf8'))
if(pkg.version!==game.version) throw Error('Desktop version must match package.json')
const tag='v'+game.version
const suffix={
  'linux-x64':'Linux-x64.tar.gz',
  'win32-x64':'Windows-x64.zip',
  'darwin-arm64':'macOS-Apple-Silicon.zip',
  'darwin-x64':'macOS-Intel.zip'
}
const releases=path.join(root,'releases')
const out=path.join(releases,'archives')
const offline=game.executable+'-'+tag+'.html'
const name=id=>game.executable+'-'+tag+'-'+suffix[id]
const run=(bin,args,cwd=out)=>execFileSync(bin,args,{cwd,stdio:'inherit'})
const [task,target]=process.argv.slice(2)
if(task==='archive'){
  const mac=process.platform==='darwin',win=process.platform==='win32'
  const host=process.platform+'-'+process.arch
  const macArm=mac&&target==='darwin-arm64'
  if(!Object.hasOwn(suffix,target)||(target!==host&&!macArm)) throw Error('Unsupported build host for '+target)
  const folder=game.name+'-'+target
  const bundle=path.join(releases,folder)
  const app=path.join(bundle,game.name+'.app')
  const contents=path.join(app,'Contents')
  const exe=mac?path.join(contents,'MacOS',game.executable):path.join(bundle,game.executable+(win?'.exe':''))
  const resources=mac?path.join(contents,'Resources'):path.join(bundle,'resources')
  for(const file of [exe,path.join(resources,'app.asar'),path.join(bundle,'LICENSES.chromium.html')]){
    if(!(await stat(file)).size) throw Error('Missing release content in '+file)
  }
  await mkdir(out,{recursive:true})
  const archive=path.join(out,name(target))
  await rm(archive,{force:true})
  if(mac){
    const arch=macArm?'arm64':'x86_64'
    const framework=path.join(contents,'Frameworks','Electron Framework.framework','Electron Framework')
    for(const binary of [exe,framework]) run('lipo',[binary,'-verify_arch',arch])
    // Local ad hoc signatures only. Developer ID and notarization require a publisher identity.
    run('codesign',['--force','--deep','--sign','-',app])
    run('codesign',['--verify','--deep',app])
    run('ditto',['-c','-k','--sequesterRsrc','--keepParent',bundle,archive])
    run('unzip',['-tq',archive])
  }else if(win){
    run('7z',['a','-tzip','-mx=6',archive,folder],releases)
    run('7z',['t',archive])
  }else{
    run('tar',['-czf',archive,folder],releases)
    run('gzip',['-t',archive])
  }
  // The Linux job already uploads every BigWheel-* file in archives.
  // Build the self-contained browser edition once on that runner.
  if(target==='linux-x64'){
    const web=path.join(releases,'offline')
    run(process.execPath,['build.mjs',web],path.dirname(root))
    await copyFile(path.join(web,'index.html'),path.join(out,offline))
  }
  console.log(archive)
}else if(task==='publish'||task==='verify'){
  const files=[...Object.keys(suffix).map(name),offline]
  const hashes=[]
  for(const file of files){
    const src=path.join(out,file)
    if((await stat(src)).size<10_000_000) throw Error('Incomplete archive '+file)
    const hash=createHash('sha256')
    for await(const chunk of createReadStream(src)) hash.update(chunk)
    hashes.push(hash.digest('hex')+'  '+file)
  }
  await writeFile(path.join(out,'SHA256SUMS.txt'),hashes.join('\n')+'\n')
  console.log(hashes.join('\n'))
  if(task==='publish'){
    const {GITHUB_REF,GITHUB_SHA,GITHUB_REPOSITORY,GH_TOKEN}=process.env
    if(GITHUB_REF!=='refs/heads/main'||!GH_TOKEN||!GITHUB_REPOSITORY||!/^[a-f0-9]{40}$/.test(GITHUB_SHA)) throw Error('Publish from main with GitHub Actions')
    const highlights=await readFile(path.join(root,'notes',tag+'.md'),'utf8').catch(e=>{
      if(e.code!=='ENOENT')throw e
      return ''
    })
    const notes=[
      highlights.trim(),
      'For offline browser play, download `'+offline+'` and open it in a current browser. Browser and desktop saves are separate.',
      'Download the archive for your platform, extract the whole folder and open BigWheel on Linux, BigWheel.exe on Windows or Big Wheel.app on macOS.',
      'Chromium, Node.js, the music and the game assets are bundled for offline play. F11 or Alt+Enter toggles fullscreen.',
      'Windows and macOS builds have no publisher signature. macOS builds are ad hoc signed and have not been notarized. Your OS may warn or block launching them.',
      'Use SHA256SUMS.txt to check downloads.'
    ].filter(Boolean).join('\n\n')
    run('gh',['release','create',tag,...files,'SHA256SUMS.txt','--repo',GITHUB_REPOSITORY,'--target',GITHUB_SHA,
      '--title',game.name+' '+tag,'--notes',notes,'--generate-notes'])
  }
}else throw Error('Expected archive <platform-arch>, verify or publish')
