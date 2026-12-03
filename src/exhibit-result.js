// The map and comparison share the unmodified geometric guess score.
export function exhibitResult(guesses,operation,arrivalMinutes){
  const aresCount=Array.from(operation.times).filter(t=>Number.isFinite(t)&&t<=arrivalMinutes).length;
  return {manualCount:guesses.count,aresCount};
}
