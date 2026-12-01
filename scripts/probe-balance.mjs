import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{loadARES,useLocalData}=require('../engine/load.cjs');
useLocalData(new URL('../data/packs',import.meta.url).pathname.replace(/^\/(.:)/,'$1'));
const A=loadARES(),C=A.core,Mo=A.model,P=await A.pack.load('wayanad');
const sc={...C.SCENARIOS.find(s=>s.id==='wayanad'),S:P.aoi.S,lat:P.aoi.lat,lon:P.aoi.lon};
const {T,M}=A.pack.build(sc,P),B=Mo.buildBelief(T,M,sc),SS=Mo.buildSites(T,M,sc);
for(const h of [100,150,175,200,225]){
 const p={...Mo.DEF,h,drift:11,env:sc.env,Kmax:30},E=C.ENV[p.env],shadow=Mo.makeShadow(T.S,p.corr,p.seed);
 const {sp}=Mo.coverCells(T,B,SS.sites,p,E,shadow),{w,kq,W}=Mo.weightsOf(B,p);
 for(const spacing of [0,250,350,450]){
  const preset=[];
  for(let k=0;k<5;k++){
   const exclude=SS.sites.flatMap((s,j)=>preset.some(i=>Math.hypot(s.x-SS.sites[i].x,s.y-SS.sites[i].y)<spacing)?[j]:[]);
   const g=Mo.greedy(sp,SS.sites.length,B.N,w,kq,W,.999,1+preset.length,preset,exclude);
   if(!g.steps.length)break;preset.push(g.steps[0].site);
  }
  const score=Mo.covOfSet(sp,B.N,preset,w,kq,W);
  console.log(JSON.stringify({h,spacing,cov:score.cov,people:B.lam.reduce((s,v,c)=>s+(score.cnt[c]>0?v:0),0),sites:preset,xy:preset.map(i=>[Math.round(SS.sites[i].x),Math.round(SS.sites[i].y)])}));
 }
}
