// MIND Shield Quantum Core. Checks ML-DSA-65 proofs with the pinned SDK and with X Layer's own verifier at one block.
// Everything here is a read. Nothing is signed or broadcast, and no proof is stored or logged.
import {check,Notice,rpc} from './rpc.mjs'
import {parseProof,ProofError,PK_LEN,SIG_LEN,SCHEME,CHAIN,fromHex,toHex,verify,encodeVerifyInput,ethCallRequest,decodeOutput,verifier,keccak,sha256} from './public/proof.js'
export const sdkCommit='82c58dda7632e152fcd47093e54093a62cacabfe'
// Mainnet upgrade height from the okx/xlayer-reth v0.0.8.2 release. The feature switch itself is read from the network.
export const upgradeBlock=79227000,settings='0x786c617965720000000000000000000000000000'
const hex=n=>'0x'+BigInt(n).toString(16),W=n=>BigInt(n).toString(16).padStart(64,'0'),sel=s=>keccak(new TextEncoder().encode(s)).slice(0,10),name=s=>keccak(new TextEncoder().encode(s))
const wait=ms=>new Promise(r=>setTimeout(r,ms)),zero='0x'+'0'.repeat(40)
const isAddr=a=>typeof a==='string'&&/^0x[0-9a-f]{40}$/i.test(a)&&!/^0x0{40}$/.test(a)
const wordAt=(h,i)=>{const w=String(h).slice(2+i*64,66+i*64);if(!/^[0-9a-f]{64}$/i.test(w))throw Error('Short answer');return BigInt('0x'+w)}
const addrAt=(h,i)=>{const n=wordAt(h,i);if(n>>160n)throw Error('Not an address');return '0x'+W(n).slice(24)}
const flag=h=>{if(!/^0x[0-9a-f]{64}$/i.test(h||''))return null;const n=BigInt(h);return n===1n?true:n===0n?false:null}
// A node can trail the one that reported the block, so a missing block is asked for again.
async function read(method,params){
 for(let n=1;;n++)try{return await rpc('x',method,params)}catch(e){if(n>=3||!(e instanceof Notice)&&!/header not found|unknown block|block not found/i.test(e.message))throw e;await wait(300*n)}
}
const call=(to,data,block)=>read('eth_call',[{to,data},block])
/* ---------- Pinned block ---------- */
export async function pin(){
 const [chain,b]=await Promise.all([read('eth_chainId',[]),read('eth_getBlockByNumber',['latest',false])])
 if(Number(chain)!==CHAIN)throw new Notice('The network node did not answer for X Layer Mainnet.')
 const block={number:Number(b?.number),hash:b?.hash,time:Number(b?.timestamp)*1000}
 if(!Number.isSafeInteger(block.number)||!/^0x[0-9a-f]{64}$/i.test(block.hash||'')||!Number.isSafeInteger(block.time))throw new Notice('X Layer returned an incomplete block. Try again.')
 if(Date.now()-block.time>180000)throw new Notice('The network node is behind. Try again in a moment.')
 return block
}
// X Layer publishes each feature switch and its values in its own configuration precompile.
async function feature(id,at){
 const h=await call(settings,sel('getFeatureEnabled(uint256)')+W(id),at),on=wordAt(h,0),n=Number(wordAt(h,2))
 if(on>1n||n>32)throw Error('Unexpected configuration')
 return {on:on===1n,values:[...Array(n)].map((_,i)=>'0x'+W(wordAt(h,3+i)))}
}
async function since(at){const h=await call(settings,sel('getConfig()'),at);return Number(wordAt(h,2))||null}
/* ---------- Verification ---------- */
// Only an exact 32-byte 1 or 0 is an answer. Empty, short or other data means the verifier did not answer.
export function readAnswer(h){try{return typeof h==='string'&&h.startsWith('0x')?decodeOutput(h)?'valid':'invalid':'unavailable'}catch{return 'unavailable'}}
async function both(publicKey,signature,message,at){
 const local=verify(publicKey,message,signature)?'valid':'invalid'
 let answer=null,mainnet='unavailable'
 try{answer=await call(ethCallRequest(new Uint8Array(PK_LEN+SIG_LEN)).to,toHex(encodeVerifyInput(publicKey,signature,message)),at);mainnet=readAnswer(answer)}catch{}
 return {local,mainnet,answer:typeof answer==='string'?answer.slice(0,130):null,result:mainnet==='unavailable'?'unavailable':mainnet===local?local:'mismatch'}
}
const why={unavailable:'X Layer did not return a verification result. The proof is unconfirmed, not invalid.',mismatch:'The local check and X Layer disagree, so this proof is not accepted.',inactive:'The ML-DSA-65 verifier is not active at this block.'}
export async function verifyProof(p){
 let proof
 try{proof=await parseProof(p?.proof)}catch(e){if(e instanceof ProofError)throw new Notice(e.code==='secret'?'This looks like a key file, so it was not checked. Keep it private and use the proof file instead.':e.message);throw e}
 const block=await pin(),at=hex(block.number)
 const [pq,from]=await Promise.all([feature(3,at).catch(()=>null),since(at).catch(()=>null)])
 const active=block.number>=upgradeBlock&&pq?.on!==false
 const r=active?await both(proof.publicKey,proof.signature,proof.message,at):{local:verify(proof.publicKey,proof.message,proof.signature)?'valid':'invalid',mainnet:'unavailable',answer:null,result:'unavailable'}
 const input=encodeVerifyInput(proof.publicKey,proof.signature,proof.message)
 return {...r,reason:!active?why.inactive:why[r.result]||null,algorithm:SCHEME,context:'empty',chainId:CHAIN,block,verifier,method:'eth_call',provider:'X Layer RPC',feature:{on:pq?pq.on:null,since:from},sdk:sdkCommit,
 format:proof.format,signed:proof.signed,text:proof.text??null,statement:proof.statement||null,canonical:proof.canonical||null,expired:proof.expired??null,
 sizes:{publicKey:PK_LEN,signature:SIG_LEN,message:proof.message.length},message:toHex(proof.message),hashes:{input:await sha256(input),publicKey:keccak(proof.publicKey)}}
}
/* ---------- Signed launch terms ---------- */
// Contracts listed at xeno.cash/docs/contracts. The first registry and the factory have verified source on Sourcify.
export const xeno={factory:'0xd8661274b6b7e4c576a18cbd797f7727d73608e4',registries:[{address:'0xddd718b23482d8f3169d995b74fbd9b90e44692f',domain:'Xeno.LaunchSignature.v1',kind:'launch'},{address:'0x149a6d8c368ed50e0e08d0c5c250bab779cad1a2',domain:'Xeno.LaunchProof.v1',kind:'creator'}]}
const proven=name('LaunchProven(address,address,bytes32,bytes32,bytes,bytes)'),launchCall='fb011e8c',saltName=name('Xeno.LaunchSalt.v1')
const clean=(v,max)=>String(v??'').replace(/[\p{C}\p{Bidi_Control}]/gu,' ').trim().slice(0,max)
const bytesAt=(h,i)=>{const o=Number(wordAt(h,i));if(o%32||o>h.length)throw Error('Bad offset');const n=Number(wordAt(h,o/32)),s=2+o*2+64;if(s+n*2>h.length)throw Error('Short data');return '0x'+h.slice(s,s+n*2)}
export function termsDigest({domain,proofs,factory,creator,token,terms}){return keccak(fromHex('0x'+name(domain).slice(2)+W(CHAIN)+[proofs,factory,creator,token].map(W).join('')+terms.slice(2)))}
// The factory stores keccak256(abi.encode(terms)). Launch data is accepted only when it hashes to that value.
export function findTerms(input,hash){
 const body=String(input).slice(2)
 for(let i=body.indexOf(launchCall);i!==-1;i=body.indexOf(launchCall,i+1)){
 if(i%2)continue
 const sizes=[body.length-i];if(i>=64){const n=Number('0x'+body.slice(i-64,i));if(n>4&&n<20000)sizes.push(n*2)}
 for(const size of sizes){const data='0x'+body.slice(i+8,i+size);if(data.length%2===0&&data.length>700&&data.length<40000&&keccak(fromHex(data))===hash)return decodeTerms(data)}
 }
 return null
}
function decodeTerms(data){
 const h='0x'+data.slice(66),text=i=>clean(new TextDecoder().decode(fromHex(bytesAt(h,i))),512)
 return {name:text(0),symbol:text(1),metadata:text(2),pair:addrAt(h,3),feePpm:Number(wordAt(h,4)),platformPpm:Number(wordAt(h,5)),target:wordAt(h,6).toString(),payout:addrAt(h,7),salt:'0x'+W(wordAt(h,10))}
}
async function listing(token){
 try{
 const r=await fetch('https://xeno.cash/api/tokens/'+token,{redirect:'error',signal:AbortSignal.timeout(6000),headers:{accept:'application/json'}})
 if(!r.ok||Number(r.headers.get('content-length')||0)>200000)return null
 const s=await r.text();if(s.length>200000)return null
 const d=JSON.parse(s),tx=v=>typeof v==='string'&&/^0x[0-9a-f]{64}$/i.test(v)?v.toLowerCase():null
 if(String(d.address).toLowerCase()!==token)return null
 return {launchTx:tx(d.launchTx),proofTx:tx(d.proof?.tx),recipients:Array.isArray(d.recipients)?d.recipients.slice(0,12).filter(r=>isAddr(r?.address)).map(r=>({address:r.address.toLowerCase(),share:Number.isFinite(r.shareBps)?r.shareBps/100:null,creator:r.isCreator===true})):[]}
 }catch{return null}
}
const pairs={[zero]:'OKB','0xb6ceceab302e2e4948951ee7843fc24e92933061':'USDC','0x779ded0c9e1022225f8e0630b35a9b54be713736':'USD₮0','0x4ae46a509f6b1d9056937ba4500cb143933d2dc8':'USDG'}
// The owner is preparing the signature for the official token. Until the registry holds a record, its check stays closed
// and says so. Once a record exists the token goes through the same checks as any other, whatever the result.
export const preparing=new Set(['0xb9219aa968f049e7bd14ce37bca82d6f82bde236'])
export async function launchTerms(p){
 check(isAddr(p?.token),'Enter a full X Layer token address.')
 const token=p.token.toLowerCase(),arg=W(token),block=await pin(),at=hex(block.number),F=xeno.factory,base={token,block,chainId:CHAIN,verifier,algorithm:SCHEME,provider:'X Layer RPC',sdk:sdkCommit,page:'https://xeno.cash/token/'+token,registries:xeno.registries.map(r=>r.address),checks:[]}
 const creator=addrAt(await call(F,sel('creatorOf(address)')+arg,at),0)
 if(creator===zero)return {...base,state:'outside',title:'Not a Xeno launch',detail:'The Xeno launch contract has no record of this token, so there are no launch terms to verify here.'}
 const [terms,source,...records]=await Promise.all([call(F,sel('termsHashOf(address)')+arg,at),listing(token),...xeno.registries.map(r=>call(r.address,sel('proofOf(address)')+arg,at))])
 check(/^0x[0-9a-f]{64}$/i.test(terms),'X Layer returned incomplete launch data. Try again.')
 const checks=base.checks,add=(ok,title,detail)=>{checks.push({ok,title,detail});return ok}
 Object.assign(base,{creator,termsHash:terms,factory:F,current:source?{recipients:source.recipients,source:'Xeno API'}:null})
 const i=records.findIndex(r=>wordAt(r,1)>0n)
 if(i<0&&preparing.has(token))return {token,block,chainId:CHAIN,checks:[],state:'pending',title:'Signature in progress',detail:'Creator signature in progress. Verification for this token opens once it is registered on X Layer.'}
 /* Terms at launch */
 let launch=null
 if(source?.launchTx){
 const [tx,rc]=await Promise.all([read('eth_getTransactionByHash',[source.launchTx]),read('eth_getTransactionReceipt',[source.launchTx])]).catch(()=>[])
 if(tx&&rc?.status==='0x1'){const t=findTerms(tx.input,terms);if(t)launch={...t,pairName:pairs[t.pair]||null,payout:t.payout===zero?creator:t.payout,tx:source.launchTx,block:Number(rc.blockNumber)}}
 }
 base.launch=launch
 if(i<0)return {...base,state:'unsigned',title:'Signature not registered',detail:launch?'Launch terms retrieved from X Layer. No post-quantum signature is registered at the checked block.':'No post-quantum signature is registered at the checked block. The launch terms could not be read this time.'}
 const reg=xeno.registries[i],keyHash='0x'+W(wordAt(records[i],0)),at2=Number(wordAt(records[i],1))*1000
 Object.assign(base,{registry:reg.address,keyHash,recordedAt:at2,proofTx:source?.proofTx||null})
 const open=detail=>({...base,state:'unavailable',title:'Verification unavailable',detail})
 if(!source?.proofTx)return open('The registry holds a record, but the transaction with the signature is not available right now. Try again in a moment.')
 const [tx,rc]=await Promise.all([read('eth_getTransactionByHash',[source.proofTx]),read('eth_getTransactionReceipt',[source.proofTx])]).catch(()=>[])
 const log=rc?.status==='0x1'&&rc.logs?.find(l=>l.address?.toLowerCase()===reg.address&&l.topics?.[0]===proven&&l.topics[1]?.toLowerCase()==='0x'+arg)
 if(!tx||!log)return open('The listed transaction does not contain the registry event for this token.')
 let pk,sg;const digest=log.data.slice(0,66)
 try{pk=fromHex(bytesAt(log.data,1),PK_LEN);sg=fromHex(bytesAt(log.data,2),SIG_LEN)}catch{return open('The proof in the registry event has an unexpected format.')}
 const want=termsDigest({domain:reg.domain,proofs:reg.address,factory:F,creator,token,terms})
 const onchain=await call(reg.address,sel('digestOf(address)')+arg,at)
 const r=await both(pk,sg,fromHex(digest),at)
 let bound
 if(reg.kind==='creator')bound=log.topics[2].toLowerCase()==='0x'+W(creator)&&tx.from?.toLowerCase()===creator&&tx.to?.toLowerCase()===reg.address
 else if(launch){
 // The launch transaction commits to the key: its salt is a hash of the key and a nonce that the record transaction reveals.
 const words=tx.input.slice(10).match(/.{64}/g)||[]
 bound=words.some(w=>keccak(fromHex(saltName+keyHash.slice(2)+w))===launch.salt)
 }else bound=null
 const covers=digest===want&&digest===onchain.toLowerCase(),keyed=keccak(pk)===keyHash&&log.topics[3].toLowerCase()===keyHash
 const good=[
 add(!!launch,'Launch terms',launch?'The launch data hashes to the value stored by the Xeno launch contract.':'The launch data could not be read, so the terms below are not shown as verified.'),
 add(covers,'Token binding',covers?'The signed digest binds chain 196, this token, its creator, the Xeno contracts and the launch terms.':'The signed digest does not match this token and its launch terms.'),
 add(keyed,'Registry key',keyed?'The public key hashes to the fingerprint stored onchain.':'The public key does not match the fingerprint stored onchain.'),
 add(bound===true,'Creator link',bound?reg.kind==='creator'?'The creator address sent the proof transaction to the registry.':'The launch transaction of the creator committed to this key.':'The link between the key and the creator could not be confirmed.'),
 add(r.result==='valid','ML-DSA-65 signature',r.result==='valid'?'The pinned SDK and X Layer both returned valid at this block.':why[r.result]||'The signature does not match.')
 ].every(Boolean)
 // A failed signature or a signature for other terms is invalid. Evidence that is missing or disagrees gives no result.
 const bad=r.result==='invalid'||!covers||!keyed
 const result=good?{state:'valid',title:'Quantum Verified',detail:'The creator’s ML-DSA-65 signature is valid and bound to these launch terms.'}
 :bad?{state:'invalid',title:'Invalid signature',detail:r.result==='invalid'?'The registered ML-DSA-65 signature did not pass verification.':'The registered signature does not match these launch terms.'}
 :{state:'unavailable',title:'Verification unavailable',detail:why[r.result]||(launch?'The signature is valid, but its link to the token creator could not be confirmed.':'The signature was read, but the launch terms it covers were not available.')}
 return {...base,...result,
 local:r.local,mainnet:r.mainnet,answer:r.answer,digest,proofBlock:Number(rc.blockNumber),proofBlockHash:rc.blockHash,proof:{publicKey:toHex(pk),signature:toHex(sg),message:digest}}
}
/* ---------- Wallet readiness ---------- */
// The policy contract address comes from X Layer's live configuration, not from a list kept here.
export async function readiness(p){
 check(isAddr(p?.address),'Enter a full X Layer address.')
 const a=p.address.toLowerCase(),block=await pin(),at=hex(block.number),arg=W(a)
 const [pq,rule,code]=await Promise.all([feature(3,at).catch(()=>null),feature(5,at).catch(()=>null),read('eth_getCode',[a,at]).catch(()=>null)])
 let policy=null,on=null,off=null,listed=null
 try{
 if(rule?.on&&rule.values.length===1){
 policy=addrAt(rule.values[0],0)
 const [pc,e,d,w]=await Promise.all([read('eth_getCode',[policy,at]),call(policy,sel('enabled()'),at),call(policy,sel('isEoaSignDisabled(address)')+arg,at),call(policy,sel('delegateWhitelist()'),at).catch(()=>null)])
 if(pc?.length>2){on=flag(e);off=flag(d);const list=w&&addrAt(w,0);if(list&&list!==zero)listed=flag(await call(list,sel('isAllowed(address)')+arg,at).catch(()=>null))}
 }
 }catch{on=off=null}
 const delegate=/^0xef0100[0-9a-f]{40}$/i.test(code||'')?'0x'+code.slice(8).toLowerCase():null,contract=!!code&&code!=='0x'&&!delegate
 const network={key:'network',title:'X Layer verifies ML-DSA-65',state:pq?pq.on?'yes':'no':'unknown',value:pq?pq.on?'Supported':'Not active':'Not verified',detail:'The network feature switch for ML-DSA-65, read from the X Layer configuration contract.',source:settings}
 const legacy=contract?{state:'unknown',value:'Contract account',detail:'This address is a contract with its own signing rules. X Layer’s key policy describes regular accounts.'}
 :rule&&!rule.on||on===false?{state:'active',value:'Can sign',detail:'The X Layer signing policy is not restricting any account at this block.'}
 :on===true&&off===false?{state:'active',value:'Can sign',detail:'The X Layer signing policy has no restriction on this address. Its standard ECDSA key works as usual.'}
 :on===true&&off===true?{state:'restricted',value:'Restricted',detail:'This address has turned off standard ECDSA signing in the X Layer signing policy.'}
 :{state:'unknown',value:'Not verified',detail:'The X Layer signing policy did not return a clear answer.'}
 return {address:a,block,chainId:CHAIN,policy,provider:'X Layer RPC',rows:[network,
 {key:'account',title:'This account uses post-quantum signing',state:'unknown',value:'Not verified',detail:'X Layer has no public read that confirms this for one account.'+(delegate?' The account delegates to '+delegate+(listed===true?', which is on X Layer’s delegate list.':listed===false?', which is not on X Layer’s delegate list.':'.')+' That alone does not show which signatures it accepts.':''),source:null},
 {key:'legacy',title:'Standard ECDSA key',...legacy,source:policy}],delegate,listed,status:'Not verified'}
}
