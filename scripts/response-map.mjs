// Archived OSM geometry + observed scar; candidate approaches, never safe routes.
export function buildResponseMap(roads,hazard,S,G){
  const cell=S/(G-1),half=S/2,n=G*G,dist=new Int32Array(n).fill(1e8),queue=[];
  for(let k=0;k<n;k++)if(hazard[k]){dist[k]=0;queue.push(k);}
  for(let at=0;at<queue.length;at++){
    const k=queue[at],x=k%G,y=Math.floor(k/G);
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const i=x+dx,j=y+dy;if(i<0||j<0||i>=G||j>=G)continue;
      const q=j*G+i;if(dist[q]>dist[k]+1){dist[q]=dist[k]+1;queue.push(q);}
    }
  }
  const distance=([x,y])=>dist[Math.max(0,Math.min(G-1,Math.round((y+half)/cell)))*G+Math.max(0,Math.min(G-1,Math.round((x+half)/cell)))]*cell;
  const nodes=[],keys=new Map(),crossings=[];
  function node(p,road){
    if(Math.abs(p[0])>half||Math.abs(p[1])>half||distance(p)<=cell*2)return -1;
    const key=p.map(v=>v.toFixed(1)).join(',');if(keys.has(key))return keys.get(key);
    const id=nodes.length;nodes.push({p:p.map(v=>Math.round(v*10)/10),road,edges:[]});keys.set(key,id);return id;
  }
  for(const road of roads.filter(r=>r.cls<=3)){
    let previous=-1;
    for(let j=1;j<road.pts.length;j++){
      const a=road.pts[j-1],b=road.pts[j],steps=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/20));
      for(let t=j===1?0:1;t<=steps;t++){
        const f=t/steps,p=[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f],current=node(p,road.name||'Mapped local road');
        if(current<0&&distance(p)<=cell&&Math.abs(p[0])<half&&Math.abs(p[1])<half&&crossings.every(q=>Math.hypot(q[0]-p[0],q[1]-p[1])>350))crossings.push(p.map(v=>Math.round(v)));
        if(previous>=0&&current>=0&&previous!==current){const length=Math.hypot(...nodes[current].p.map((v,i)=>v-nodes[previous].p[i]));nodes[previous].edges.push([current,length]);nodes[current].edges.push([previous,length]);}
        previous=current;
      }
    }
  }
  const definitions=[['H1','Panchayat','village',[-1900,2200]],['H2','Police','police',[2400,1100]],['H3','Hospital','hospital',[-650,-1200]]];
  const hubs=definitions.map(([id,label,kind,target])=>{
    let best=-1,score=Infinity;
    nodes.forEach((v,i)=>{if(distance(v.p)<300||!v.edges.length||Math.abs(v.p[0])>half*.91||Math.abs(v.p[1])>half*.91)return;const d=Math.hypot(v.p[0]-target[0],v.p[1]-target[1]);if(d<score){score=d;best=i;}});
    if(best<0)throw new Error('No illustrative local hub can be placed outside the mapped scar');
    return {id,label,kind,x:nodes[best].p[0],y:nodes[best].p[1],node:best,illustrative:true};
  });
  const options=[];
  for(const hub of hubs){
    const costs=new Float64Array(nodes.length).fill(Infinity),prev=new Int32Array(nodes.length).fill(-1),done=new Uint8Array(nodes.length);costs[hub.node]=0;
    for(let step=0;step<nodes.length;step++){
      let at=-1,best=Infinity;for(let i=0;i<nodes.length;i++)if(!done[i]&&costs[i]<best){best=costs[i];at=i;}
      if(at<0)break;done[at]=1;
      for(const [next,length] of nodes[at].edges)if(costs[next]>best+length){costs[next]=best+length;prev[next]=at;}
    }
    nodes.forEach((v,i)=>{const near=distance(v.p);if(near>250||near<=cell*2||costs[i]<250||!Number.isFinite(costs[i]))return;options.push({hub,i,prev,length:costs[i],score:near+costs[i]/25});});
  }
  options.sort((a,b)=>a.score-b.score);const access=[];
  for(const option of options){
    const point=nodes[option.i].p;if(access.some(a=>Math.hypot(a.point[0]-point[0],a.point[1]-point[1])<650))continue;
    const path=[];let i=option.i;while(i>=0){path.push(nodes[i].p);i=option.prev[i];}
    access.push({id:`A${access.length+1}`,hubId:option.hub.id,road:nodes[option.i].road,point,path:path.reverse(),length:Math.round(option.length),status:'Candidate entry / exit · ground verification required'});
    if(access.length===3)break;
  }
  return {hubs:hubs.map(({node,...hub})=>hub),access,crossings:crossings.slice(0,12),source:'Archived OSM roads + observed landslide mask',hazardBufferMetres:Math.round(cell*2)};
}
