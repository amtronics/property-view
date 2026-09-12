import test from 'node:test';
import assert from 'node:assert/strict';
import {Google} from '../lib/google.mjs';
test('satellite marks the target and Street View applies horizontal pan to signed images',async()=>{
  const urls=[],usage=[];
  const google=new Google({apiKey:'test-key',signingSecret:Buffer.from('secret').toString('base64url')},{reserve(sku){usage.push(sku);}},async url=>{
    urls.push(url);return new Response(new Uint8Array([1]),{headers:{'content-type':'image/png'}});
  });
  await google.image({type:'satellite',target:{lat:51,lng:-0.1}});
  assert.equal(urls[0].searchParams.get('markers'),'color:red|51,-0.1');
  await google.image({type:'streetview',panoId:'front',heading:350},20);
  assert.equal(urls[1].searchParams.get('heading'),'10');
  assert.equal(urls[1].searchParams.get('pitch'),'5');
  assert.equal(urls[1].searchParams.get('fov'),'80');
  assert.equal(urls[1].searchParams.get('pano'),'front');
  assert.ok(urls.every(url=>url.searchParams.has('signature')));
  assert.deepEqual(usage,['satellite','streetview']);
  for(const angle of [91,-91,NaN])
    await assert.rejects(()=>google.image({type:'streetview',panoId:'front',heading:350},angle),/Invalid camera/);
  assert.equal(usage.length,2);
});
const g=new Google({apiKey:'test-key',signingSecret:Buffer.from('test signing secret').toString('base64url')},{reserve(){}});
test('geocoding authentication uses API key without an image URL signature',()=>{
  const u=g.url('/maps/api/geocode/json',{address:'public test address'});
  assert.equal(u.searchParams.get('key'),'test-key');
  assert.equal(u.searchParams.has('signature'),false);
});
test('static images retain URL signing',()=>{
  for(const path of ['/maps/api/staticmap','/maps/api/streetview'])
    assert.ok(g.url(path,{size:'640x480'}).searchParams.get('signature'));
});
