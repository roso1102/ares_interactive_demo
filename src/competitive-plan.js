// Placement refinement around the unchanged source engine. The player's valid
// set is an explicit candidate, so the search cannot return a worse plan.
export function competitivePlan(data, player = [], model = globalThis.ARES.model, presetPlans = []) {
  const start = performance.now();
  const evaluate = set => model.covOfSet(data.sp,data.N,set,data.w,data.kq,data.W);
  const greedy = (preset = [], limit = 5) => model.greedy(data.sp,data.sites.length,data.N,data.w,data.kq,data.W,1.000001,limit,preset);
  const initial = greedy().steps.map(s=>s.site);
  const seeds = [initial,...presetPlans];
  const playerSet = [...new Set(player)].filter(i=>Number.isInteger(i)&&i>=0&&i<data.sites.length).slice(0,5);
  if(playerSet.length) seeds.push([...playerSet,...greedy(playerSet).steps.map(s=>s.site)]);
  let bestSet = [...playerSet], bestCov = evaluate(bestSet).cov;
  for (const seed of seeds) {
    let set = [...seed], cov = evaluate(set).cov;
    for(let pass=0;pass<8;pass++) {
      let nextSet = set, nextCov = cov;
      for(let slot=0;slot<set.length;slot++) {
        const keep = set.filter((_,i)=>i!==slot), extra = greedy(keep,keep.length+1).steps[0];
        if(!extra)continue;
        const candidate = [...keep,extra.site], value = evaluate(candidate).cov;
        if(value>nextCov+1e-12){nextSet=candidate;nextCov=value;}
      }
      if(nextSet===set)break;
      set=nextSet;cov=nextCov;
    }
    if(cov>bestCov){bestSet=set;bestCov=cov;}
  }
  // Reorder the winning set by its incremental gains for an honest reveal.
  const remaining=[...bestSet], ordered=[], steps=[];let previous=0;
  while(remaining.length){
    let best=0, result=evaluate([...ordered,remaining[0]]);
    for(let i=1;i<remaining.length;i++){const q=evaluate([...ordered,remaining[i]]);if(q.cov>result.cov){best=i;result=q;}}
    const site=remaining.splice(best,1)[0];ordered.push(site);steps.push({site,gain:result.cov-previous,cov:result.cov});previous=result.cov;
  }
  let result=evaluate(ordered);
  const floor=evaluate(playerSet);
  // Even the final summation order must not round below the player baseline.
  if(result.cov<floor.cov){steps.length=0;const prefix=[];let previous=0;for(const site of playerSet){prefix.push(site);const cov=evaluate(prefix).cov;steps.push({site,gain:cov-previous,cov});previous=cov;}result=floor;}
  return {...result,steps,ms:performance.now()-start,method:'greedy + one-site refinement; player plan included'};
}
