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
  const images=[{label:'Satellite',url:'/api/image/satellite'},{label:'Front',url:'/api/image/front'},{label:'From the left',url:'/api/image/left'},{label:'From the right',url:null}];
  const fetch=async path=>({ok:!failSearch||path==='/api/status',json:async()=>path==='/api/status'?{configured:true,usageHealthy:true}:failSearch?{error:'Search failed'}:{address:'10 Example Road',images}});
  vm.runInNewContext(readFileSync(new URL('../public/app.js',import.meta.url),'utf8'),{document,fetch,setTimeout,clearTimeout});
  return {downloads,get:selector=>document.querySelector(selector),fail(){failSearch=true;}};
}
test('side images load only on demand without reloading the first two images',async()=>{
  const page=browser();
  await new Promise(resolve=>setImmediate(resolve));
  await page.get('#search-form').fire('submit');
  assert.deepEqual(page.downloads,['/api/image/satellite?angle=0','/api/image/front?angle=0']);
  assert.equal(page.get('#cards').children.length,2);
  assert.equal(page.get('#load-more').hidden,false);
  const originalCards=[...page.get('#cards').children];
  await page.get('#load-more').fire('click');
  assert.deepEqual(page.downloads,['/api/image/satellite?angle=0','/api/image/front?angle=0','/api/image/left?angle=0']);
  assert.equal(page.get('#cards').children.length,4);
  assert.deepEqual(page.get('#cards').children.slice(0,2),originalCards);
  assert.equal(page.get('#load-more').hidden,true);
  const unavailable=page.get('#cards').children[3].children[0].children[0].children[1];
  assert.match(unavailable.textContent,/No suitable distinct viewpoint/);
  await page.get('#load-more').fire('click');
  assert.equal(page.downloads.length,3);
  await page.get('#search-form').fire('submit');
  assert.equal(page.get('#cards').children.length,2);
  assert.equal(page.get('#load-more').hidden,false);
  page.fail();
  await page.get('#search-form').fire('submit');
  assert.equal(page.get('#load-more').hidden,true);
  const count=page.downloads.length;
  await page.get('#load-more').fire('click');
  assert.equal(page.downloads.length,count);
});
