// Standalone public-evidence transport. No keys, custom RPC secrets, or transaction writes.
export class Notice extends Error {}
export function check(ok,msg='Invalid parameters.') { if(!ok) throw new Notice(msg) }
const endpoints=['https://rpc.xlayer.tech','https://xlayerrpc.okx.com'];
const reads=new Set(['eth_chainId','eth_getBlockByNumber','eth_call','eth_getCode','eth_getTransactionByHash','eth_getTransactionReceipt']);
export async function rpc(chain,method,params=[]) {
  if(chain!=='x'||!reads.has(method)) throw new Notice('Only X Layer read-only requests are allowed.');
  for(const url of endpoints) {
    try {
      const r=await fetch(url,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params}),signal:AbortSignal.timeout(8000),redirect:'error'});
      if(!r.ok)continue;
      const data=await r.json();
      if(data.error||data.result===undefined)continue;
      return data.result;
    }catch{}
  }
  throw new Notice('Network unavailable. Retry in a moment.');
}
