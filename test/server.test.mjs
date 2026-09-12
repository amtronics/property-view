import test from 'node:test';
import http from 'node:http';
import assert from 'node:assert/strict';
let serverModule={};
try {serverModule=await import('../server.mjs');} catch(e) {if(e.code!=='ERR_MODULE_NOT_FOUND')throw e;}
test('local HTTP boundary rejects foreign websites, traversal and unconfigured paid operations',async()=>{
  assert.equal(typeof serverModule.createApp,'function');
  const server=serverModule.createApp({apiKey:'',signingSecret:''});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base='http://127.0.0.1:'+server.address().port;
  try {
    const status=await fetch(base+'/api/status');
    assert.equal(status.status,200);
    assert.equal((await status.json()).configured,false);
    const post=(headers={})=>fetch(base+'/api/search',{method:'POST',headers:{'content-type':'application/json',...headers},body:JSON.stringify({address:'10 Example Road'})});
    assert.equal((await post({origin:'https://other.example'})).status,403);
    assert.equal((await post({'sec-fetch-site':'cross-site'})).status,403);
    const rejectedHost=await new Promise((resolve,reject)=>{const req=http.request(base+'/api/search',{method:'POST',headers:{host:'attacker.example','content-type':'application/json'}},res=>{res.resume();res.on('end',()=>resolve(res.statusCode));});req.on('error',reject);req.end('{}');});
    assert.equal(rejectedHost,403);
    assert.equal((await post()).status,503);
    assert.equal((await fetch(base+'/.env')).status,404);
    assert.equal((await fetch(base+'/AGENTS.md')).status,404);
    assert.equal((await fetch(base+'/api/image/not-an-image')).status,404);
  } finally { await new Promise(resolve=>server.close(resolve)); }
});


