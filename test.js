require('./engine.js'); const B=globalThis.Bricks; let bad=0; const S=process.argv[2]; // test.js [holder width | cup | rest]

const eq=(c,m)=>{if(!c){bad++;console.log('FAIL',m)}};
for(const width of S?[+S].filter(Boolean):[12,13,14,16,20])for(const depth of [1,2,3,4,5])for(const front of [1,2,3,4])for(const back of [2,3,4,5,6])for(const pattern of ['none','stripe','checker'])for(const maxLen of [4,6,8]){
 const o={...B.HOLDER,width,depth,front,back,pattern,maxLen};const p=B.template(o),c=B.check(p);if(maxLen===8&&!B.check(B.template({...o,smooth:false})).ok){bad++;console.log('studs',width,depth)}if(!c.ok){bad++;if(bad<12)console.log('holder',JSON.stringify(o),c.loose.length,c.overlap.length)}}
for(const w of !S||S==='cup'?[4,6,8,10,12]:[])for(const d of [4,6,8])for(const back of [3,6,9,12])for(const pattern of ['none','stripe','checker'])for(const maxLen of [4,6,8]){const o={...B.CUP,width:w,depth:d,back,pattern,maxLen},c=B.check(B.template(o));if(maxLen===8&&!B.check(B.template({...o,smooth:false})).ok){bad++;console.log('cup studs')}if(!c.ok){bad++;if(bad<12)console.log('cup',JSON.stringify(o),c.loose.length)}}
if(!S||S==='rest'){const p=B.template(B.HOLDER);console.log('default',p.length,B.bounds(p),B.steps(p).length);console.table(B.bom(p).map(r=>[r.qty,r.part.name,r.color.name]));
const m={w:48,h:48,base:0,kind:'plate',merge:true,cells:Array(2304).fill(4)};const q=B.mosaicPieces(m);eq(B.check(q.all).ok,'mosaic');console.log('mosaic',q.all.length);
let a=0;q.face.forEach(b=>{const d=B.dims(b);a+=d[0]*d[1]});eq(a===2304,'coverage');
console.log(B.brickLinkXml(B.bom(p)).slice(0,120));}
console.log(S||'all','bad',bad);process.exitCode=bad?1:0;
