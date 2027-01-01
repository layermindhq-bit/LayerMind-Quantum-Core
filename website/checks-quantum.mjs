// Offline checks for MIND Shield Quantum Core. X Layer is a fixture that answers with the same pinned SDK.
// Keys are made for each run or come from a public test vector. Nothing is ever signed by a wallet or sent.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import * as P from './public/proof.js'
import {verifyProof,launchTerms,preparing,readiness,readAnswer,termsDigest,findTerms,xeno,settings,pin} from './quantum.mjs'
import {generate,sign,decodeVerifyInput} from './public/pqc/xlayer-sdk/ml-dsa.js'
const file=f=>readFileSync(new URL(f,import.meta.url)),enc=new TextEncoder(),K=s=>P.keccak(enc.encode(s)),W=n=>BigInt(n).toString(16).padStart(64,'0'),sel=s=>K(s).slice(0,10)
const fails=async(f,m)=>{let e;try{await f()}catch(x){e=x}assert(e,'expected a refusal: '+m);assert.match(e.message,m);return e}

/* ---------- Vendored files are the pinned ones ---------- */
const manifest=JSON.parse(file('./public/pqc/manifest.json'));assert.equal(Object.keys(manifest.files).length,13)
for(const [f,h] of Object.entries(manifest.files))assert.equal(createHash('sha256').update(file('./public/pqc/'+f).toString('utf8').replace(/\r\n/g,'\n')).digest('hex'),h.sha256,f+' was changed')
assert.equal(manifest.files['xlayer-sdk/ml-dsa.js'].original,'7f091d8aaa269a82f3d1d912a3d4939ea737b1a1696072e431fce5fe68177d05')
console.log('Passed pinned SDK and library hash checks.')

/* ---------- Fixture network ---------- */
const real=globalThis.fetch,net={};let calls=[]
const reset=()=>{Object.assign(net,{chain:'0xc4',block:80052449,age:2,pq:1,eoa:1,enabled:1,disabled:0,code:{},answer:null,down:false,views:{},api:null,tx:{},rc:{}});calls=[]}
const policy='0x'+'97'.repeat(20),list='0x'+'84'.repeat(20)
const on=(v,...x)=>'0x'+W(v)+W(64)+W(x.length)+x.map(W).join('')
function eth({to,data}){
 to=to.toLowerCase();if(to===P.verifier){if(net.answer!==null)return net.answer;const v=decodeVerifyInput(P.fromHex(data));return '0x'+W(P.verify(v.publicKey,v.message,v.signature)?1:0)}
 const f=data.slice(0,10),arg=data.slice(10)
 if(to===settings)return f===sel('getConfig()')?'0x'+W(255)+W(96)+W(79229500)+W(0):Number('0x'+arg)===3?on(net.pq):on(net.eoa,policy)
 if(to===policy)return f===sel('enabled()')?'0x'+W(net.enabled):f===sel('delegateWhitelist()')?'0x'+W(list):'0x'+W(net.disabled)
 if(to===list)return '0x'+W(0)
 return net.views[to+f]??'0x'+W(0)+W(0)
}
globalThis.fetch=async(url,o)=>{
 calls.push({url:String(url),body:o?.body||''});if(net.down)throw Error('offline')
 if(String(url).startsWith('https://xeno.cash/api/tokens/'))return net.api?new Response(JSON.stringify(net.api)):new Response('{}',{status:404})
 assert(/xlayer/.test(url),'unexpected host '+url)
 const {method,params}=JSON.parse(o.body);assert(['eth_chainId','eth_getBlockByNumber','eth_call','eth_getCode','eth_getTransactionByHash','eth_getTransactionReceipt'].includes(method),method+' is not a read')
 const result=method==='eth_chainId'?net.chain:method==='eth_getBlockByNumber'?{number:'0x'+net.block.toString(16),hash:'0x'+'33'.repeat(32),timestamp:'0x'+Math.floor(Date.now()/1000-net.age).toString(16)}:method==='eth_call'?eth(params[0]):method==='eth_getCode'?net.code[params[0].toLowerCase()]??(params[0]===policy?'0x60':'0x'):method==='eth_getTransactionByHash'?net.tx[params[0]]??null:net.rc[params[0]]??null
 return new Response(JSON.stringify({jsonrpc:'2.0',id:1,result}))
}
reset()

/* ---------- True and false fixture ---------- */
const example=JSON.parse(file('./public/example-proof.json')),V=p=>verifyProof({proof:p})
let r=await V(example);assert.equal(r.result,'valid');assert.equal(r.local,'valid');assert.equal(r.mainnet,'valid');assert.equal(r.block.number,80052449);assert.equal(r.feature.since,79229500);assert.equal(r.message,'0x48656c6c6f20776f726c64')
const flip=h=>h.slice(0,-2)+(h.endsWith('00')?'01':'00')
for(const k of ['message','publicKey','signature']){r=await V({...example,[k]:flip(example[k])});assert.equal(r.result,'invalid',k);assert.equal(r.reason,null)}
const b64=h=>Buffer.from(h,'hex').toString('base64');r=await V({...example,encoding:'base64',messageEncoding:'utf8',message:'Hello world',publicKey:b64(example.publicKey),signature:b64(example.signature)});assert.equal(r.result,'valid')
/* ---------- Only an exact answer counts ---------- */
for(const a of ['0x','0x1','0x01','0x'+W(2),'0x'+W(1)+W(0),'0x'+'f'.repeat(64),null,undefined,1])assert.equal(readAnswer(a),'unavailable')
for(const a of ['0x','0x'+W(2),'0x'+W(1)+'00']){net.answer=a;r=await V(example);assert.equal(r.result,'unavailable');assert.equal(r.local,'valid');assert.match(r.reason,/unconfirmed, not invalid/)}
net.answer='0x'+W(0);assert.equal((await V(example)).result,'mismatch')
net.answer='0x'+W(1);assert.equal((await V({...example,message:flip(example.message)})).result,'mismatch')
reset();net.pq=0;r=await V(example);assert.equal(r.result,'unavailable');assert.match(r.reason,/not active/)
reset();net.block=79226999;assert.equal((await V(example)).result,'unavailable')
reset();net.chain='0x1';await fails(()=>V(example),/did not answer for X Layer/)
reset();net.age=4000;await fails(pin,/behind/)
reset();net.down=true;await fails(()=>V(example),/Network unavailable/)
console.log('Passed true, tampered, empty, wrong-chain, inactive, stale and disagreement checks for ML-DSA-65.')

/* ---------- Bad input stops before the network ---------- */
reset()
const refuse=async(p,m)=>{calls=[];await fails(()=>V(p),m);assert.equal(calls.length,0,'a refused proof reached the network')}
await refuse({...example,publicKey:example.publicKey.slice(2)},/1,951 bytes/);await refuse({...example,signature:example.signature+'00'},/3,310 bytes/)
await refuse({...example,signature:'zz'+example.signature.slice(2)},/not valid hex/);await refuse({...example,encoding:'base64'},/Base64|bytes/)
await refuse({...example,publicKey:123},/must be text/);await refuse({...example,message:'00'.repeat(2049)},/2,049 bytes/);await refuse({...example,messageEncoding:'utf8',message:'é'.repeat(251)},/502 bytes/)
await refuse({...example,scheme:'SLH-DSA-SHA2-128s'},/Only ML-DSA-65/);await refuse({...example,context:'x'},/empty context/);await refuse({...example,version:2},/version/);await refuse({...example,type:'other'},/not supported/)
await refuse({...example,extra:1},/unknown field/);await refuse(JSON.parse(JSON.stringify(example).replace('{','{"__proto__":{"a":1},')),/unknown field/);assert.equal({}.a,undefined)
await refuse([example],/JSON/);await refuse(null,/JSON/);await refuse('{',/JSON/);await refuse(' '.repeat(25000),/too large/)
for(const s of [{seed:'00'},{secretKey:'00'},{privateKey:'00'},{note:{mnemonic:'a b'}},{type:'launch-proof-key',version:1}])await refuse({...example,...s},/key file/)
await refuse({...example,messageEncoding:'utf8',message:'pay\u202Eeno'},/hidden/)

/* ---------- Statements are bound to site, chain, purpose and token ---------- */
const now=Date.now(),tokenA='0x'+'a1'.repeat(20),tokenB='0x'+'b2'.repeat(20),s=await P.signOnce('  LayerMind reads X Layer.\r\nIn public. ',tokenA)
assert(!P.holdsSecret(s)&&JSON.stringify(s).length<P.FILE_MAX);assert.deepEqual(Object.keys(s).sort(),['context','digest','publicKey','scheme','signature','statement','type','version'])
r=await V(s);assert.equal(r.result,'valid');assert.equal(r.expired,false);assert.equal(r.text,'LayerMind reads X Layer.\nIn public.');assert.equal(r.sizes.message,32)
assert.equal(r.message,'0x'+createHash('sha256').update(r.canonical).digest('hex'));assert(r.canonical.startsWith('LayerMind.SignedStatement.v1\norigin:layermind.live\nchainId:196\npurpose:token-statement\nsubject:'+tokenA))
const change=x=>({...s,statement:{...s.statement,...x}})
await refuse(change({origin:'example.com'}),/different site/);await refuse(change({chainId:1}),/different chain/);await refuse(change({purpose:'launch'}),/purpose/);await refuse(change({subject:''}),/subject/);await refuse(change({expires:'2027-13-40T00:00:00Z'}),/UTC time/)
for(const x of [{subject:tokenB},{purpose:'public-statement',subject:''},{text:'LayerMind reads X Layer.'},{nonce:'0'.repeat(32)},{expires:'2099-01-01T00:00:00Z'}])assert.equal((await V(change(x))).result,'invalid','a moved statement must fail')
assert.equal((await P.parseProof(s,now+31*864e5)).expired,true);assert.notEqual((await P.signOnce('a')).publicKey,(await P.signOnce('a')).publicKey)
await fails(()=>P.signOnce('x'.repeat(501)),/501 bytes/);await fails(()=>P.signOnce(' '),/public text/)
// A raw signature of the same words is not a LayerMind statement.
const k=generate(),hi=enc.encode('hello');assert.equal((await V({...s,publicKey:P.toHex(k.publicKey),signature:P.toHex(sign(k.secretKey,hi))})).result,'invalid')
const xm={type:'signed-message',version:1,scheme:'ML-DSA-65',text:'hello',publicKey:P.toHex(k.publicKey),signature:P.toHex(sign(k.secretKey,P.xenoDigest('hello')))};assert.equal((await V(xm)).result,'valid');assert.equal((await V({...xm,text:'hellO'})).result,'invalid')
console.log('Passed input limits, key file refusal, canonical statement, domain, expiry and replay checks.')

/* ---------- Signed launch terms ---------- */
const creator='0x'+'c1'.repeat(20),F=xeno.factory,[salted,direct]=xeno.registries,launchTx='0x'+'1a'.repeat(32),proofTx='0x'+'2b'.repeat(32)
const str=t=>{const h=Buffer.from(t).toString('hex');return W(h.length/2)+h.padEnd(Math.ceil(h.length/64)*64,'0')}
function abi({name='Example',symbol='EX',payout=0,salt=7}={}){const tails=[str(name),str(symbol),str('https://xeno.cash/api/meta/x')],head=15*32;let at=head;const o=tails.map(t=>{const n=W(at);at+=t.length/2;return n});return '0x'+W(32)+o.join('')+W(0)+W(30000)+W(10000)+W(60n*10n**18n)+W(payout)+W(0)+W(0)+W(salt)+W(0)+W(0)+W(0)+W(at)+tails.join('')+W(0)}
const tail=b=>W(b.length)+Buffer.from(b).toString('hex').padEnd(Math.ceil(b.length/32)*64,'0')
function launch({reg=direct,signedFor=tokenA,wrap=false,bindKey=true,from=creator,keep=x=>x}={}){
 reset();const nonce=W(99),salt=reg===salted&&bindKey?P.keccak(P.fromHex(K('Xeno.LaunchSalt.v1')+P.keccak(k.publicKey).slice(2)+nonce)):7,data=abi({salt}),terms=P.keccak(P.fromHex(data)),input='0xfb011e8c'+data.slice(2)
 const mine=termsDigest({domain:reg.domain,proofs:reg.address,factory:F,creator,token:tokenA,terms}),digest=termsDigest({domain:reg.domain,proofs:reg.address,factory:F,creator,token:signedFor,terms}),key=P.keccak(k.publicKey),sg=sign(k.secretKey,P.fromHex(digest))
 const pk=tail(k.publicKey),body='0x'+digest.slice(2)+W(96)+W(96+pk.length/2)+pk+tail(sg)
 Object.assign(net.views,{[F+sel('creatorOf(address)')]:'0x'+W(creator),[F+sel('termsHashOf(address)')]:terms,[reg.address+sel('proofOf(address)')]:key+W(1798728862),[reg.address+sel('digestOf(address)')]:mine})
 net.api={address:tokenA,launchTx,proof:{tx:proofTx},recipients:[{address:tokenB,shareBps:10000,isCreator:false}]}
 net.tx={[launchTx]:{input:wrap?'0x791da4a7'+W(input.length/2-1)+input.slice(2)+'0000':input},[proofTx]:{from,to:reg.address,input:'0x5542b2d4'+nonce}}
 net.rc={[launchTx]:{status:'0x1',blockNumber:'0x10'},[proofTx]:{status:'0x1',blockNumber:'0x20',blockHash:'0x'+'44'.repeat(32),logs:[{address:reg.address,topics:[K('LaunchProven(address,address,bytes32,bytes32,bytes,bytes)'),'0x'+W(tokenA),'0x'+W(creator),key],data:body}]}};keep()
}
const T=()=>launchTerms({token:tokenA}),failed=t=>t.checks.filter(c=>!c.ok).map(c=>c.title)
for(const reg of [direct,salted])for(const wrap of [false,true]){launch({reg,wrap});const t=await T();assert.equal(t.state,'valid',failed(t).join());assert.equal(t.checks.length,5);assert.deepEqual([t.launch.name,t.launch.symbol,t.launch.feePpm,t.launch.pairName,t.launch.payout],['Example','EX',30000,'OKB',creator]);assert.equal(t.current.recipients[0].address,tokenB)}
launch({signedFor:tokenB});let t=await T();assert.equal(t.state,'invalid');assert.equal(t.title,'Invalid signature');assert(failed(t).includes('Token binding'),'a proof from another token must not be accepted')
launch({reg:salted,bindKey:false});t=await T();assert.equal(t.state,'unavailable');assert.deepEqual(failed(t),['Creator link'])
launch({from:tokenB});t=await T();assert.deepEqual(failed(t),['Creator link'])
launch({keep:()=>{const l=net.rc[proofTx].logs[0];l.data=l.data.slice(0,-300)+'11'+l.data.slice(-298)}});t=await T();assert.equal(t.state,'invalid')
launch({keep:()=>{net.answer='0x'}});t=await T();assert.equal(t.state,'unavailable')
launch({keep:()=>{net.tx[launchTx].input=net.tx[launchTx].input.replace(Buffer.from('Example').toString('hex'),Buffer.from('Exomple').toString('hex'))}});t=await T();assert.equal(t.launch,null);assert.equal(t.state,'unavailable','altered terms must not be shown as the launch terms')
launch({keep:()=>{net.rc[proofTx].status='0x0'}});assert.equal((await T()).state,'unavailable')
launch({keep:()=>{net.api=null}});t=await T();assert.equal(t.state,'unavailable');assert.equal(t.launch,null)
launch({keep:()=>{net.views[direct.address+sel('proofOf(address)')]='0x'+W(0)+W(0);net.api.proof=null}});t=await T();assert.equal(t.state,'unsigned');assert.equal(t.launch.symbol,'EX');assert.equal(t.title,'Signature not registered');assert.equal(t.detail,'Launch terms retrieved from X Layer. No post-quantum signature is registered at the checked block.');assert.equal(t.registries.length,2)
launch({keep:()=>{net.views[direct.address+sel('proofOf(address)')]='0x'+W(0)+W(0)}});assert.equal((await T()).state,'unsigned','the listing alone never proves a signature')
// The official token stays closed only while the registry is empty. A record always gets the real checks.
preparing.add(tokenA);launch({keep:()=>{net.views[direct.address+sel('proofOf(address)')]='0x'+W(0)+W(0);net.api.proof=null}});t=await T();assert.equal(t.state,'pending');assert.equal(t.launch,undefined);assert(!/verified|valid/i.test(t.title+t.detail))
launch();assert.equal((await T()).state,'valid');launch({signedFor:tokenB});assert.equal((await T()).state,'invalid');preparing.delete(tokenA)
reset();assert.equal((await T()).state,'outside');for(const x of ['','0x12','https://xeno.cash','0x'+'0'.repeat(40),null])await fails(()=>launchTerms({token:x}),/full X Layer token/)
assert.equal(findTerms('0xfb011e8c','0x'+W(1)),null)
launch({keep:()=>{net.answer='0x'+W(0)}});t=await T();assert.equal(t.state,'unavailable','two checks that disagree give no result')
launch();t=await T();assert.equal(t.title,'Quantum Verified');net.down=true;await fails(T,/Network unavailable/)
console.log('Passed signed launch terms, creator binding, copied proof, altered terms and no-proof checks.')

/* ---------- Wallet readiness ---------- */
const me='0x'+'55'.repeat(20),R=async()=>{const v=await readiness({address:me});return Object.fromEntries(v.rows.map(x=>[x.key,x.state]))}
reset();assert.deepEqual(await R(),{network:'yes',account:'unknown',legacy:'active'})
net.disabled=1;assert.deepEqual(await R(),{network:'yes',account:'unknown',legacy:'restricted'});net.enabled=0;assert.equal((await R()).legacy,'active')
net.enabled=1;net.disabled=7;assert.equal((await R()).legacy,'unknown','an unexpected answer is never read as a state')
reset();net.code[me]='0x6001';assert.equal((await R()).legacy,'unknown')
reset();net.code[me]='0xef0100'+'12'.repeat(20);assert.equal((await R()).account,'unknown','delegated code alone is not proof of post-quantum signing')
reset();net.pq=0;net.eoa=0;assert.deepEqual(await R(),{network:'no',account:'unknown',legacy:'active'})
reset();net.code[policy]='0x';assert.equal((await R()).legacy,'unknown');await fails(()=>readiness({address:'0x1'}),/full X Layer address/)
// The page starts neutral. No token result is built in, and the example is only an address that the live check must confirm.
{const ui=file('./public/quantum.js').toString();assert(!/lymind|b9219aa968f049e7bd14ce37bca82d6f82bde236/i.test(ui));for(const x of ["tab:'terms'","token:''",'Ready to verify','Verification unavailable','Verify post-quantum signatures and explore original token launch terms on X Layer.','not an assessment of the token’s security or quality'])assert(ui.includes(x),x);assert(!/Quantum Verified/.test(ui),'the verified label comes from the server result only')}
// Nothing in the module can write, sign for a wallet, store or log.
const server=file('./quantum.mjs').toString(),page=file('./public/quantum.js').toString()
assert(!/sendTransaction|sendRaw|personal_sign|signTypedData|console\.|localStorage|writeFile/.test(server+page));assert(!/fetch\((?!'\/example-proof\.json'|'https:\/\/xeno\.cash\/api\/tokens\/'\+token)/.test(server+page))
globalThis.fetch=real
console.log('Passed wallet readiness, read-only and no-storage checks for Quantum Core.')
