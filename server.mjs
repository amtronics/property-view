import http from 'node:http';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join,dirname} from 'node:path';
import {randomBytes} from 'node:crypto';
import {AppError,UsageLedger} from './lib/core.mjs';
import {Google} from './lib/google.mjs';
const root=dirname(fileURLToPath(import.meta.url));
const staticFiles={'/':'index.html','/app.js':'app.js','/style.css':'style.css','/privacy':'privacy.html','/terms':'terms.html'};
const mime={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8'};
export function createApp(config={apiKey:process.env.GOOGLE_API_KEY,signingSecret:process.env.GOOGLE_SIGNING_SECRET},dependencies={}) {
  let ledger,ledgerError;
  try{ledger=dependencies.ledger??new UsageLedger(join(root,'.data/usage.json'));}catch(e){ledgerError=e;}
  const google=dependencies.google??new Google(config,ledger);
  const handles=new Map();let searching=false;let suggesting=false;
  function handle(spec) {
    const now=Date.now();
    for(const [id,value] of handles)if(value.expires<now)handles.delete(id);
    if(handles.size>100)handles.delete(handles.keys().next().value);
    const id=randomBytes(24).toString('hex');handles.set(id,{spec,expires:now+15*60*1000});
    setTimeout(()=>handles.delete(id),15*60*1000).unref();
    return '/api/image/'+id;
  }
  return http.createServer(async(req,res)=>{
    res.setHeader('Cache-Control','no-store');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self'; style-src 'self'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
    const json=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(data));};
    try {
      const host=req.headers.host??'';
      const port=req.socket.localPort;
      if(!['127.0.0.1:'+port,'localhost:'+port].includes(host))throw new AppError('Only local access is allowed.',403);
      if(req.headers.origin && !['http://127.0.0.1:'+port,'http://localhost:'+port].includes(req.headers.origin))throw new AppError('External websites cannot access this tool.',403);
      if(req.headers['sec-fetch-site']==='cross-site')throw new AppError('External websites cannot access this tool.',403);
      const url=new URL(req.url,'http://'+host);
      if(req.method==='GET' && url.pathname==='/api/status')return json(200,{configured:google.ready(),usageHealthy:!ledgerError});
      if(req.method==='GET' && url.pathname==='/setup'){
        res.writeHead(200,{'Content-Type':'text/plain; charset=utf-8'});return res.end(readFileSync(join(root,'README.md')));
      }
      if(req.method==='GET' && staticFiles[url.pathname]) {
        const file=staticFiles[url.pathname];res.writeHead(200,{'Content-Type':mime[file.split('.').pop()]});
        return res.end(readFileSync(join(root,'public',file)));
      }
      if(req.method==='GET' && url.pathname.startsWith('/api/image/')) {
        const value=handles.get(url.pathname.slice('/api/image/'.length));
        if(!value||value.expires<Date.now())throw new AppError('Image link expired. Search again.',404);
        if(ledgerError)throw ledgerError;
        const angle=Number(url.searchParams.get('angle')??0);
        if(!Number.isFinite(angle)||Math.abs(angle)>90)throw new AppError('Invalid camera adjustment.');
        const result=await google.image(value.spec,angle);
        res.writeHead(200,{'Content-Type':result.type});return res.end(result.body);
      }
      if(req.method!=='POST'||!['/api/search','/api/suggest'].includes(url.pathname))throw new AppError('Not found.',404);
      if(!req.headers['content-type']?.startsWith('application/json'))throw new AppError('JSON is required.',415);
      let body='';
      for await(const chunk of req) {body+=chunk;if(body.length>4096)throw new AppError('Request too large.',413);}
      let input;try{input=JSON.parse(body);}catch{throw new AppError('Invalid request.');}
      if(!input||typeof input!=='object'||Array.isArray(input))throw new AppError('Invalid request.');
      if(ledgerError)throw ledgerError;
      if(url.pathname==='/api/suggest') {
        if(suggesting)throw new AppError('Please wait for the previous suggestions.',429);
        suggesting=true;try{return json(200,{suggestions:await google.autocomplete(input.input)});}finally{suggesting=false;}
      }
      if(searching)throw new AppError('A search is already running. Please wait.',429);
      searching=true;
      try {
        const result=await google.search(input);
        const street=result.views.map(p=>p?{url:handle({type:'streetview',panoId:p.pano_id,heading:p.heading}),date:p.date??null,copyright:p.copyright??null}:null);
        return json(200,{address:result.address,approximate:result.approximate,images:[
          {label:'Satellite',url:handle({type:'satellite',target:result.target})},
          {label:'Street View',...(street[0]??{}),positions:{front:street[0],left:street[1],right:street[2]}}
        ]});
      } finally {searching=false;}
    } catch(e) {
      if(!res.headersSent)json(e instanceof AppError?e.status:500,{error:e instanceof AppError?e.message:'Something went wrong. Try again or check the local setup.'});
      else res.end();
    }
  });
}
if(process.argv[1] && fileURLToPath(import.meta.url)===process.argv[1]) {
  const server=createApp();
  server.on('error',()=>{console.error('The local tool could not start. Check whether port 4317 is already in use.');process.exitCode=1;});
  server.listen(4317,'127.0.0.1',()=>console.log('Property View is ready at http://127.0.0.1:4317'));
}


