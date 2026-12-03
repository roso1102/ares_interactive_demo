// Fixed exhibition search rules, disclosed before the player places any guesses.
export const SEARCH_RULES=Object.freeze({guessRadius:150,guessLimit:5,earliestArrival:30});

export function guessCeiling(people,radius=SEARCH_RULES.guessRadius,limit=SEARCH_RULES.guessLimit){
  const groups=people.clusters;
  if(!groups?.length||groups.reduce((n,g)=>n+g.count,0)!==people.n)throw new Error('Every person must belong to a fixed stranded group.');
  const actual=new Map(groups.map(g=>[g.id,0]));
  for(let i=0;i<people.n;i++){
    const group=groups.find(g=>g.id===people.group[i]);
    if(!group||Math.hypot(people.x[i]-group.x,people.y[i]-group.y)>group.radius+1e-8)throw new Error('Person outside the fixed group boundary.');
    actual.set(group.id,actual.get(group.id)+1);
  }
  if(groups.some(g=>actual.get(g.id)!==g.count))throw new Error('Group labels must match actual people.');
  // Two people inside one guess can be at most its diameter apart. Check the
  // actual fixed points: no circle at ANY continuous position can count people
  // from two groups. This is tighter than using enclosing group disks.
  for(let i=0;i<people.n;i++)for(let j=0;j<i;j++){
    if(people.group[i]!==people.group[j]&&Math.hypot(people.x[i]-people.x[j],people.y[i]-people.y[j])<=2*radius)throw new Error('Guess areas can reach multiple groups; scenario guarantee is invalid.');
  }
  return groups.map(g=>g.count).sort((a,b)=>b-a).slice(0,limit).reduce((n,v)=>n+v,0);
}
