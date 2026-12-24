require('./engine.js'); const B=globalThis.Bricks; let bad=0; const S=process.argv[2]; // test.js [holder width | cup | pen | stock | rest]

const eq=(c,m)=>{if(!c){bad++;console.log('FAIL',m)}};
for(const width of S?[+S].filter(Boolean):[12,13,14,16,20])for(const depth of [1,2,3,4,5])for(const front of [1,2,3,4])for(const back of [2,3,4,5,6])for(const pattern of ['none','stripe','checker'])for(const maxLen of [4,6,8]){
 const o={...B.HOLDER,width,depth,front,back,pattern,maxLen};const p=B.template(o),c=B.check(p);if(maxLen===8&&!B.check(B.template({...o,smooth:false})).ok){bad++;console.log('studs',width,depth)}if(!c.ok){bad++;if(bad<12)console.log('holder',JSON.stringify(o),c.loose.length,c.overlap.length)}}
for(const w of !S||S==='cup'?[4,6,8,10,12]:[])for(const d of [4,6,8])for(const back of [3,6,9,12])for(const pattern of ['none','stripe','checker'])for(const maxLen of [4,6,8]){const o={...B.CUP,width:w,depth:d,back,pattern,maxLen},c=B.check(B.template(o));if(maxLen===8&&!B.check(B.template({...o,smooth:false})).ok){bad++;console.log('cup studs')}if(!c.ok){bad++;if(bad<12)console.log('cup',JSON.stringify(o),c.loose.length)}}
for(const pen of !S||S==='pen'?['left','right']:[])for(const width of [12,14,20])for(const depth of [1,2,5])for(const penWidth of [4,6,8])for(const penHeight of [4,8,12])for(const maxLen of [4,8])for(const colors of [{},{front:4,back:1,sides:15,pen:14,ledge:2,floor:15}]){
 const o={...B.HOLDER,width,depth,pen,penWidth,penHeight,maxLen,colors},c=B.check(B.template(o));if(!c.ok){bad++;if(bad<12)console.log('pen',JSON.stringify(o),c.loose.length)}}
if(!S||S==='stock'){
 const need=B.bom(B.template(B.HOLDER)),inv=Object.fromEntries(need.map(r=>[r.key,r.qty]));
 eq(B.owned(B.template(B.HOLDER,inv),inv)>=30,'owning the default build uses most of it');
 const small={'3004|272':200,'3005|272':50,'3004|14':50,'3069b|272':40},l=B.template(B.HOLDER,small);eq(B.check(l).ok,'stock build locks');
 eq(B.owned(l,small)>B.owned(B.template(B.HOLDER),small),'prefers owned');for(const r of B.subtract(B.bom(l),small))eq(r.have<=(small[r.key]||0)&&r.have+r.qty===r.need,'subtract');
 const t0=Date.now(),reds={'3004|4':60,'3010|4':20,'3009|15':10,'3622|15':6,'3036|72':1,'3958|72':1},m=B.matchColors(B.HOLDER,reds);eq(m.main===4&&m.base===72,'match '+JSON.stringify(m));eq(B.check(B.template(m,reds)).ok,'match locks');console.log('match ms',Date.now()-t0);
 const s=B.readScan({bricks:[{type:'brick',short:4,long:2,color:'red',count:3},{type:'brick',short:2,long:4,color:'Red',count:'2',sure:false},{type:'slope',short:1,long:2,color:'Red',count:1},{type:'plate',short:1,long:2,color:'sparkle',count:1},{type:'plate',short:1,long:2,color:'Blue',count:-4}],other:[{what:'wheel',count:2}]});
 eq(s.rows.length===2&&s.rows[0].n===5&&!s.rows[0].sure&&!s.rows[1].sure&&s.other.length===2,'scan '+JSON.stringify(s));eq(B.readScan(null).rows.length===0,'scan null')}
if(!S||S==='rest'){const p=B.template(B.HOLDER);console.log('default',p.length,B.bounds(p),B.steps(p).length);console.table(B.bom(p).map(r=>[r.qty,r.part.name,r.color.name]));
const m={w:48,h:48,base:0,kind:'plate',merge:true,cells:Array(2304).fill(4)};const q=B.mosaicPieces(m);eq(B.check(q.all).ok,'mosaic');console.log('mosaic',q.all.length);
let a=0;q.face.forEach(b=>{const d=B.dims(b);a+=d[0]*d[1]});eq(a===2304,'coverage');
console.log(B.brickLinkXml(B.bom(p)).slice(0,120));}
console.log(S||'all','bad',bad);process.exitCode=bad?1:0;
