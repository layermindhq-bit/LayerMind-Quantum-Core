// Reproduces the Quantum Core evidence on X Layer Mainnet. Read-only: no wallet, key, funds or packages are needed.
// Usage: node quantum-core/verify.mjs          fixture, changed byte, activation block and launch proofs
//        node quantum-core/verify.mjs --all    also runs the official Wycheproof vectors on mainnet
//        add --save to write evidence/results.json
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import * as S from '../website/public/pqc/xlayer-sdk/ml-dsa.js'
import {launchTerms} from '../website/quantum.mjs'
const RPC='https://rpc.xlayer.tech',hex=n=>'0x'+n.toString(16)
async function rpc(method,params){for(let n=1;;n++){try{const r=await(await fetch(RPC,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})})).json();if(r.error)throw Error(r.error.message);return r.result}catch(e){if(n>5)throw e;await new Promise(r=>setTimeout(r,500*n))}}}
const ask=(pk,sg,m,block)=>rpc('eth_call',[S.ethCallRequest(S.encodeVerifyInput(pk,sg,m)),hex(block)])
const word=a=>a==='0x'+'0'.repeat(63)+'1'?'valid':a==='0x'+'0'.repeat(64)?'invalid':'no answer'
const show=(t,x)=>console.log(t.padEnd(44),x)
if(Number(await rpc('eth_chainId',[]))!==196)throw Error('Not X Layer Mainnet')
const head=await rpc('eth_getBlockByNumber',['latest',false]),block=Number(head.number),when=new Date(Number(head.timestamp)*1000).toISOString()
const e=JSON.parse(readFileSync(new URL('../website/public/example-proof.json',import.meta.url))),pk=S.fromHex(e.publicKey),sg=S.fromHex(e.signature),msg=S.fromHex(e.message),changed=msg.slice();changed[changed.length-1]=0
show('Pinned block',block+' '+head.hash+' '+when)
const out={chainId:196,rpc:RPC,verifier:S.ML_DSA_PRECOMPILE_ADDRESS_HEX,block:{number:block,hash:head.hash,time:when},fixture:{source:'okx/xlayer-sdk 82c58dd, Wycheproof ML-DSA-65 verify, group 1, tcId 1',results:[]},activation:[],launchTerms:[]}
for(const at of [block,80051459])for(const [name,m] of [['original',msg],['final byte 00',changed]]){const answer=await ask(pk,sg,m,at),local=S.verify(pk,m,sg)?'valid':'invalid';out.fixture.results.push({block:at,message:S.toHex(m),name,local,answer});show(`Fixture, ${name}, block ${at}`,`SDK ${local} · X Layer ${word(answer)}`)}
for(const at of [79226999,79227000,79229499,79229500]){const answer=await ask(pk,sg,msg,at);out.activation.push({block:at,answer});show('Verifier at block '+at,word(answer))}
for(const [name,token] of [['XENO','0x69d144e18322b8e128c881f0947c76d4001fc9e9'],['PONCHO','0x81bda6fdc84129025348c511d89956686844dc34'],['LYMIND','0xb9219aa968f049e7bd14ce37bca82d6f82bde236']]){
 const t=await launchTerms({token}),row={name,token,state:t.state,block:t.block.number,proofTransaction:t.proofTx||null,proofBlock:t.proofBlock||null,registry:t.registry||null,digest:t.digest||null,checks:t.checks}
 if(t.proof){const m=S.fromHex(t.proof.message);m[31]^=1;const p=S.fromHex(t.proof.publicKey),s=S.fromHex(t.proof.signature);row.changedByte={local:S.verify(p,m,s)?'valid':'invalid',answer:await ask(p,s,m,t.block.number)}}
 out.launchTerms.push(row);show('Launch terms, '+name,t.state+(row.changedByte?' · one byte changed: '+word(row.changedByte.answer):''))
}
if(process.argv.includes('--all')){
 const u='https://raw.githubusercontent.com/okx/xlayer-sdk/82c58dda7632e152fcd47093e54093a62cacabfe/pqc/rust/ml-dsa/tests/vectors/wycheproof_mldsa_65_verify_test.json',body=Buffer.from(await(await fetch(u)).arrayBuffer())
 if(createHash('sha256').update(body).digest('hex')!=='410a90b49f6931b087b88809308629743794ba6258b95c1ea0473812fe5901e3')throw Error('The vector file is not the pinned one')
 const n={total:0,context:0,length:0,asked:0,agree:0,expected:0,differ:[]},jobs=[]
 for(const g of JSON.parse(body).testGroups)for(const t of g.tests){n.total++;const p=S.fromHex(g.publicKey),s=S.fromHex(t.sig),m=S.fromHex(t.msg);if(t.ctx){n.context++;continue}if(p.length!==1952||s.length!==3309){n.length++;continue}jobs.push([t,p,s,m])}
 for(let i=0;i<jobs.length;i+=6)await Promise.all(jobs.slice(i,i+6).map(async([t,p,s,m])=>{const a=word(await ask(p,s,m,block)),l=S.verify(p,m,s)?'valid':'invalid';n.asked++;if(a===l)n.agree++;if(a===t.result)n.expected++;if(a!==l||a!==t.result)n.differ.push([t.tcId,t.result,l,a])}))
 out.vectors=n;show('Wycheproof vectors on mainnet',`${n.asked} asked · ${n.agree} match the SDK · ${n.expected} match the expected result`);show('Not sent',`${n.context} with a context · ${n.length} with a wrong length`)
}
if(process.argv.includes('--save'))writeFileSync(new URL('./evidence/results.json',import.meta.url),JSON.stringify(out,null,1)+'\n')
const ok=out.fixture.results.every(r=>word(r.answer)===r.local&&r.local===(r.name==='original'?'valid':'invalid'))&&out.launchTerms.every(t=>t.name==='LYMIND'?['pending','valid'].includes(t.state):t.state==='valid'&&word(t.changedByte.answer)==='invalid')&&!out.vectors?.differ.length
console.log(ok?'All results are as expected.':'A result differs. Read the lines above.');process.exit(ok?0:1)
