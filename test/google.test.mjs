import test from 'node:test';
import assert from 'node:assert/strict';
import {Google} from '../lib/google.mjs';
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
