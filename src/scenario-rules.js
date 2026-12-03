// Fixed exhibition search rules, disclosed before the player places any guesses.
export const SEARCH_RULES=Object.freeze({guessRadius:125,guessLimit:5,earliestArrival:30});

export function guessCeiling(people,radius=SEARCH_RULES.guessRadius,limit=SEARCH_RULES.guessLimit){
  const groups=people.clusters;
  if(!groups?.length||groups.reduce((n,g)=>n+g.count,0)!==people.n)throw new Error('Every person must belong to a fixed stranded group.');
  // A disk cannot intersect two groups when their enclosing disks are farther
  // apart than its diameter. This bound covers EVERY continuous map position.
  for(let i=0;i<groups.length;i++)for(let j=0;j<i;j++){
    const a=groups[i],b=groups[j];
    if(Math.hypot(a.x-b.x,a.y-b.y)<=a.radius+b.radius+2*radius)throw new Error('Guess areas can reach multiple groups; scenario guarantee is invalid.');
  }
  const actual=new Map(groups.map(g=>[g.id,0]));
  for(let i=0;i<people.n;i++){
    const group=groups.find(g=>g.id===people.group[i]);
    if(!group||Math.hypot(people.x[i]-group.x,people.y[i]-group.y)>group.radius+1e-8)throw new Error('Person outside the fixed group boundary.');
    actual.set(group.id,actual.get(group.id)+1);
  }
  if(groups.some(g=>actual.get(g.id)!==g.count))throw new Error('Group labels must match actual people.');
  return groups.map(g=>g.count).sort((a,b)=>b-a).slice(0,limit).reduce((n,v)=>n+v,0);
}
