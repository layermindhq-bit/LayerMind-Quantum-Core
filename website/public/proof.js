// Proof formats for MIND Shield Quantum Core. The browser and the server run this same file, so both read a proof
// the same way. Signatures use the pinned X Layer SDK: FIPS 204 ML-DSA-65, pure, with an empty context.
import {PK_LEN,SIG_LEN,fromHex,toHex,verify,sign,generate,encodeVerifyInput,ethCallRequest,decodeOutput,ML_DSA_PRECOMPILE_ADDRESS_HEX as verifier} from './pqc/xlayer-sdk/ml-dsa.js'
import {keccak_256} from './pqc/noble/hashes/sha3.js'
export {PK_LEN,SIG_LEN,fromHex,toHex,verify,encodeVerifyInput,ethCallRequest,decodeOutput,verifier}
export const SCHEME='ML-DSA-65',ORIGIN='layermind.live',CHAIN=196,TEXT_MAX=500,MESSAGE_MAX=2048,FILE_MAX=24000,DAYS=30
export class ProofError extends Error{constructor(code,message){super(message);this.code=code}}
const bad=(code,message)=>{throw new ProofError(code,message)}
const utf8=new TextEncoder(),has=Object.hasOwn
export const keccak=b=>toHex(keccak_256(b))
export async function sha256(b){return toHex(new Uint8Array(await crypto.subtle.digest('SHA-256',b)))}
// Invisible and direction-changing characters can make signed text read differently from what was signed.
const hidden=/[\p{Cc}\p{Cs}\p{Co}\p{Zl}\p{Zp}\p{Bidi_Control}\u200B\u2060\uFEFF]/u
export function checkText(t){
 if(typeof t!=='string'||!t.trim())bad('malformed','Enter the public text.')
 if(!t.isWellFormed()||hidden.test(t.replace(/\n/g,'')))bad('malformed','The text contains hidden or unsupported characters.')
 if(t!==t.trim()||t!==t.normalize('NFC'))bad('malformed','The text is not in its canonical form.')
 const n=utf8.encode(t).length;if(n>TEXT_MAX)bad('malformed',`The text is ${n} bytes. The limit is ${TEXT_MAX}.`)
 return t
}
export const tidy=t=>String(t).replace(/\r\n?/g,'\n').normalize('NFC').trim()
export function bytes(v,encoding,what,size){
 if(typeof v!=='string')bad('malformed',`The ${what} must be text in ${encoding==='base64'?'Base64':'hex'}.`)
 let out
 if(encoding==='base64'){
 if(!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(v))bad('malformed',`The ${what} is not valid Base64.`)
 out=Uint8Array.from(atob(v),c=>c.charCodeAt(0))
 // One byte string has one accepted spelling.
 if(btoa(String.fromCharCode(...out))!==v)bad('malformed',`The ${what} is not canonical Base64.`)
 }else{
 if(!/^(0x)?([0-9a-fA-F]{2})*$/.test(v))bad('malformed',`The ${what} is not valid hex.`)
 out=fromHex(v)
 }
 if(size!==undefined&&out.length!==size)bad('malformed',`The ${what} is ${out.length.toLocaleString('en-US')} bytes. ML-DSA-65 needs ${size.toLocaleString('en-US')}.`)
 return out
}
function shape(o,fields,what){
 if(!o||typeof o!=='object'||Array.isArray(o))bad('malformed',`The ${what} is not a JSON object.`)
 for(const k of Object.keys(o))if(!fields.includes(k))bad('malformed',`The ${what} has an unknown field: ${k.slice(0,40)}.`)
 for(const k of fields)if(!has(o,k))bad('malformed',`The ${what} has no ${k} field.`)
}
// A key file must never leave the browser, so it is refused by name before anything else is read.
export function holdsSecret(o,depth=0){
 if(!o||typeof o!=='object')return false
 if(depth>6)return true
 return Object.keys(o).some(k=>/seed|secret|private|mnemonic|recovery|passphrase/i.test(k)||holdsSecret(o[k],depth+1))||has(o,'type')&&typeof o.type==='string'&&/key/i.test(o.type)
}
/* ---------- LayerMind statement ---------- */
export const purposes={'public-statement':'Public statement','token-statement':'Token statement'}
const isToken=a=>typeof a==='string'&&/^0x[0-9a-f]{40}$/.test(a)&&!/^0x0{40}$/.test(a)
function checkStatement(s){
 shape(s,['origin','chainId','purpose','subject','nonce','expires','text'],'statement')
 if(s.origin!==ORIGIN)bad('domain','This statement was signed for a different site, so it is not valid here.')
 if(s.chainId!==CHAIN)bad('domain','This statement was signed for a different chain. X Layer Mainnet is chain 196.')
 if(typeof s.purpose!=='string'||!has(purposes,s.purpose))bad('domain','This statement has a purpose that LayerMind does not accept.')
 if(s.purpose==='token-statement'?!isToken(s.subject):s.subject!=='')bad('domain','The statement subject does not match its purpose.')
 if(typeof s.nonce!=='string'||!/^[0-9a-f]{32}$/.test(s.nonce))bad('malformed','The statement nonce must be 16 bytes in hex.')
 if(typeof s.expires!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(s.expires)||Number.isNaN(Date.parse(s.expires))||new Date(s.expires).toISOString().slice(0,19)+'Z'!==s.expires)bad('malformed','The statement expiry must be a UTC time.')
 checkText(s.text)
}
// Every field is part of the signed bytes, so a proof cannot move to another site, chain, purpose or token.
export const canonical=s=>['LayerMind.SignedStatement.v1','origin:'+s.origin,'chainId:'+s.chainId,'purpose:'+s.purpose,'subject:'+s.subject,'nonce:'+s.nonce,'expires:'+s.expires,'text:'+JSON.stringify(s.text)].join('\n')
// The 32-byte SHA-256 digest is the message that pure ML-DSA-65 signs. This is not HashML-DSA.
export const statementDigest=async s=>fromHex(await sha256(utf8.encode(canonical(s))))
/* ---------- Xeno public message ---------- */
const word=h=>h.replace(/^0x/,'').padStart(64,'0')
export const xenoDigest=t=>keccak_256(fromHex(word(keccak(utf8.encode('Xeno.SignedMessage.v1')))+word(keccak(utf8.encode(t)))))

const scheme=o=>{
 if(typeof o.scheme!=='string'||o.scheme!==SCHEME)bad('unsupported','Only ML-DSA-65 proofs are supported.')
 if(has(o,'context')&&o.context!=='')bad('unsupported','The X Layer verifier accepts an empty context only.')
}
// Returns the exact bytes that the verifier receives. Nothing is fetched and nothing in a proof is executed.
export async function parseProof(input,now=Date.now()){
 let o=input
 if(typeof input==='string'){
 if(utf8.encode(input).length>FILE_MAX)bad('malformed','The proof file is too large. The limit is 24 KB.')
 try{o=JSON.parse(input)}catch{bad('malformed','This is not a valid JSON proof file.')}
 }
 if(!o||typeof o!=='object'||Array.isArray(o))bad('malformed','This is not a valid JSON proof file.')
 if(holdsSecret(o))bad('secret','This looks like a key file. It was not sent. Keep it private and use the proof file instead.')
 if(!['layermind-proof','signed-message','ml-dsa-proof'].includes(o.type))bad('unsupported','This proof format is not supported.')
 if(o.version!==1)bad('unsupported','This proof version is not supported.')
 scheme(o)
 if(o.type==='layermind-proof'){
 shape(o,['type','version','scheme','context','digest','statement','publicKey','signature'],'proof file')
 if(o.digest!=='SHA-256')bad('unsupported','This digest method is not supported.')
 checkStatement(o.statement)
 return {format:'LayerMind statement v1',publicKey:bytes(o.publicKey,'hex','public key',PK_LEN),signature:bytes(o.signature,'hex','signature',SIG_LEN),message:await statementDigest(o.statement),signed:'SHA-256 digest of the canonical statement, signed as the ML-DSA message',text:o.statement.text,statement:{...o.statement},canonical:canonical(o.statement),expired:Date.parse(o.statement.expires)<=now}
 }
 if(o.type==='signed-message'){
 shape(o,['type','version','scheme','text','publicKey','signature'],'proof file');checkText(o.text)
 return {format:'Xeno signed message v1',publicKey:bytes(o.publicKey,'hex','public key',PK_LEN),signature:bytes(o.signature,'hex','signature',SIG_LEN),message:xenoDigest(o.text),signed:'Keccak-256 digest with the Xeno.SignedMessage.v1 domain',text:o.text}
 }
 shape(o,['type','version','scheme','context','encoding','messageEncoding','message','publicKey','signature'],'proof file')
 if(!['hex','base64'].includes(o.encoding))bad('unsupported','Keys and signatures must be hex or Base64.')
 if(!['utf8','hex','base64'].includes(o.messageEncoding))bad('unsupported','The message must be text, hex or Base64.')
 const message=o.messageEncoding==='utf8'?utf8.encode(checkText(o.message)):bytes(o.message,o.messageEncoding,'message')
 if(message.length>MESSAGE_MAX)bad('malformed',`The message is ${message.length.toLocaleString('en-US')} bytes. The limit is ${MESSAGE_MAX.toLocaleString('en-US')}.`)
 return {format:'ML-DSA proof v1',publicKey:bytes(o.publicKey,o.encoding,'public key',PK_LEN),signature:bytes(o.signature,o.encoding,'signature',SIG_LEN),message,signed:'The message bytes, without a hash',text:o.messageEncoding==='utf8'?o.message:null}
}
export const rawProof=(publicKey,signature,message,encoding='hex',messageEncoding='hex')=>({type:'ml-dsa-proof',version:1,scheme:SCHEME,context:'',encoding,messageEncoding,message,publicKey,signature})
// A key pair lives only inside this call. It is never stored, shown, exported or sent, and its bytes are overwritten after one use.
export async function signOnce(text,subject='',now=Date.now()){
 const nonce=toHex(crypto.getRandomValues(new Uint8Array(16))).slice(2)
 const statement={origin:ORIGIN,chainId:CHAIN,purpose:subject?'token-statement':'public-statement',subject:subject.toLowerCase(),nonce,expires:new Date(now+DAYS*864e5).toISOString().slice(0,19)+'Z',text:tidy(text)}
 checkStatement(statement)
 const digest=await statementDigest(statement),{publicKey,secretKey}=generate()
 try{
 const signature=sign(secretKey,digest)
 if(!verify(publicKey,digest,signature))bad('malformed','The signature could not be checked. Try again.')
 return {type:'layermind-proof',version:1,scheme:SCHEME,context:'',digest:'SHA-256',statement,publicKey:toHex(publicKey),signature:toHex(signature)}
 }finally{secretKey.fill(0)}
}
