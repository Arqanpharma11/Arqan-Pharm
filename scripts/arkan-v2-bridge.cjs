'use strict';
// Runs only in GitHub Actions. It never downloads an image in the storefront.
const fs=require('node:fs');
const html=fs.readFileSync('index.html','utf8');
const master=html.match(/const EXACT_MASTER_ITEMS\s*=\s*\[([\s\S]*?)\n\s*\];/);
if(!master)throw Error('Master catalog missing');
const items=[...master[1].matchAll(/\{\s*name:\s*"([^"]+)"\s*,\s*cat:\s*"([^"]+)"/g)]
  .map((m,i)=>({id:i<4218?i+1:230000+i-4218,name:m[1],cat:m[2]}));
const excluded=(html.match(/const PDF_EXCLUDED_MASTER_POSITIONS\s*=\s*new Set\(\[([^\]]+)\]\)/)||[])[1];
if(!excluded)throw Error('Missing PDF master exclusions');
const exclusions=new Set(excluded.split(',').map(x=>+x.trim()));
if(items.length-exclusions.size!==4489)throw Error('Approved PDF catalog cardinality mismatch');
const start=html.indexOf('const ENGLISH_BRAND_REFERENCE = ');
let english={};
if(start>=0){
  const begin=html.indexOf('{',start),end=html.indexOf('\n};',begin);
  if(begin>=0&&end>=0)english=JSON.parse(html.slice(begin,end+2));
}
const imageStart=html.indexOf('const verifiedImageSeeds = {');
const imageEnd=html.indexOf('const imageSeedBatches',imageStart);
if(imageStart<0||imageEnd<imageStart)throw Error('Image seed map missing');
const known=new Set([...html.slice(imageStart,imageEnd).matchAll(/^\s*'(\d+)':\s*\{/gm)].map(x=>x[1]));
const csvValue=x=>'"'+String(x||'').replace(/"/g,'""').replace(/[\r\n]/g,' ')+'"';
const publicationFile='data/arkan-auto-published-images.json';
const published=fs.existsSync(publicationFile)?JSON.parse(fs.readFileSync(publicationFile,'utf8')).byId||{}:{};
const uncovered=items.filter((x,i)=>!exclusions.has(i+1)&&!known.has(String(x.id)));
// Prioritize absent links, but retain existing candidates for future verification.
// Prefer products with real indexed storefront candidates, rather than spending
// every search cycle on rate-limited open web discovery. The cursor still wraps.
const indexedPath='data/arkan-image-candidate-review.json';
const indexedIds=new Set(fs.existsSync(indexedPath)?(JSON.parse(fs.readFileSync(indexedPath,'utf8')).items||[]).filter(x=>x.candidates?.length).map(x=>String(x.id)):[]);
const order=(a,b)=>Number(!indexedIds.has(String(a.id)))-Number(!indexedIds.has(String(b.id)))||Number(a.cat==='أدوية')-Number(b.cat==='أدوية')||a.id-b.id;
const active=uncovered.filter(x=>!published[String(x.id)]?.url).sort(order);
const cursorFile='data/arkan-v2-cursor.json';
const cursor=fs.existsSync(cursorFile)?JSON.parse(fs.readFileSync(cursorFile,'utf8')):{offset:0};
const prior=items.find(x=>x.id===Number(cursor.lastAttemptedId));
// Migrate old cursor once when changing priority order; subsequent runs rotate.
const next=prior&&cursor.priorityVersion===2?active.findIndex(x=>order(x,prior)>0):-1;
const offset=prior&&cursor.priorityVersion===2?Math.max(0,next):0;
const budget=Math.max(1,Math.min(250,Number.parseInt(process.env.ARKAN_V2_BATCH_SIZE,10)||24));
const batch=[...active.slice(offset),...active.slice(0,offset)].slice(0,budget);
const dest='data/arkan-v2-search-input.csv';
if(!process.argv.includes('--ingest'))fs.writeFileSync(dest,'\uFEFFcode,name,name_en,category\n'+batch.map(x=>[x.id,x.name,english[x.name]?.full||english[x.name]?.brand||'',x.cat].map(csvValue).join(',')).join('\n')+'\n');
console.log(JSON.stringify({catalogItems:items.length,uncovered:active.length,excluded:exclusions.size,offset,batch:batch.length}));
function splitCSV(line){
  let out=[],current='',quoted=false;
  for(let i=0;i<line.length;i++){
    const c=line[i];
    if(c==='"'){if(quoted&&line[i+1]==='"'){current+='"';i++;}else quoted=!quoted;}
    else if(c===','&&!quoted){out.push(current);current='';}
    else current+=c;
  }
  out.push(current);return out;
}
if(process.argv.includes('--ingest')){
  const file='results_v2.csv';
  if(!fs.existsSync(file))throw Error('Search results missing; refusing to move cursor');
  const lines=fs.readFileSync(file,'utf8').replace(/^\uFEFF/,'').trim().split(/\r?\n/);
  const fields=splitCSV(lines.shift()),outFile='data/arkan-auto-published-images.json';
  const records=JSON.parse(fs.readFileSync(outFile,'utf8'));records.byId||={};
  const approved=new Map(items.filter((x,i)=>!exclusions.has(i+1)).map(x=>[String(x.id),x]));
  let queued=0,blocked=0,arabicOnly=0,duplicateImages=0;
  const imageOwners=new Map(Object.entries(records.byId).filter(([,v])=>v&&v.url).map(([id,v])=>[v.url,id]));
  const safeExternalImage = value => {
    try {
      const u=new URL(value);
      const h=u.hostname.toLowerCase();
      return u.protocol==='https:' && !u.username && !u.password &&
        u.port==='' && !h.endsWith('.local') && h!=='localhost' &&
        !/^(?:127\.|10\.|192\.168\.|169\.254\.|172\.(?:1[6-9]|2[0-9]|3[01])\.)/.test(h) &&
        !/^\d+(?:\.\d+){3}$/.test(h);
    } catch { return false; }
  };
  const remotePreviewEnabled=process.env.ARKAN_ALLOW_REMOTE_PREVIEWS==='1';
  for(const line of lines){
    if(!remotePreviewEnabled)continue; // Asset publisher handles real files; do not hotlink unverified images.
    const values=splitCSV(line),r=Object.fromEntries(fields.map((k,i)=>[k,values[i]||'']));
    const product=approved.get(r.code);
    if(!product || records.byId[r.code] || known.has(r.code))continue;
    // Keep weak or mismatched findings out; do not pretend preliminary images are verified.
    // Never publish a weak/single-source/conflicting image as a storefront thumbnail.
    const autoOK=r.status==='auto' && Number(r.score)>=0.85 &&
      (r.reason==='barcode' || r.reason==='ocr' || /^multi_source_[2-9]\d*$/.test(r.reason));
    if(!autoOK)continue;
    const page=r.source_page||'',url=r.source_url||'';
    if(!safeExternalImage(url) || !safeExternalImage(page) ||
       r.name!==product.name){blocked++;continue;}
    if(imageOwners.has(url)) { duplicateImages++; continue; }
    imageOwners.set(url,r.code);
    // Arabic-only items can be considered when the upstream matching passes.
    // Never label previews as independently verified packaging.
    if(!r.name_en) arabicOnly++;
    records.byId[r.code]={
      url,source:new URL(page).hostname,sourcePage:page,license:'not_verified_for_redistribution',
      catalogName:product.name,englishName:r.name_en,
      title:[r.name_en,r.name].filter(Boolean).join(' '),status:'candidate_preview',
      matchScore:Number(r.score),matchReason:r.reason,
      independentlyVerified:false,
      shownAsProductThumbnail:true
    };
    queued++;
  }
  if(queued)fs.writeFileSync(outFile,JSON.stringify(records,null,2)+'\n');
  // Advance even if no image was found, preventing endlessly repeating batch one.
  const codeColumn=fields.indexOf('code');
  if(codeColumn<0)throw Error('Search results are missing the code column');
  const attempted=new Set(lines.map(line=>splitCSV(line)[codeColumn]));
  // Results arrive in worker completion order. Advance only over a contiguous
  // prefix of the original input so an interrupted batch cannot skip products.
  const input=fs.readFileSync(dest,'utf8').replace(/^\uFEFF/,'').trim().split(/\r?\n/).slice(1);
  const orderedIds=input.map(line=>splitCSV(line)[0]);
  const firstUnprocessed=orderedIds.findIndex(id=>!attempted.has(id));
  const finished=firstUnprocessed<0?orderedIds.length:firstUnprocessed;
  if(finished)fs.writeFileSync(cursorFile,JSON.stringify({
    lastAttemptedId:orderedIds[finished-1],priorityVersion:2
  },null,2)+'\n');
  console.log(JSON.stringify({searched:lines.length,publishedCandidateThumbnails:queued,arabicOnlyCandidates:arabicOnly,duplicateImages,remotePreviewEnabled,rejectedForAutoPublication:blocked}));
}
