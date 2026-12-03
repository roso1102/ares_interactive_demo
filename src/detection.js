import {competitivePlan} from './competitive-plan.js';
import {responseOperation} from './response.js';

export function hydratePeople(raw){
  const out={n:raw.n,seed:raw.seed,distribution:raw.distribution,dev:new Uint8Array(raw.n).fill(1),group:Object.freeze([...(raw.group||[])]),clusters:Object.freeze((raw.clusters||[]).map(c=>Object.freeze({...c})))};
  for(const key of ['x','y','z','roofH','cls'])out[key]=Object.freeze([...raw[key]]);
  return Object.freeze(out);
}

export function peopleCoverage(data,site,model=globalThis.ARES.model){
  const result=model.coverPeople(data.terrain,data.people,[site],data.parameters,data.environment,data.shadow);
  const ids=[];
  for(let i=0;i<data.people.n;i++)if(result.det[i]&&result.mar[i]>=data.parameters.fade)ids.push(i);
  return {c:Int32Array.from(ids)};
}

export function detectionScore(data,set){
  const found=new Uint8Array(data.people.n);
  for(const site of set)for(const person of data.peopleSp[site].c)found[person]=1;
  const count=found.reduce((n,v)=>n+v,0);
  return {found,count,missed:data.people.n-count,cov:count/data.people.n};
}

export function planDetections(data,player=[],model=globalThis.ARES.model,arrivalMinutes=Infinity){
  const sp=Number.isFinite(arrivalMinutes)?data.peopleSp.map((coverage,site)=>{
    const times=responseOperation(data,[site]).times;
    return {c:Int32Array.from(coverage.c).filter(person=>times[person]<=arrivalMinutes)};
  }):data.peopleSp;
  const objective={...data,sp,N:data.people.n,w:new Float32Array(data.people.n).fill(1),kq:new Uint8Array(data.people.n).fill(1),W:data.people.n};
  return competitivePlan(objective,player,model,[data.reference.peopleSteps.map(s=>s.site)]);
}
