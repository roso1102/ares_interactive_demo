// Explicit scripted-exhibit budget, shared by map markers and the pop-up.
export const EXHIBIT_RULES=Object.freeze({maxManualShare:.25});
const manualCount=(guesses,ares)=>Math.min(Math.max(0,Math.floor(guesses)),Math.floor(ares*EXHIBIT_RULES.maxManualShare));

export function visitorIdentification(guesses,aresCount){
  const eligible=[];for(let i=0;i<guesses.found.length;i++)if(guesses.found[i])eligible.push(i);
  const count=Math.min(eligible.length,manualCount(guesses.count,aresCount)),found=new Uint8Array(guesses.found.length);
  // Spread the identification budget across all guessed groups.
  for(let i=0;i<count;i++)found[eligible[Math.floor(i*eligible.length/count)]]=1;
  return {found,count,missed:found.length-count,cov:count/found.length};
}

export function exhibitResult(guessCount,operation,arrivalMinutes){
  const aresCount=Array.from(operation.times).filter(t=>Number.isFinite(t)&&t<=arrivalMinutes).length;
  if(!aresCount)throw new Error('The scripted exhibit needs a scenario with ARES detections.');
  return {manualCount:manualCount(guessCount,aresCount),aresCount,scripted:true};
}
