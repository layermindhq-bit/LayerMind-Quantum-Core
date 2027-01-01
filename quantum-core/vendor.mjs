// Rebuilds website/public/pqc from pinned sources, so anyone can confirm the served files are the official ones.
// The SDK comes from one okx/xlayer-sdk commit. The noble packages come from npm tarballs checked against the SDK lockfile.
// The only change to any file is its import specifiers, which become relative paths a browser can load.
// Usage: node vendor.mjs          compare the repository with a fresh build
//        node vendor.mjs --write  write the files and manifest
import {createHash} from 'node:crypto'
import {gunzipSync} from 'node:zlib'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {dirname,posix} from 'node:path'
import {fileURLToPath} from 'node:url'
const commit='82c58dda7632e152fcd47093e54093a62cacabfe',raw='https://raw.githubusercontent.com/okx/xlayer-sdk/'+commit+'/pqc/js/'
const out=new URL('../website/public/pqc/',import.meta.url)
const packages=['@noble/post-quantum','@noble/curves','@noble/hashes']
const entry=['@noble/post-quantum/ml-dsa.js','@noble/post-quantum/utils.js','@noble/hashes/sha3.js']
const sha=b=>createHash('sha256').update(b).digest('hex')
const get=async u=>{const r=await fetch(u);if(!r.ok)throw Error(u+' '+r.status);return Buffer.from(await r.arrayBuffer())}
function untar(buf){
 const files={};for(let i=0;i+512<=buf.length;){
 const name=buf.toString('utf8',i,i+100).replace(/\0.*$/s,''),size=parseInt(buf.toString('utf8',i+124,i+136),8)||0;if(!name)break
 files[name.replace(/^package\//,'')]=buf.subarray(i+512,i+512+size);i+=512+Math.ceil(size/512)*512
 }
 return files
}
const lock=JSON.parse(await get(raw+'package-lock.json')),source={},versions={}
for(const name of packages){
 const p=lock.packages['node_modules/'+name],tar=await get(p.resolved),[algo,want]=p.integrity.split('-')
 if(createHash(algo).update(tar).digest('base64')!==want)throw Error('Integrity mismatch for '+name)
 versions[name]={version:p.version,integrity:p.integrity};const files=untar(gunzipSync(tar));for(const f in files)source[name+'/'+f]=files[f]
}
source['xlayer-sdk/ml-dsa.js']=await get(raw+'ml-dsa/index.js')
const place=id=>id.replace(/^@/,''),built={}
function add(id){
 if(built[place(id)])return
 const src=source[id];if(!src)throw Error('Missing '+id)
 const from=place(id);built[from]={original:sha(src)}
 const text=src.toString('utf8').replace(/^((?:import|export)\b[^'"]*?from\s+)(['"])([^'"]+)\2/gm,(m,head,q,spec)=>{
 const target=spec.startsWith('.')?posix.join(posix.dirname(id),spec):spec;add(target)
 let rel=posix.relative(posix.dirname(from),place(target));if(!rel.startsWith('.'))rel='./'+rel
 return head+q+rel+q
 }).replace(/^\/\/# sourceMappingURL=.*\n?/gm,'')
 built[from].text=text;built[from].sha256=sha(text)
}
add('xlayer-sdk/ml-dsa.js');entry.forEach(add)
for(const name of packages){const t=source[name+'/LICENSE'].toString('utf8');built[place(name)+'/LICENSE']={original:sha(t),text:t,sha256:sha(t)}}
const manifest=JSON.stringify({sdk:{repository:'https://github.com/okx/xlayer-sdk',path:'pqc/js/ml-dsa/index.js',commit,license:'MIT OR Apache-2.0'},packages:versions,change:'Import specifiers rewritten to relative paths. Source map comments removed.',files:Object.fromEntries(Object.keys(built).sort().map(f=>[f,{original:built[f].original,sha256:built[f].sha256}]))},null,1)+'\n'
const all={...Object.fromEntries(Object.entries(built).map(([f,v])=>[f,v.text])),'manifest.json':manifest}
if(process.argv.includes('--write'))for(const f in all){const u=new URL(f,out);mkdirSync(dirname(fileURLToPath(u)),{recursive:true});writeFileSync(u,all[f])}
let bad=0;for(const f in all){let same=false;try{same=readFileSync(new URL(f,out),'utf8').replace(/\r\n/g,'\n')===all[f]}catch{}if(!same){bad++;console.log('DIFFERENT',f)}}
console.log(bad?bad+' files differ.':Object.keys(all).length+' files match the pinned sources.');process.exit(bad?1:0)
