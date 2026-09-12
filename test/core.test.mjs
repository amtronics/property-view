import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, readFileSync, writeFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
let core = {};
try { core = await import('../lib/core.mjs'); } catch (e) { if (e.code !== 'ERR_MODULE_NOT_FOUND') throw e; }
test('chooses physically distinct camera positions on opposite sides of front', () => {
  assert.equal(typeof core.selectViews, 'function');
  const target = {lat:51, lng:0};
  const p = (id,lat,lng) => ({pano_id:id,location:{lat,lng},status:'OK',copyright:'© Google'});
  const views = core.selectViews(target, [p('front',50.9999,0),p('left',50.9999,-0.0002),p('right',50.9999,0.0002),p('copy',50.9999,0)]);
  assert.deepEqual(views.map(x=>x?.pano_id), ['front','left','right']);
  assert.ok(Math.abs(views[0].heading) < 0.01);
});
test('never manufactures sides when Google resolves all probes to the same camera', () => {
  assert.equal(typeof core.selectViews, 'function');
  const p = {status:'OK',pano_id:'one',copyright:'© Google',location:{lat:50.9999,lng:0}};
  assert.deepEqual(core.selectViews({lat:51,lng:0},[p,p]).map(x=>x?.pano_id ?? null),['one',null,null]);
});
test('rejects remote panoramas and different IDs at the same position', () => {
  assert.equal(typeof core.selectViews, 'function');
  const p = (id,lat,lng) => ({pano_id:id,location:{lat,lng},status:'OK',copyright:'© Google'});
  assert.deepEqual(core.selectViews({lat:51,lng:0},[p('one',50.9999,0),p('same',50.9999,0),p('far',52,0)]).map(x=>x?.pano_id??null),['one',null,null]);
});
const address = () => ({formatted_address:'10 Example Road, England',place_id:'property',types:['street_address'],geometry:{location:{lat:51,lng:0},location_type:'ROOFTOP'},address_components:[{long_name:'England',short_name:'England',types:['administrative_area_level_1']},{long_name:'United Kingdom',short_name:'GB',types:['country']}]});
test('rejects partial, broad, and outside-England matches', () => {
  assert.equal(typeof core.validateAddress, 'function');
  assert.equal(core.validateAddress(address()).place_id,'property');
  assert.throws(()=>core.validateAddress({...address(),partial_match:true}));
  assert.throws(()=>core.validateAddress({...address(),types:['postal_code']}));
  const scotland=address(); scotland.address_components[0].long_name='Scotland';
  assert.throws(()=>core.validateAddress(scotland));
});
test('reserves before use and persists limits across restart; corrupt ledger fails closed', () => {
  assert.equal(typeof core.UsageLedger, 'function');
  const dir=mkdtempSync(join(tmpdir(),'property-test-'));
  try {
    const file=join(dir,'usage.json');
    const first=new core.UsageLedger(file,{geocode:2});
    first.reserve('geocode'); first.reserve('geocode');
    assert.throws(()=>new core.UsageLedger(file,{geocode:2}).reserve('geocode'));
    assert.equal(JSON.parse(readFileSync(file,'utf8')).counts.geocode,2);
    writeFileSync(file,'broken');
    assert.throws(()=>new core.UsageLedger(file,{geocode:2}));
  } finally { rmSync(dir,{recursive:true,force:true}); }
});

test('street candidates without Google collection attribution are unavailable',()=>{
  const target={lat:51,lng:0};
  const pano={status:'OK',pano_id:'public-photo',location:{lat:50.9999,lng:0},copyright:'© Example contributor'};
  assert.deepEqual(core.selectViews(target,[pano]),[null,null,null]);
});

