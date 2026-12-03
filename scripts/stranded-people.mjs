// Fixed, uneven fictional stranded groups. No uniform background population.
// Generated before play, independent of all visitor input.
export function strandedPeople(T,M,sites,core,seed=7){
  const counts=[110,85,65,50,40,30,25,15],fractions=[.34,.48,.67,.22,.79,.58,.9,.12];
  const R=core.mulberry32(seed*7919+101),P={n:420,seed,distribution:'stranded-clusters',x:[],y:[],z:[],roofH:[],cls:[],dev:[],group:[],clusters:[]};
  const rows=[];
  for(let j=0;j<T.G;j++){
    let x=0,n=0;for(let i=0;i<T.G;i++){const k=j*T.G+i;if(M.hazMask[k]&&(!M.hazComp||M.hazComp.label[k]===M.hazComp.main)){x+=-T.S/2+i*T.cell;n++;}}
    if(n)rows.push([x/n,-T.S/2+j*T.cell]);
  }
  if(!rows.length)throw new Error('Stranded scenario requires an observed scar');
  const centres=[];
  for(let g=0;g<counts.length;g++){
    const target=rows[Math.min(rows.length-1,Math.floor(fractions[g]*rows.length))];
    const ranked=sites.filter(s=>centres.every(c=>Math.hypot(s.x-c.x,s.y-c.y)>370)).sort((a,b)=>Math.hypot(a.x-target[0],a.y-target[1])-Math.hypot(b.x-target[0],b.y-target[1]));
    const centre=ranked[0];if(!centre)throw new Error('Not enough distinct terrain patches for stranded groups');centres.push(centre);
    const radius=40+(g%3)*10,spread=radius/2.8,cluster={id:g,x:centre.x,y:centre.y,count:counts[g],radius};P.clusters.push(cluster);
    for(let person=0;person<counts[g];person++){
      let point=null;
      for(let attempt=0;attempt<200;attempt++){
        const dx=core.gauss(R)*spread,dy=core.gauss(R)*spread,x=centre.x+dx,y=centre.y+dy;
        if(Math.hypot(dx,dy)>radius||Math.abs(x)>=T.S/2-15||Math.abs(y)>=T.S/2-15)continue;
        const cls=T.cls[core.idxAt(T,x,y)];if(cls===core.CLS.WATER||cls===core.CLS.SNOW)continue;
        point={x,y,cls};break;
      }
      if(!point)throw new Error('Unable to place a stranded person on land');
      P.x.push(point.x);P.y.push(point.y);P.z.push(core.elevAt(T,point.x,point.y)+1);P.roofH.push(0);P.cls.push(point.cls);P.dev.push(1);P.group.push(g);
    }
  }
  return P;
}
