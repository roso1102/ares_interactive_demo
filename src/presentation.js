// Only artwork moves: all map anchors and physical coverage stay geographic.
export function layoutBalloons(anchors,width,height,size,rise) {
  const placed=[],gap=8;
  const clamp=(v,a,b)=>Math.max(a,Math.min(Math.max(a,b),v));
  return anchors.map(([ax,ay])=>{
    const preferred=[clamp(ax,size*.56,width-size*.56),clamp(ay-rise,80+size*.5,height-24)];
    let best=null,bestCost=Infinity;
    const candidates=[preferred[0],...placed.flatMap(p=>[p[0]-size-gap,p[0]+size+gap]),...[-1,1,-2,2].map(col=>preferred[0]+col*(size+gap))];
    for(let row=0;row<5;row++)for(const candidate of candidates){
      const x=clamp(candidate,size*.56,width-size*.56);
      const y=clamp(preferred[1]-row*(size*.55+gap),80+size*.5,height-24);
      const collisions=placed.filter(p=>Math.abs(p[0]-x)<size+gap&&Math.abs(p[1]-y)<size*.55+gap).length;
      const cost=collisions*1e7+(x-preferred[0])**2+(y-preferred[1])**2;
      if(cost<bestCost){best=[x,y];bestCost=cost;}
    }
    placed.push(best);return best;
  });
}

export function comparisonBounds(data,sets) {
  const points=[...new Set(sets.flat())].map(i=>data.sites[i]);
  for(let c=0;c<data.N;c++)if(data.lam[c]>.5)points.push([data.cx[c],data.cy[c]]);
  if(!points.length)return {center:[0,0],width:data.S,height:data.S};
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
  const x0=Math.max(-data.S/2,Math.min(...xs)-500),x1=Math.min(data.S/2,Math.max(...xs)+500);
  const y0=Math.max(-data.S/2,Math.min(...ys)-500),y1=Math.min(data.S/2,Math.max(...ys)+500);
  return {center:[(x0+x1)/2,(y0+y1)/2],width:Math.max(1400,x1-x0),height:Math.max(1400,y1-y0)};
}
