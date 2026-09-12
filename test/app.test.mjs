import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

// Run the actual browser script with a small DOM adapter; image src assignments
// represent browser downloads, including accidental downloads on re-render.
function browser() {
  const downloads=[];
  class Element {
    children=[]; listeners={}; hidden=false; disabled=false; value='10 Example Road';
    append(...items){this.children.push(...items);}
    replaceChildren(...items){this.children=items;}
    setAttribute(){} removeAttribute(){} remove(){}
    addEventListener(event,fn){this.listeners[event]=fn;}
    set src(value){downloads.push(value);}
    async fire(event){await this.listeners[event]?.({preventDefault(){}});}
  }
  const elements=new Map();
  const document={querySelector(selector){if(!elements.has(selector))elements.set(selector,new Element());return elements.get(selector);},createElement(){return new Element();},addEventListener(){}};
  let failSearch=false;
  const images=[
    {label:'Satellite',url:'/api/image/satellite'},
    {label:'Street View',url:'/api/image/front',positions:{
      left:{url:'/api/image/left',date:'2021-01',copyright:'© Google'},
      front:{url:'/api/image/front',date:'2022-01',copyright:'© Google'},
      right:{url:'/api/image/right',date:'2023-01',copyright:'© Google'}
    }}
  ];
  const fetch=async path=>({ok:!failSearch||path==='/api/status',json:async()=>path==='/api/status'?{configured:true,usageHealthy:true}:failSearch?{error:'Search failed'}:{address:'10 Example Road',images}});
  vm.runInNewContext(readFileSync(new URL('../public/app.js',import.meta.url),'utf8'),{document,fetch,setTimeout,clearTimeout});
  return {downloads,get:selector=>document.querySelector(selector),fail(){failSearch=true;}};
}
test('shows only satellite and one Street View card',async()=>{
  const page=browser();
  await new Promise(resolve=>setImmediate(resolve));
  await page.get('#search-form').fire('submit');
  assert.deepEqual(page.downloads,['/api/image/satellite?angle=0','/api/image/front?angle=0']);
  assert.equal(page.get('#cards').children.length,2);
  await page.get('#search-form').fire('submit');
  assert.equal(page.get('#cards').children.length,2);
  page.fail();
  await page.get('#search-form').fire('submit');
  assert.equal(page.get('#cards').children.length,2);
});
test('move changes panorama position and pan rotates at that position',async()=>{
  const page=browser();
  await new Promise(resolve=>setImmediate(resolve));
  await page.get('#search-form').fire('submit');
  const street=page.get('#cards').children[1];
  const controls=street.children[1].children.find(child=>child.className==='adjust');
  assert.deepEqual(controls.children.map(child=>child.title),['Move left','Pan left','Pan right','Move right']);
  const click=async label=>{
    await street.children[0].children.at(-1).fire('load');
    const control=controls.children.find(child=>child.title===label);
    assert.ok(control,label+' exists');
    await control.fire('click');
  };
  await click('Move left');
  assert.equal(page.downloads.at(-1),'/api/image/left?angle=0');
  await click('Pan right');
  assert.equal(page.downloads.at(-1),'/api/image/left?angle=10');
  await click('Move right');
  assert.equal(page.downloads.at(-1),'/api/image/front?angle=0');
  await click('Move right');
  assert.equal(page.downloads.at(-1),'/api/image/right?angle=0');
  await click('Pan left');
  assert.equal(page.downloads.at(-1),'/api/image/right?angle=-10');
});
