const form=document.querySelector('#search-form'),input=document.querySelector('#address'),status=document.querySelector('#status'),button=document.querySelector('#search'),cards=document.querySelector('#cards'),list=document.querySelector('#suggestions'),panel=document.querySelector('#suggestion-panel');
let configured=false,chosen=null,suggestions=[],active=-1,timer,sequence=0,busy=false;
const labels=['Satellite','Street View'];
function message(text,error=false){status.textContent=text;status.className=error?'error':'';}
function closeSuggestions(){panel.hidden=true;input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant');active=-1;}
function choose(i){const item=suggestions[i];if(!item)return;chosen=item;input.value=item.text;sequence++;clearTimeout(timer);closeSuggestions();}
async function api(path,data){const r=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});const result=await r.json();if(!r.ok)throw new Error(result.error??'Request failed.');return result;}
function renderImages(images){
  cards.replaceChildren();
  images.forEach((item,i)=>{
    const card=document.createElement('article');card.className='card';
    const area=document.createElement('div');area.className='image-area';
    const placeholder=document.createElement('div');placeholder.className='placeholder';
    const symbol=document.createElement('span');symbol.className='symbol';symbol.textContent=i===0?'⌖':'⌂';
    const explanation=document.createElement('span');explanation.textContent=item.url?'Loading Google image…':item.empty?'Your '+item.label.toLowerCase()+' will appear here':'No suitable distinct viewpoint available';
    placeholder.append(symbol,explanation);area.append(placeholder);
    const footer=document.createElement('div');footer.className='card-footer';
    const title=document.createElement('div');title.className='card-title';title.textContent=item.label;
    const date=document.createElement('span');date.textContent=item.date??(item.url&&i>0?'Date unavailable':'0'+(i+1));title.append(date);footer.append(title);
    const credit=document.createElement('p');credit.className='credit';credit.textContent=item.copyright??(item.url?'Google Maps':'');footer.append(credit);
    const positions=item.positions?[item.positions.left,item.positions.front,item.positions.right]:null;
    let position=1,view=positions?.[position]??item,angle=0,img,loading=false;
    const cameraButtons=[];
    function updateControls(){
      cameraButtons.forEach(({button,move})=>{button.disabled=loading||Boolean(move&&!positions?.[position+move]?.url);});
    }
    function load(){
      loading=true;updateControls();
      if(img)img.remove();
      explanation.textContent='Loading Google image…';placeholder.hidden=false;
      img=document.createElement('img');img.alt=item.label+' of the selected property';
      const current=img;
      img.addEventListener('load',()=>{if(current===img){placeholder.hidden=true;loading=false;updateControls();}});
      img.addEventListener('error',()=>{if(current!==img)return;current.remove();loading=false;updateControls();placeholder.hidden=false;explanation.textContent='Image unavailable. Check setup or search again.';});
      date.textContent=view.date??(i>0?'Date unavailable':'01');credit.textContent=view.copyright??'Google Maps';
      img.src=view.url+'?angle='+angle;area.append(img);
    }
    if(item.url){
      load();
      if(i>0){
        const adjust=document.createElement('div');adjust.className='adjust';
        adjust.setAttribute('role','group');adjust.setAttribute('aria-label','Street View controls');
        [['Move left',-1,0],['Pan left',0,-10],['Pan right',0,10],['Move right',1,0]].forEach(([label,move,pan])=>{
          const b=document.createElement('button');b.type='button';b.textContent=label;b.title=label;b.setAttribute('aria-label',label);
          b.addEventListener('click',()=>{
            if(loading)return;
            if(move){if(!positions?.[position+move]?.url)return;position+=move;view=positions[position];angle=0;}
            else {const next=Math.max(-90,Math.min(90,angle+pan));if(next===angle)return;angle=next;}
            load();
          });
          cameraButtons.push({button:b,move});adjust.append(b);
        });updateControls();footer.append(adjust);
      }
    }
    card.append(area,footer);cards.append(card);
  });
}
renderImages(labels.map(label=>({label,empty:true})));
fetch('/api/status').then(r=>r.json()).then(data=>{
  configured=data.configured&&data.usageHealthy;
  document.querySelector('#setup').hidden=configured;
  message(configured?'Ready when you are.':data.usageHealthy?'Google Cloud is not connected yet.':'The local usage counter needs attention. Open the setup guide.',!data.usageHealthy);
}).catch(()=>message('The local server is not reachable.',true));
input.addEventListener('input',()=>{
  chosen=null;clearTimeout(timer);const request=++sequence;closeSuggestions();
  if(!configured||busy||input.value.trim().length<4)return;
  timer=setTimeout(async()=>{
    try{
      const data=await api('/api/suggest',{input:input.value});
      if(request!==sequence)return;
      suggestions=data.suggestions;list.replaceChildren();
      suggestions.forEach((item,i)=>{const li=document.createElement('li');li.id='suggestion-'+i;li.role='option';li.setAttribute('aria-selected','false');li.textContent=item.text;li.addEventListener('click',()=>choose(i));list.append(li);});
      panel.hidden=!suggestions.length;input.setAttribute('aria-expanded',String(suggestions.length>0));
    }catch(e){if(request===sequence)message('Suggestions unavailable. You can still enter the full address.',true);}
  },500);
});
input.addEventListener('keydown',e=>{
  if(panel.hidden)return;
  if(e.key==='Escape'){closeSuggestions();return;}
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){
    e.preventDefault();active=(active+(e.key==='ArrowDown'?1:-1)+suggestions.length)%suggestions.length;
    [...list.children].forEach((li,i)=>li.setAttribute('aria-selected',String(i===active)));
    input.setAttribute('aria-activedescendant','suggestion-'+active);
  }
  if(e.key==='Enter'&&active>=0){e.preventDefault();choose(active);}
});
document.addEventListener('click',e=>{if(!e.target.closest('.input-wrap'))closeSuggestions();});
form.addEventListener('submit',async e=>{
  e.preventDefault();if(busy)return;
  clearTimeout(timer);sequence++;closeSuggestions();
  if(!configured){message('Connect Google Cloud using the setup guide first.',true);document.querySelector('#setup').hidden=false;return;}
  busy=true;button.disabled=true;input.disabled=true;
  renderImages(labels.map(label=>({label,empty:true})));
  message('Finding the property and checking available street viewpoints…');
  try{
    const data=await api('/api/search',{address:input.value,placeId:chosen?.placeId});
    document.querySelector('#property-title').textContent=data.address;renderImages(data.images);
    message(data.approximate?'The address position is approximate. Please check the house carefully.':'Views found. Please check that they show the correct property.');
  }catch(e){message(e.message,true);}
  finally{busy=false;button.disabled=false;input.disabled=false;}
});
