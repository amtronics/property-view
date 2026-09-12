import {createHmac} from 'node:crypto';
import {AppError, offset, selectViews, validateAddress} from './core.mjs';
export class Google {
  constructor(config,ledger,fetcher=fetch) {this.config=config;this.ledger=ledger;this.fetcher=fetcher;}
  ready() {return Boolean(this.config.apiKey && this.config.signingSecret);}
  check() {if(!this.ready())throw new AppError('Connect Google Cloud first. Open the setup guide below; no requests have been sent.',503);}
  url(path,params) {
    const url=new URL('https://maps.googleapis.com'+path);
    for(const [key,value] of Object.entries(params))url.searchParams.set(key,String(value));
    url.searchParams.set('key',this.config.apiKey);
    if(this.config.signingSecret && ['/maps/api/staticmap','/maps/api/streetview'].includes(path)) {
      const signature=createHmac('sha1',Buffer.from(this.config.signingSecret,'base64url')).update(url.pathname+url.search).digest('base64url');
      url.searchParams.set('signature',signature);
    }
    return url;
  }
  async json(url,options={}) {
    let response;
    try {response=await this.fetcher(url,{...options,signal:AbortSignal.timeout(12000)});}
    catch {throw new AppError('Google could not be reached. Check your connection and try again.',502);}
    if(!response.ok)throw new AppError('Google rejected the request. Check enabled APIs, key restrictions and quotas in Cloud Console.',502);
    const data=await response.json();
    if(data.status && !['OK','ZERO_RESULTS','NOT_FOUND'].includes(data.status))
      throw new AppError('Google could not complete this request. Check API access and usage limits in Cloud Console.',502);
    return data;
  }
  async autocomplete(input) {
    this.check();
    if(typeof input!=='string'||input.trim().length<4||input.length>250)return [];
    this.ledger.reserve('autocomplete');
    const data=await this.json('https://places.googleapis.com/v1/places:autocomplete',{
      method:'POST',headers:{'Content-Type':'application/json','X-Goog-Api-Key':this.config.apiKey,
      'X-Goog-FieldMask':'suggestions.placePrediction.placeId,suggestions.placePrediction.text.text'},
      body:JSON.stringify({input:input.trim(),includedRegionCodes:['uk'],languageCode:'en-GB'})
    });
    return (data.suggestions??[]).filter(x=>x.placePrediction?.placeId).map(x=>({placeId:x.placePrediction.placeId,text:x.placePrediction.text?.text??''}));
  }
  async metadata(location) {
    return this.json(this.url('/maps/api/streetview/metadata',{location:location.lat+','+location.lng,radius:25,source:'outdoor'}));
  }
  async search(input) {
    this.check();
    if(typeof input.address!=='string'||input.address.trim().length<5||input.address.length>250)throw new AppError('Enter a full address and postcode.');
    if(input.placeId && (typeof input.placeId!=='string'||input.placeId.length>300))throw new AppError('Choose a valid address suggestion.');
    this.ledger.reserve('geocode');
    const query=input.placeId?{place_id:input.placeId}:{address:input.address.trim(),components:'country:GB',region:'uk'};
    const data=await this.json(this.url('/maps/api/geocode/json',query));
    if(data.results?.length!==1)throw new AppError('No single house match was found. Choose an address suggestion or add the house number and postcode.');
    const property=validateAddress(data.results[0]),target=property.geometry.location;
    const nearest=await this.metadata(target);
    const panoramas=[nearest];
    const center=nearest.status==='OK'?nearest.location:target;
    // Bounded metadata probes only; nearest-panorama API provides no road topology.
    // Geometry checks below reject repeated locations and remote/back-side candidates.
    for(const radius of [12,24]) {
      const batch=await Promise.all(Array.from({length:8},(_,i)=>{
        const a=i*Math.PI/4;
        return this.metadata(offset(center,radius*Math.cos(a),radius*Math.sin(a)));
      }));
      panoramas.push(...batch);
    }
    return {address:property.formatted_address,target,approximate:property.geometry.location_type!=='ROOFTOP',views:selectViews(target,panoramas)};
  }
  async image(spec,headingOffset=0) {
    this.check();
    if(!Number.isFinite(headingOffset)||Math.abs(headingOffset)>90)
      throw new AppError('Invalid camera adjustment.');
    this.ledger.reserve(spec.type==='satellite'?'satellite':'streetview');
    const params=spec.type==='satellite'
      ?{center:spec.target.lat+','+spec.target.lng,markers:'color:red|'+spec.target.lat+','+spec.target.lng,zoom:20,size:'640x480',scale:2,maptype:'satellite'}
      :{pano:spec.panoId,heading:(spec.heading+headingOffset+360)%360,pitch:5,fov:80,size:'640x480',return_error_code:true};
    let response;
    try { response=await this.fetcher(this.url(spec.type==='satellite'?'/maps/api/staticmap':'/maps/api/streetview',params),{signal:AbortSignal.timeout(15000)}); }
    catch {throw new AppError('Image request timed out.',502);}
    if(!response.ok||!(response.headers.get('content-type')??'').startsWith('image/'))
      throw new AppError('This image is unavailable. Search again to refresh Google imagery.',response.status===404?404:502);
    return {body:Buffer.from(await response.arrayBuffer()),type:response.headers.get('content-type')};
  }
}


