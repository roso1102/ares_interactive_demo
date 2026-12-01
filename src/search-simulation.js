// Illustrative operation assumptions, shared by both teams. These are not
// measured hardware rates and are separate from actual browser planning time.
export const SEARCH_ASSUMPTIONS=Object.freeze({windowMinutes:120,parallelCrews:5,travelKph:20,setupMinutes:10,climbMetresPerSecond:2,scanMinutes:10,animationSeconds:12});

export function detectionSchedule(data,set,assumptions=SEARCH_ASSUMPTIONS){
  const times=new Float64Array(data.people.n).fill(Infinity),[bx,by]=data.searchBase;
  for(const index of set){
    const [x,y]=data.sites[index];
    const travel=Math.hypot(x-bx,y-by)/(assumptions.travelKph*1000/60);
    const ready=travel+assumptions.setupMinutes+data.h/(assumptions.climbMetresPerSecond*60);
    for(const person of data.peopleSp[index].c){
      const angle=(Math.atan2(data.people.y[person]-y,data.people.x[person]-x)+Math.PI)/(2*Math.PI);
      const minute=ready+angle*assumptions.scanMinutes;
      times[person]=Math.min(times[person],minute);
    }
  }
  return times;
}

export function detectionsAt(times,minute){
  const found=Uint8Array.from(times,t=>Number.isFinite(t)&&t<=minute?1:0),count=found.reduce((n,v)=>n+v,0);
  const first=times.reduce((n,t)=>Math.min(n,t),Infinity);
  return {found,count,missed:times.length-count,first:Number.isFinite(first)&&first<=minute?first:null};
}

export function simClock(minute){const m=Math.max(0,Math.round(minute));return `${Math.floor(m/60)}:${String(m%60).padStart(2,'0')}`;}
export function simDuration(minute){if(minute==null||!Number.isFinite(minute))return 'none';const sec=Math.round(minute*60);return `${Math.floor(sec/60)}m ${String(sec%60).padStart(2,'0')}s`;}
export function planningDuration(seconds){return `${seconds.toFixed(seconds<.1?3:2)} s`;}
