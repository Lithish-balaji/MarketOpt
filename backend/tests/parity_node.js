// Runs the ORIGINAL front-end calculation code (extracted from the artifact HTML)
// for many inputs and prints JSON, so Python can be compared against it.
const fs=require('fs');
const html=fs.readFileSync(process.argv[2],'utf8');
const grab=re=>{const m=html.match(re);if(!m)throw new Error('not found '+re);return m[0]};
eval(grab(/const ALLOC=\[.*?\]\];/s).replace('const ALLOC','global.ALLOC'));
eval(grab(/const PB=\{.*?\};/s).replace('const PB','global.PB'));
eval(grab(/const BM=\{.*?\};/s).replace('const BM','global.BM'));
global.OV={};
eval(grab(/function asm\(b,p\)\{.*?\}\}/s));
function calc(cat,B,bcat,rb,ra){
 let rows=ALLOC.filter(r=>r[0]==cat);
 rows.sort((a,b)=>b[2]-a[2]);rows=rows.slice(0,{Budget:3,Mid:5,Premium:7}[bcat]);
 const sw=rows.reduce((s,r)=>s+r[2],0);let acc=0;
 const ch=rows.map((r,i)=>{const a=asm(r[0],r[1]);const pct=i==rows.length-1?+(100-acc).toFixed(1):+(r[2]/sw*100).toFixed(1);acc+=pct;
  const amt=B*pct/100,clk=amt/a.cpc;return{p:r[1],cpc:a.cpc,c:a.c,e:a.e,o:a.o,pct,amt,clk,cu:clk*a.c,eu:clk*a.e,ou:clk*a.o}});
 ch.sort((a,b)=>b.eu-a.eu);
 const tc=ch.filter(x=>PB[x.p][3]=='clicks').reduce((s,x)=>s+x.clk,0),tu=ch.reduce((s,x)=>s+x.eu,0);
 const hasB=rb>=0;let rev=null;if(!isNaN(ra))rev=ra;
 const inc=rev!=null&&hasB?rev-rb:null,g=inc!=null&&rb>0?inc/rb*100:null,roas=inc!=null?inc/B:null;
 return{ch,tc,tu,top:ch[0].p,inc,g,roas};
}
const cats=[...new Set(ALLOC.map(r=>r[0]))],out=[];
for(const c of cats)for(const t of['Budget','Mid','Premium'])for(const B of[5000,123457,500000,1000000,7777777])
 for(const [rb,ra] of [[1500000,2750000],[0,100000],[NaN,NaN],[200000,NaN]])
  out.push({c,t,B,rb:isNaN(rb)?null:rb,ra:isNaN(ra)?null:ra,r:calc(c,B,t,rb,ra)});
console.log(JSON.stringify(out));
