// Presentation rules requested for this scripted exhibition comparison.
// These are not an empirical accuracy or NDRF performance benchmark.
export const EXHIBIT_RULES=Object.freeze({manualMinutesPerSecond:10,maxManualShare:.25});

export function exhibitResult(guessCount,operation,elapsedSeconds,arrivalMinutes){
  const detectedTimes=Array.from(operation.times).filter(t=>Number.isFinite(t)&&t<=arrivalMinutes);
  if(!detectedTimes.length)throw new Error('The scripted exhibit needs a scenario with ARES detections.');
  const aresCount=detectedTimes.length;
  const manualCount=Math.min(Math.max(0,Math.floor(guessCount)),Math.floor(aresCount*EXHIBIT_RULES.maxManualShare));
  const seconds=Math.max(0,Math.min(45,elapsedSeconds));
  const manualHours=seconds*EXHIBIT_RULES.manualMinutesPerSecond/60;
  const leadMinutes=Math.max(0,arrivalMinutes-Math.max(...detectedTimes));
  return {manualCount,aresCount,seconds,manualHours,leadMinutes,scripted:true};
}

export function manualHoursLabel(hours){return hours>0&&hours<.1?'<0.1 hours':`≈ ${hours.toFixed(1)} hours`;}
export function aresLeadLabel(minutes){return minutes<=0?'By team arrival':minutes<1?'<1 minute before arrival':`≈ ${Math.round(minutes)} minutes before arrival`;}
