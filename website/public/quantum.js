'use strict'
// MIND Shield Quantum Core: ML-DSA-65 proofs, launch terms and account readiness on X Layer.
// Proofs are parsed here first, so a key file or a malformed proof never leaves the browser.
marks.atom='<ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(45 12 12)"/>|<ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(-45 12 12)"/>|<circle cx="12" cy="12" r="1.500"/>'
marks.pen='M4 20h16|M6.500 15.500l1-3.500L15.500 4l2.500 2.500-8 8z';marks.ok='<circle cx="12" cy="12" r="9"/>|M8 12.300l2.800 2.700L16 9.500';marks.down='M12 4v11|M7.500 11l4.500 4.500 4.500-4.500|M5 20h14';marks.eye='M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z|<circle cx="12" cy="12" r="2.800"/>'
// A public Xeno launch with a registered signature. It is only an address: the result always comes from the live check.
const qcExample={token:'0x69d144e18322b8e128c881f0947c76d4001fc9e9',symbol:'XENO'}
const qcManual=()=>({message:'',messageEncoding:'utf8',encoding:'hex',publicKey:'',signature:''})
const q={tab:'terms',file:null,text:'',subject:'',signed:null,manual:qcManual(),token:'',down:'',busy:false,error:'',job:0,view:null,result:null,terms:null,tamper:null,full:false,address:'',ready:null,readyBusy:false,readyError:'',readyJob:0}
const qcLive=()=>page==='shield'&&$('.qc'),qcN=n=>Number(n).toLocaleString('en-US')
const qcLib=()=>import('/proof.js')
const qcBlock=b=>shOut('https://web3.okx.com/explorer/x-layer/evm/block/'+b.number,qcN(b.number)+' ↗'),qcAt=b=>new Date(b.time).toISOString().slice(0,19).replace('T',' ')+' UTC'
const qcOld=b=>Date.now()-b.time>600000
function openQuantum(){
 document.title='LayerMind · MIND SHIELD — Quantum Core'
 window.scrollTo(0,0)
 main.innerHTML=`<section class="sh qc"><div class="lqTop"><div><span class="lqEyebrow">MIND SHIELD — Quantum Core</span><h1>Verify beyond today<em>.</em></h1><p>Post-quantum proof verification on X Layer.</p></div><div class="qcChain">${label('x-layer')}<span>Mainnet</span><span>Chain 196</span></div></div>
 ${shNav('quantum')}
 <div class="lqStats">${[['liquidity','Network','X Layer'],['pen','Signature scheme','ML-DSA-65'],['eye','Verification','Read-only']].map(([m,t,v])=>`<div class="tile">${art(marks[m])}<div><span>${t}</span><b>${v}</b></div></div>`).join('')}</div>
 <div class="shGrid"><section class="tile shSim" id="qcTool" aria-label="Quantum proof verifier"></section><section class="tile shMind" id="qcOut" aria-label="Verification result" aria-live="polite"></section></div>
 <div class="qcCards"><section class="tile" id="qcReady" aria-label="Wallet readiness"></section><section class="tile" id="qcTerms" aria-label="Signed launch terms"></section><section class="tile" id="qcSay" aria-label="MIND analysis"></section></div>
 <p class="lqFoot">${art(marks.info)}<span>Every result links to its block on X Layer. <a href="#docs/quantum">How Quantum Core works</a></span></p></section>`
 if(!q.address)q.address=accounts.get('x-layer')?.address||''
 paintQuantum()
 main.animate([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],motion()?300:0)
}
function paintQuantum(){if(!qcLive())return;paintQcTool();paintQcOut();paintQcReady();paintQcTerms();paintQcSay()}
function refreshQuantum(){
 const a=accounts.get('x-layer')?.address||'';if(a===q.owner)return
 // A result for one account is never shown for another.
 Object.assign(q,{owner:a,address:a,ready:null,readyError:'',readyBusy:false,readyJob:q.readyJob+1})
 if(qcLive())paintQcReady()
}
/* ---------- Verifier ---------- */
const qcTabs=[['terms','Launch terms'],['file','Proof file'],['text','Public message'],['manual','Manual input']]
function qcClear(){q.job++;Object.assign(q,{busy:false,error:'',down:'',view:null,result:null,terms:null,tamper:null})}
const qcFacts=(...extra)=>[['Algorithm','ML-DSA-65'],['Public key','1,952 bytes'],['Signature','3,309 bytes'],...extra].map(([k,v])=>`<span>${k}</span><div class="lqBox">${esc(v)}</div>`).join('')
function paintQcTool(){
 const host=$('#qcTool');if(!host)return
 const head=`<h2>Quantum Proof Verifier</h2><div class="lqTabs shTabs qcTabs" role="group" aria-label="Proof input">${qcTabs.map(([k,t])=>`<button data-qc-tab="${k}" aria-pressed="${q.tab===k}">${t}</button>`).join('')}</div>`
 const go=(t,ready=true)=>`<p class="error" role="status">${esc(q.error)}</p><button class="black lqGo" id="qcGo" ${q.busy||!ready?'disabled':''}>${art(marks.play)}${q.busy?'Checking on X Layer…':t}</button>`
 const note=t=>`<p class="lqHint">${t}</p>`,share='Verifying sends this public proof to LayerMind and an X Layer RPC node. No wallet signature is needed.'
 let body
 if(q.tab==='file'){
 body=`<div class="lqForm"><span>Proof</span>${q.file?`<div class="lqBox qcFile">${art(marks.codefile||marks.info)}<span title="${esc(q.file.name)}">${esc(q.file.name)}</span><button type="button" id="qcDrop" aria-label="Remove proof file">×</button></div>`:`<label class="lqBox qcPick"><input type="file" id="qcFile" accept=".json,application/json">${art(marks.plus)}<span>Choose a proof file</span></label>`}${qcFacts(...(q.file?[['Format',q.file.format]]:[]))}</div>${go('Verify on mainnet',!!q.file)}${note(share+(q.file?'':' <button type="button" id="qcExample">Load the official test vector</button>'))}`
 }else if(q.tab==='text'){
 body=`<div class="lqForm"><label for="qcText">Message</label><div><textarea id="qcText" rows="4" placeholder="Public text, up to 500 bytes">${esc(q.text)}</textarea><small class="qcCount" id="qcCount"></small></div><label for="qcSubject">Token</label><input id="qcSubject" autocomplete="off" spellcheck="false" maxlength="42" placeholder="Optional · 0x… token this is about" value="${esc(q.subject)}">${q.signed?`<span>Proof</span><div class="lqBox qcFile">${art(marks.ok)}<span>Signed once in this browser</span><button type="button" id="qcSave" aria-label="Download proof file">${art(marks.down)}</button></div>`:''}</div>
 ${q.signed?go('Verify on mainnet'):`<p class="error" role="status">${esc(q.error)}</p><button class="black lqGo" id="qcSign" ${q.busy?'disabled':''}>${art(marks.pen)}${q.busy?'Signing…':'Sign once in this browser'}</button>`}${note(q.signed?share:'Creates a one-time key in memory, signs, then clears it. It is separate from your wallet. The result shows that this text was signed with that key, not who wrote it or when.')}`
 }else if(q.tab==='terms'){
 body=`<div class="lqForm"><label for="qcToken">Token address</label><input id="qcToken" autocomplete="off" spellcheck="false" maxlength="42" placeholder="0x…" value="${esc(q.token)}"><span>Network</span><div class="lqBox">X Layer Mainnet</div><span>Launch source</span><div class="lqBox">Xeno launch contracts</div><span>Signature</span><div class="lqBox">ML-DSA-65</div></div>${go('Check token')}${note(`Works with any token launched on Xeno. Example: <button type="button" id="qcTry">$${qcExample.symbol}</button>`)}`
 }else{
 const m=q.manual,pick=(id,k,list)=>`<select id="${id}" data-qc="${k}">${list.map(([v,t])=>`<option value="${v}" ${m[k]===v?'selected':''}>${t}</option>`).join('')}</select>`,area=(id,k,ph,rows=2)=>`<textarea id="${id}" data-qc="${k}" rows="${rows}" spellcheck="false" placeholder="${ph}">${esc(m[k])}</textarea>`
 body=`<div class="lqForm"><label for="qcMe">Message type</label>${pick('qcMe','messageEncoding',[['utf8','Text'],['hex','Hex'],['base64','Base64']])}<label for="qcM">Message</label>${area('qcM','message','The exact message that was signed')}<label for="qcEn">Key format</label>${pick('qcEn','encoding',[['hex','Hex'],['base64','Base64']])}<label for="qcPk">Public key</label>${area('qcPk','publicKey','1,952 bytes')}<label for="qcSg">Signature</label>${area('qcSg','signature','3,309 bytes')}</div>${go('Verify on mainnet')}${note(share+' Use a public key only.')}`
 }
 host.innerHTML=head+`<form class="shForm" novalidate>${body}</form>`
 host.querySelectorAll('[data-qc-tab]').forEach(b=>b.onclick=()=>{if(q.tab===b.dataset.qcTab)return;q.tab=b.dataset.qcTab;qcClear();paintQcTool();paintQcOut();paintQcTerms();paintQcSay();host.querySelector('[data-qc-tab="'+q.tab+'"]').focus({preventScroll:true})})
 const fail=e=>{q.error=e.message;paintQcTool()}
 const edit=()=>{if(q.view||q.busy||q.error||q.down){const t=q.busy;qcClear();paintQcOut();paintQcTerms();paintQcSay();host.querySelector('.error').textContent='';if(t)$('#qcGo').disabled=false}}
 const on=(id,f)=>{const el=$(id);if(el)f(el)}
 on('#qcFile',el=>el.onchange=async()=>{const f=el.files[0];if(!f)return;qcClear();try{const {FILE_MAX}=await qcLib();if(f.size>FILE_MAX)throw Error('The proof file is too large. The limit is 24 KB.');await qcLoad(f.name,await f.text())}catch(e){return fail(e)}paintQuantum();$('#qcGo').focus({preventScroll:true})})
 on('#qcDrop',el=>el.onclick=()=>{q.file=null;qcClear();paintQuantum()})
 on('#qcExample',el=>el.onclick=async()=>{el.disabled=true;try{const r=await fetch('/example-proof.json');if(!r.ok)throw Error('The example did not load. Try again.');await qcLoad('wycheproof-ml-dsa-65-tc1.json',await r.text());qcClear();paintQuantum()}catch(e){fail(e)}})
 on('#qcText',el=>{const n=$('#qcCount'),count=()=>{const k=new TextEncoder().encode(el.value).length;n.textContent=qcN(k)+' / 500 bytes';n.classList.toggle('over',k>500)};count();el.oninput=()=>{q.text=el.value;count();if(q.signed){q.signed=null;qcClear();const at=el.selectionStart;paintQuantum();const t=$('#qcText');t.focus({preventScroll:true});t.setSelectionRange(at,at)}else edit()}})
 on('#qcSubject',el=>el.oninput=()=>{q.subject=el.value.trim();if(q.signed){q.signed=null;qcClear();paintQuantum();$('#qcSubject').focus({preventScroll:true})}else edit()})
 on('#qcSave',el=>el.onclick=()=>qcDownload('layermind-proof.json',q.signed))
 on('#qcToken',el=>el.oninput=()=>{q.token=el.value.trim();edit()})
 on('#qcTry',el=>el.onclick=()=>{q.token=qcExample.token;runTerms()})
 host.querySelectorAll('[data-qc]').forEach(x=>x.oninput=()=>{q.manual[x.dataset.qc]=x.value;edit()})
 host.querySelector('form').onsubmit=async e=>{
 e.preventDefault();if(q.busy)return
 if(q.tab==='terms')return runTerms()
 if(q.tab==='text'&&!q.signed){
 qcClear();const n=q.job;q.busy=true;paintQcTool();await pause(30)
 try{const {signOnce}=await qcLib();if(q.subject&&!shAddr(q.subject))throw Error('Enter the full token address, or leave it empty.');const s=await signOnce(q.text,q.subject);if(n!==q.job)return;q.signed=s}catch(x){if(n!==q.job)return;q.error=x.message}
 q.busy=false;if(qcLive())paintQuantum();return
 }
 if(q.tab==='manual'){const m=q.manual,strip=v=>v.replace(/\s+/g,''),{rawProof,tidy}=await qcLib();return runProof(rawProof(strip(m.publicKey),strip(m.signature),m.messageEncoding==='utf8'?tidy(m.message):strip(m.message),m.encoding,m.messageEncoding))}
 runProof(q.tab==='file'?q.file.proof:q.signed)
 }
}
async function qcLoad(name,text){const {parseProof}=await qcLib(),v=await parseProof(text);q.file={name:name.slice(0,80),proof:JSON.parse(text),format:v.format}}
async function runProof(proof){
 qcClear();const n=q.job;q.busy=true;q.again=()=>runProof(proof);paintQuantum()
 try{const {parseProof}=await qcLib();await parseProof(proof)}catch(e){if(n!==q.job)return;q.error=e.message;q.busy=false;return paintQuantum()}
 if(n!==q.job)return
 try{const r=await post('quantum',{proof});if(n!==q.job)return;q.result=r;q.proof=proof;q.view='proof'}catch(e){if(n!==q.job)return;q.down=e.message||'The check did not finish.'}
 q.busy=false;paintQuantum();qcShow()
}
async function runTerms(){
 q.tab='terms';qcClear();const n=q.job
 if(!shAddr(q.token)){q.error='Enter the full token address.';return paintQuantum()}
 q.busy=true;q.again=runTerms;paintQuantum()
 try{const r=await post('launch-terms',{token:q.token});if(n!==q.job)return;q.terms=r;q.view='terms'}catch(e){if(n!==q.job)return;q.down=e.message||'The check did not finish.'}
 q.busy=false;paintQuantum();qcShow()
}
// On a narrow screen the result sits below the form.
function qcShow(){const el=$('#qcOut');if(el&&matchMedia('(max-width:1100px)').matches)el.scrollIntoView({block:'start'})}
function qcStart(){if(q.tab!=='terms'){q.tab='terms';qcClear();paintQuantum()}const el=$('#qcToken');$('#qcTool').scrollIntoView({behavior:motion()?'smooth':'auto',block:'nearest'});el.focus({preventScroll:true})}
// The same proof with one changed byte must be refused by X Layer.
async function runTamper(b){
 const src=q.view==='terms'?q.terms.proof:{publicKey:null,message:q.result.message},n=q.job;b.disabled=true;b.textContent='Checking on X Layer…'
 try{
 const {rawProof,parseProof,fromHex,toHex}=await qcLib()
 let pk=src.publicKey,sg=src.signature;if(!pk){const v=await parseProof(q.proof);pk=toHex(v.publicKey);sg=toHex(v.signature)}
 let m=fromHex(src.message);if(m.length)m[m.length-1]^=1;else{const s=fromHex(sg);s[0]^=1;sg=toHex(s)}
 const r=await post('quantum',{proof:rawProof(pk,sg,toHex(m))});if(n!==q.job)return;q.tamper=r
 }catch(e){if(n!==q.job)return;toast(e.message)}
 if(qcLive())paintQcOut()
}
function qcDownload(name,data){const u=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)+'\n'],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),10000)}
/* ---------- Result ---------- */
const qcWord={valid:'Valid',invalid:'Not valid',unavailable:'No answer'}
const qcRow=(k,v)=>`<div><dt>${k}</dt><dd>${v}</dd></div>`
const qcTamper=()=>!q.tamper?'':`<p class="qcTest">${art(marks.ok)}<span>${q.tamper.result==='invalid'?'<b>One byte changed: Invalid signature.</b> X Layer refused the altered proof at block '+qcBlock(q.tamper.block)+'.':'<b>One byte changed: '+(q.tamper.result==='unavailable'?'Verification unavailable':'Unexpected result')+'.</b> Run the test again.'}</span></p>`
function paintQcOut(){
 const host=$('#qcOut');if(!host)return
 const wrap=(inner,acts='')=>{host.innerHTML=`<h2>${q.tab==='terms'?'Launch Verification':'Proof Verification'}</h2><div class="shBody">${shMascot}<div class="shText">${inner}</div></div>${acts}`}
 if(q.down){wrap(`<h3 class="shBadge unknown">${art(marks.info)}Verification unavailable</h3><p>The check did not finish, so there is no result for this ${q.tab==='terms'?'token':'proof'}.</p><p class="lqNote">${esc(q.down)}</p><button class="black qcCta" id="qcAgain">Try again</button>`);$('#qcAgain').onclick=()=>q.again();return}
 if(!q.view){
 wrap(q.busy?`<h3 class="shBadge">${art(marks.atom)}Checking on X Layer</h3><p>${q.tab==='terms'?'Reading the launch terms and the signature registry at one block.':'Checking the signature with the X Layer SDK and the network’s own verifier at one block.'}</p>`
 :`<h3 class="shBadge">${art(marks.atom)}Ready to verify</h3><p>Verify post-quantum signatures and explore original token launch terms on X Layer.</p><button class="black qcCta" id="qcStart">Verify launch terms</button>`)
 if(!q.busy)$('#qcStart').onclick=qcStart
 return
 }
 if(q.view==='terms')return paintQcLaunch(wrap)
 const r=q.result,ok=r.result==='valid',late=ok&&r.expired
 const badge=ok?late?'Signature valid · statement expired':'Signature valid':r.result==='invalid'?'Invalid signature':'Verification unavailable',cls=ok?late?'review':'good':r.result==='invalid'?'high':'unknown'
 const line=ok?late?'The signature matches, and the statement passed its own expiry date.':'This signature matches the public key and these exact bytes.':r.result==='invalid'?'The proof is well formed, but the signature does not match this key and message.':r.reason
 wrap(`<h3 class="shBadge ${cls}">${art(ok?marks.ok:r.result==='invalid'?marks.warn:marks.info)}${badge}</h3><p>${esc(line)}</p>${r.text?`<blockquote>${esc(r.text)}</blockquote>`:''}<div class="shEvidence"><b>Proof evidence</b><dl class="qcDl">${qcRow('Local check',qcWord[r.local])}${qcRow('Mainnet check',qcWord[r.mainnet])}${qcRow('Block',qcBlock(r.block))}${qcRow('Block time',qcAt(r.block)+(qcOld(r.block)?' · earlier check':''))}${qcRow('Verifier',shOut(shLink('address',r.verifier,'x-layer'),esc(short(r.verifier))+' ↗'))}${qcRow('Method','eth_call, read-only')}${r.statement?qcRow('Purpose',r.statement.purpose==='token-statement'?'Token statement · '+esc(short(r.statement.subject)):'Public statement')+qcRow('Expires',esc(r.statement.expires.replace('T',' ').replace('Z',' UTC'))):''}</dl>
 <details><summary>Exact signed bytes</summary><p>${esc(r.signed)} · ${qcN(r.sizes.message)} bytes</p><code>${esc(r.message)}</code>${r.canonical?`<p>Canonical statement</p><code>${esc(r.canonical)}</code>`:''}<p>SHA-256 of the full verifier input</p><code>${esc(r.hashes.input)}</code><p>X Layer answer</p><code>${esc(r.answer||'No data')}</code></details></div>${qcTamper()}`,
 qcActs(ok))
 qcBind('layermind-verification-receipt.json',()=>qcReceipt(r))
}
const qcActs=ok=>`<div class="shActs"><button class="black" id="qcGet">${art(marks.down)}Download receipt</button>${ok?`<button id="qcTest">${art(marks.swap||marks.play)}Test a changed byte</button>`:''}</div><label class="shAck"><input type="checkbox" id="qcFull" ${q.full?'checked':''}><span>Include the public key, signature and message in the receipt</span></label>`
function qcBind(name,make){
 const g=$('#qcGet'),t=$('#qcTest'),f=$('#qcFull')
 if(g)g.onclick=()=>qcDownload(name,make());if(t)t.onclick=()=>runTamper(t);if(f)f.onchange=()=>{q.full=f.checked}
}
const qcBase=r=>({version:1,createdBy:'layermind.live',chainId:r.chainId,network:'X Layer Mainnet',block:{number:r.block.number,hash:r.block.hash,time:qcAt(r.block)},verifier:r.verifier,method:'eth_call (read-only, not a transaction)',algorithm:'ML-DSA-65',context:'empty',input:'publicKey (1952 bytes) || signature (3309 bytes) || message',sdk:{repository:'https://github.com/okx/xlayer-sdk',commit:r.sdk}})
const qcPublic=p=>q.full?{publicProof:p}:{}
const qcReceipt=r=>({schema:'layermind.verification-receipt',...qcBase(r),result:r.result,localCheck:r.local,mainnetCheck:r.mainnet,mainnetAnswer:r.answer,signedContent:r.signed,messageBytes:r.sizes.message,inputSha256:r.hashes.input,publicKeyKeccak256:r.hashes.publicKey,...(r.statement?{statementExpired:r.expired}:{}),...qcPublic(q.proof)})
/* ---------- Launch terms ---------- */
const qcPct=n=>Number((n/1e4).toFixed(4))+'%'
const qcAddr=a=>shOut(shLink('address',a,'x-layer'),esc(short(a))+' ↗'),qcTx=h=>shOut(shLink('tx',h,'x-layer'),esc(short(h))+' ↗')
const qcSame=t=>{const r=t.current?.recipients;return !r?.length||!t.launch?null:r.length===1&&r[0].address===t.launch.payout}
const qcTone={valid:'good',unsigned:'',pending:'',outside:'',invalid:'high',unavailable:'unknown'}
function paintQcLaunch(wrap){
 const t=q.terms,l=t.launch,ok=t.state==='valid',now=t.current?.recipients||[],same=qcSame(t),code=v=>`<code tabindex="0">${esc(v)}</code>`
 wrap(`<h3 class="shBadge ${qcTone[t.state]}">${art(ok?marks.ok:t.state==='invalid'?marks.warn:marks.info)}${esc(t.title)}</h3><p>${esc(t.detail)}</p>
 ${t.state==='unsigned'?'<p class="lqNote">Registering a signature is optional. This status is not an assessment of the token’s security or quality.</p>':''}
 ${l?`<div class="shEvidence"><b>Original Launch Terms</b><dl class="qcDl">${[['Token',esc(l.name)+' ($'+esc(l.symbol)+')'],['Trading Pair',esc(l.symbol)+' / '+(l.pairName?esc(l.pairName):qcAddr(l.pair))],['Total Trading Fee',qcPct(l.feePpm)],['Creator Fee',qcPct(l.feePpm-l.platformPpm)],['Platform Fee',qcPct(l.platformPpm)],['Fee Recipient',qcAddr(l.payout)],['Creator Address',qcAddr(t.creator)],['Launch Transaction',qcTx(l.tx)]].map(x=>qcRow(...x)).join('')}</dl></div>`:''}
 ${l&&now.length?`<div class="shEvidence"><b>Current configuration</b><p class="qcSub">${same?'The fee recipient is the same as at launch.':'Current recipients differ from the payout address set at launch.'} Reported by Xeno.</p><dl class="qcDl">${now.map((x,i)=>qcRow(now.length>1?'Recipient '+(i+1):'Fee Recipient',qcAddr(x.address)+(x.share==null?'':' · '+x.share+'%'))).join('')}</dl></div>`:''}
 ${['outside','pending'].includes(t.state)?`<dl class="qcDl">${qcRow('Checked block',qcBlock(t.block))}</dl>`:`<div class="shEvidence qcMore"><details><summary>Verification Details</summary>
 ${t.checks.length?`<ul class="qcChecks">${t.checks.map(c=>`<li class="${c.ok?'yes':'no'}">${art(c.ok?marks.ok:marks.warn)}<span><b>${esc(c.title)} · ${c.ok?'Confirmed':'Not confirmed'}</b>${esc(c.detail)}</span></li>`).join('')}</ul>`:''}
 <dl class="qcDl">${qcRow('Checked block',qcBlock(t.block))}${qcRow('Block time',qcAt(t.block))}${t.registry?qcRow('Registry',qcAddr(t.registry)):qcRow('Registries checked',t.registries.map(qcAddr).join('<br>'))}${t.proofTx&&t.proofBlock?qcRow('Signature transaction',qcTx(t.proofTx)):''}${t.proofBlock?qcRow('Recorded block',qcN(t.proofBlock)):''}${qcRow('Algorithm',esc(t.algorithm)+' (FIPS 204)')}${qcRow('Verifier',qcAddr(t.verifier))}${qcRow('Token contract',qcAddr(t.token))}${t.proof?'':qcRow('Public key',t.keyHash?'Not available':'Not registered')+qcRow('Signature',t.keyHash?'Not available':'Not registered')}</dl>
 ${t.proof?`<p>Public key · 1,952 bytes</p>${code(t.proof.publicKey)}<p>Signature · 3,309 bytes</p>${code(t.proof.signature)}<p>Signed digest</p>${code(t.digest)}`:''}
 <p>Data sources: launch terms, registry and verifier from X Layer. Transaction hashes and current recipients from Xeno.</p></details></div>`}${qcTamper()}`,
 `${ok?qcActs(true):''}${['outside','pending'].includes(t.state)?'':`<p class="lqNote qcLinks">${shOut(t.page,'View token on Xeno ↗')}</p>`}`)
 qcBind('launch-terms-receipt.json',()=>({schema:'layermind.launch-terms-receipt',...qcBase(t),result:t.state,token:t.token,creator:t.creator,termsAtLaunch:{name:l.name,symbol:l.symbol,pair:l.pair,feePpm:l.feePpm,platformFeePpm:l.platformPpm,feeRecipient:l.payout},launchTransaction:l.tx,registry:t.registry,proofTransaction:t.proofTx,proofBlock:{number:t.proofBlock,hash:t.proofBlockHash},signedDigest:t.digest,publicKeyKeccak256:t.keyHash,localCheck:t.local,mainnetCheck:t.mainnet,checks:t.checks,...qcPublic(t.proof)}))
}
/* ---------- Cards ---------- */
function paintQcReady(){
 const host=$('#qcReady');if(!host)return
 const r=q.ready,mark={yes:marks.ok,active:marks.info,restricted:marks.warn,no:marks.warn,unknown:marks.info}
 host.innerHTML=`<h2>Wallet Readiness</h2><form><label for="qcAddr">Your X Layer address</label><input id="qcAddr" autocomplete="off" spellcheck="false" maxlength="42" placeholder="0x… or connect your wallet" value="${esc(q.address)}"><p class="error" role="status">${esc(q.readyError)}</p>
 ${r?`<ul class="qcRows">${r.rows.map(x=>`<li class="${x.state}">${art(mark[x.state])}<details><summary><span>${esc(x.title)}</span><b>${esc(x.value)}</b></summary><p>${esc(x.detail)}${x.source?' '+shOut(shLink('address',x.source,'x-layer'),'Source ↗'):''}</p></details></li>`).join('')}</ul><p class="lqNote">Block ${qcBlock(r.block)} · ${shOut(shLink('address',r.address,'x-layer'),'Open account ↗')}</p>`:`<dl class="qcDl">${qcRow('Account status',q.readyBusy?'Checking…':'Not checked')}</dl>`}
 <button class="lqGo" ${q.readyBusy?'disabled':''}>${q.readyBusy?'Checking…':r?'Check again':'Check wallet'}</button></form>`
 const el=$('#qcAddr');el.oninput=()=>{q.address=el.value.trim();if(q.ready||q.readyError||q.readyBusy){Object.assign(q,{ready:null,readyError:'',readyBusy:false,readyJob:q.readyJob+1});const at=el.selectionStart;paintQcReady();const x=$('#qcAddr');x.focus({preventScroll:true});x.setSelectionRange(at,at)}}
 host.querySelector('form').onsubmit=async e=>{
 e.preventDefault();if(q.readyBusy)return
 if(!q.address&&!accounts.get('x-layer'))return wallets(()=>modal.close(),'x-layer')
 if(!shAddr(q.address)){q.readyError='Enter your full address.';return paintQcReady()}
 const n=++q.readyJob;Object.assign(q,{readyBusy:true,ready:null,readyError:''});paintQcReady()
 try{const v=await post('readiness',{address:q.address});if(n!==q.readyJob)return;q.ready=v}catch(x){if(n!==q.readyJob)return;q.readyError=x.message}
 q.readyBusy=false;if(qcLive())paintQcReady()
 }
}
function paintQcTerms(){
 const host=$('#qcTerms');if(!host)return
 const t=q.view==='terms'?q.terms:null,l=t?.launch
 host.innerHTML=`<h2>Signed Launch Terms</h2>${t?`<div class="qcToken">${l?badge('x-layer',t.token,l.symbol):''}<span><b>${l?'$'+esc(l.symbol):'Token'}</b><small>${esc(short(t.token))}</small></span><em class="${qcTone[t.state]}">${esc(t.title)}</em></div>${l?`<dl class="qcDl">${qcRow('Total Trading Fee',qcPct(l.feePpm))}${qcRow('Fee Recipient at launch',qcAddr(l.payout))}${qcRow('Checked block',qcBlock(t.block))}</dl>`:''}`
 :'<p class="qcIntro">Read the fees and recipient set at launch, and see if the creator registered an ML-DSA-65 signature for them.</p><dl class="qcDl">'+qcRow('Coverage','Xeno launches')+qcRow('Token',q.busy&&q.tab==='terms'?'Checking…':'Not selected')+'</dl>'}<button class="lqGo" id="qcLook">${t?'Check another token':'Choose a token'}</button>`
 $('#qcLook').onclick=()=>{if(t){q.token='';qcClear();paintQuantum()}qcStart()}
}
function paintQcSay(){
 const host=$('#qcSay');if(!host)return
 const r=q.view==='proof'?q.result:null,t=q.view==='terms'?q.terms:null,moved=t&&qcSame(t)===false?' Current fee recipients differ from the payout address set at launch, so review both.':''
 const say=q.down?'The check could not be completed, so there is no conclusion to draw. Try again in a moment.'
 :t?{valid:'The creator’s signature matches the terms set at launch, and X Layer confirms it.'+moved+' This confirms what was signed at launch, not the token’s security or quality.',unsigned:'The launch terms are public on X Layer, and no signature is registered for them.'+moved+' This describes the registry only. It is not a view on security or quality.',pending:'No signature is registered for this token yet. Its creator is preparing one, and the full check opens here once it is recorded on X Layer.',outside:'This check covers tokens launched through Xeno. For security signals on other tokens, open the Terminal.',invalid:'The registered signature does not verify these launch terms. Rely on the onchain launch transaction, and check the details on Xeno.',unavailable:'Some of the evidence was not available, so the signature status is open. Try again in a moment.'}[t.state]
 :r?{valid:r.statement?'These exact words were signed with the matching key for LayerMind on X Layer. A copy for another site, chain or token would fail.':'These exact bytes were signed with the matching key. Any change to them would fail this check.',invalid:'The key, signature and message do not belong together. Ask for the original proof file and compare the text.',mismatch:'Two checks gave different answers, so there is no confirmed result.',unavailable:'X Layer gave no result this time. Run the check again before you draw a conclusion.'}[r.result]
 :q.busy?'Reading the evidence from X Layer…':'Run a check and MIND explains what the evidence shows, in plain language.'
 host.innerHTML=`<h2>MIND Analysis</h2><div class="qcSay"><img src="/mind.webp" alt="" width="92"><p>${esc(say)}</p></div><a class="btn lqGo" href="#docs/quantum">Read the method</a>`
}
