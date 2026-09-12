import {readFileSync, writeFileSync, renameSync, mkdirSync, existsSync} from 'node:fs';
import {dirname} from 'node:path';
export const LIMITS = Object.freeze({geocode:500, satellite:500, streetview:1500, autocomplete:2000});
export class AppError extends Error {
  constructor(message, status=400) { super(message); this.status=status; }
}
const radians = x => x*Math.PI/180;
export function offset(origin, east, north) {
  return {lat:origin.lat+north/111320, lng:origin.lng+east/(111320*Math.cos(radians(origin.lat)))};
}
export function distance(a,b) {
  const north=(b.lat-a.lat)*111320;
  const east=(b.lng-a.lng)*111320*Math.cos(radians((a.lat+b.lat)/2));
  return Math.hypot(north,east);
}
export function bearing(a,b) {
  const lat1=radians(a.lat),lat2=radians(b.lat),dl=radians(b.lng-a.lng);
  return (Math.atan2(Math.sin(dl)*Math.cos(lat2),Math.cos(lat1)*Math.sin(lat2)-Math.sin(lat1)*Math.cos(lat2)*Math.cos(dl))*180/Math.PI+360)%360;
}
function validLocation(p) {
  return p && Number.isFinite(p.lat) && Number.isFinite(p.lng) && Math.abs(p.lat)<=90 && Math.abs(p.lng)<=180;
}
export function selectViews(target, panoramas) {
  const candidates=[];
  for (const p of panoramas) {
    if (p?.status!=='OK' || !p.pano_id || !validLocation(p.location) || !/\bGoogle\b/.test(p.copyright??'')) continue;
    const d=distance(target,p.location);
    if(d>65 || d<2 || candidates.some(x=>x.pano_id===p.pano_id || distance(x.location,p.location)<4)) continue;
    candidates.push({...p,distance:d,heading:bearing(p.location,target)});
  }
  candidates.sort((a,b)=>a.distance-b.distance);
  const front=candidates[0];
  if(!front) return [null,null,null];
  const angle=radians(front.heading),right={east:Math.cos(angle),north:-Math.sin(angle)};
  const side=p=>{
    const east=(p.location.lng-front.location.lng)*111320*Math.cos(radians(target.lat));
    const north=(p.location.lat-front.location.lat)*111320;
    return east*right.east+north*right.north;
  };
  // Reject candidates behind the property relative to the front camera.
  const sameSide=p=>{
    const delta=Math.abs(((p.heading-front.heading+540)%360)-180);
    return delta<=75 && distance(front.location,p.location)>=6;
  };
  const left=candidates.slice(1).find(p=>side(p)<=-6 && sameSide(p))??null;
  const rightView=candidates.slice(1).find(p=>side(p)>=6 && sameSide(p))??null;
  return [front,left,rightView];
}
export function validateAddress(result) {
  if(!result || result.partial_match) throw new AppError('The address is incomplete or uncertain. Enter the full house address and postcode.');
  const components=result.address_components??[];
  if(!components.some(c=>c.types.includes('country') && c.short_name==='GB') ||
     !components.some(c=>c.types.includes('administrative_area_level_1') && c.long_name==='England'))
    throw new AppError('Please choose an address in England.');
  if(!(result.types??[]).some(t=>['street_address','premise','subpremise'].includes(t)) || !validLocation(result.geometry?.location))
    throw new AppError('Please enter a specific house address, not just a street, town or postcode.');
  return result;
}
export class UsageLedger {
  constructor(file,limits=LIMITS) {
    this.file=file; this.limits=limits;
    this.read();
  }
  read() {
    const month=new Date().toISOString().slice(0,7);
    let state={month,counts:{}};
    if(existsSync(this.file)) {
      try { state=JSON.parse(readFileSync(this.file,'utf8').replace(/^\uFEFF/,'')); }
      catch { throw new AppError('The usage counter cannot be read. Requests are stopped; restore the usage file before continuing.',503); }
      if(!state || !/^\d{4}-\d{2}$/.test(state.month) || !state.counts || typeof state.counts!=='object' ||
         Object.values(state.counts).some(n=>!Number.isSafeInteger(n)||n<0))
        throw new AppError('The usage counter is invalid. Requests are stopped.',503);
    }
    return state.month===month ? state : {month,counts:{}};
  }
  reserve(sku) {
    const state=this.read();
    if(!Object.hasOwn(this.limits,sku)) throw new AppError('Unknown request type.',500);
    if((state.counts[sku]??0)>=this.limits[sku]) throw new AppError('The local monthly request limit has been reached. Further requests are stopped.',429);
    state.counts[sku]=(state.counts[sku]??0)+1;
    try {
      mkdirSync(dirname(this.file),{recursive:true});
      writeFileSync(this.file+'.tmp',JSON.stringify(state));
      renameSync(this.file+'.tmp',this.file);
    } catch { throw new AppError('Cannot save the usage counter. Requests are stopped to protect your budget.',503); }
  }
}


