import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{loadARES,useLocalData}=require('../engine/load.cjs');
useLocalData(new URL('../data/packs',import.meta.url).pathname.replace(/^\/(.:)/,'$1'));
const A=loadARES(),C=A.core,Mo=A.model,P=await A.pack.load('wayanad'),sc={...C.SCENARIOS.find(s=>s.id==='wayanad'),S:P.aoi.S,lat:P.aoi.lat,lon:P.aoi.lon};
const {T,M}=A.pack.build(sc,P),people=Mo.genPeople(T,M,sc,420,1,7),sites=Mo.buildSites(T,M,sc).sites;
const p={...Mo.DEF,h:200,drift:11,env:sc.env,Kmax:30},shadow=Mo.makeShadow(T.S,p.corr,p.seed);
const cc=Mo.coverPeople(T,people,sites,p,C.ENV[p.env],shadow),sp=sites.map((_,j)=>({c:Int32Array.from(Array.from({length:people.n},(_,i)=>i).filter(i=>cc.det[j*people.n+i]&&cc.mar[j*people.n+i]>=p.fade))}));
const w=new Float32Array(people.n).fill(1),kq=new Uint8Array(people.n).fill(1),g=Mo.greedy(sp,sites.length,people.n,w,kq,people.n,1,5);
console.log(JSON.stringify({people:people.n,found:g.cnt.filter(v=>v>0).length,sites:g.steps.map(s=>s.site),cov:g.cov,background:people.tag.filter(t=>!t).length},null,2));
