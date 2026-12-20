import {readFileSync,writeFileSync,readdirSync,lstatSync,existsSync,mkdirSync} from 'node:fs'
const installed=new Map()
const root='node_modules/.pnpm'
for(const name of readdirSync(root)){
 const path=root+'/'+name+'/node_modules'
 if(!existsSync(path))continue
 for(const folder of readdirSync(path)){
 const dirs=folder.startsWith('@')?readdirSync(path+'/'+folder).map(x=>path+'/'+folder+'/'+x):[path+'/'+folder]
 for(const dir of dirs){
 if(!existsSync(dir+'/package.json')||lstatSync(dir).isSymbolicLink())continue
 const p=JSON.parse(readFileSync(dir+'/package.json','utf8'))
 installed.set(p.name+'@'+p.version,{...p,dir})
 }
 }
}
const runtime=new Set(['three','ws','zod','react','react-dom','scheduler','lucide-react','@fontsource/barlow-condensed','@dimforge/rapier3d-compat'])
let table='# Thông báo phần mềm bên thứ ba\n\nCác gói hiện diện trên Windows x64. Xem docs/DEPENDENCIES.md và pnpm-lock.yaml cho phạm vi và các nền tảng khác. Nội dung giấy phép runtime nằm trong apps/client/public/notices.txt.\n\n| Gói | Phiên bản | Giấy phép | Phạm vi |\n|---|---|---|---|\n'
let licenses=''
for(const {name,version,license,dir} of installed.values()){
 const isRuntime=runtime.has(name)&&!(name.includes("rapier")&&version==="0.12.0")
 table+=`| [${name}](https://www.npmjs.com/package/${name}/v/${version}) | ${version} | ${license} | ${isRuntime?'Runtime':'Tooling'} |\n`
 if(isRuntime){
 const file=readdirSync(dir).find(f=>/^license/i.test(f))
 if(!file)throw Error(name)
 licenses+=name+' '+version+'\n'+readFileSync(dir+'/'+file,'utf8').trim()+'\n\n'
 }
}
mkdirSync('apps/client/public',{recursive:true})
writeFileSync('apps/client/public/notices.txt',licenses.trimEnd()+'\n')
writeFileSync('THIRD_PARTY_NOTICES.md',table)
