import {detectionsAt} from './search-simulation.js';

// Exhibition assumptions, not measured hardware or historical NDRF timings.
export const RESPONSE_ASSUMPTIONS=Object.freeze({arrivalMinutes:60,activationMinutes:2,travelKph:20,setupMinutes:10,climbMetresPerSecond:2,scanMinutes:10,mapReviewMinutes:3,animationSeconds:20});

export function incidentClock(minute){const seconds=Math.max(0,Math.round(minute*60));return `T+${String(Math.floor(seconds/60)).padStart(2,'0')}:${String(seconds%60).padStart(2,'0')}`;}

export function responseOperation(data,set,a=RESPONSE_ASSUMPTIONS){
  const times=new Float64Array(data.people.n).fill(Infinity),owner=new Int32Array(data.people.n).fill(-1);
  const deployments=set.map(site=>{
    const [x,y]=data.sites[site],hub=data.response.hubs.reduce((best,h)=>Math.hypot(h.x-x,h.y-y)<Math.hypot(best.x-x,best.y-y)?h:best);
    const arrive=a.activationMinutes+Math.hypot(x-hub.x,y-hub.y)/(a.travelKph*1000/60),ready=arrive+a.setupMinutes+data.h/(a.climbMetresPerSecond*60);
    for(const person of data.peopleSp[site].c){
      const bearing=(Math.atan2(data.people.y[person]-y,data.people.x[person]-x)+Math.PI)/(2*Math.PI),minute=ready+bearing*a.scanMinutes;
      if(minute<times[person]){times[person]=minute;owner[person]=site;}
    }
    return {site,hubId:hub.id,from:[hub.x,hub.y],to:[x,y],depart:a.activationMinutes,arrive,ready};
  });
  const access=data.response.access.map((point,i)=>({...point,minute:a.activationMinutes+a.mapReviewMinutes+i}));
  return {times,owner,deployments,access,assumptions:a};
}

export function responseAt(operation,minute,arrivalMinutes){
  minute=Math.max(0,Math.min(minute,arrivalMinutes));
  const people=detectionsAt(operation.times,minute),zones=new Map();
  for(let i=0;i<people.found.length;i++)if(people.found[i])zones.set(operation.owner[i],(zones.get(operation.owner[i])||0)+1);
  const priorities=[...zones].map(([site,count])=>({site,count})).sort((a,b)=>b.count-a.count||a.site-b.site).slice(0,3);
  return {...people,access:operation.access.filter(p=>p.minute<=minute),priorities,
    arrived:minute>=arrivalMinutes,activated:minute>=operation.assumptions.activationMinutes,
    airborne:operation.deployments.filter(p=>p.ready<=minute).length};
}

export function responseEvents(operation,minute,arrivalMinutes){
  const events=[{minute:0,text:'Disaster alert · NDRF mobilising'},{minute:operation.assumptions.activationMinutes,text:'Local responders activate pre-positioned ARES'}];
  const firstReady=Math.min(...operation.deployments.map(p=>p.ready)),firstDetection=Math.min(...operation.times);
  if(Number.isFinite(firstReady))events.push({minute:firstReady,text:'First balloon scanning · local scouting underway'});
  if(Number.isFinite(firstDetection))events.push({minute:firstDetection,text:'First modelled person detected · location logged'});
  for(const access of operation.access)events.push({minute:access.minute,text:`${access.id}: candidate entry / exit flagged · requires verification`});
  events.push({minute:arrivalMinutes,text:'NDRF arrives · ARES briefing handed over'});
  return events.filter(e=>e.minute<=minute&&e.minute<=arrivalMinutes).sort((a,b)=>b.minute-a.minute).slice(0,4);
}
