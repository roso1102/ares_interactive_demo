// Guesses are geometric areas, without camera, radio or deployment claims.
export function guessScore(data,set){
  const found=new Uint8Array(data.people.n),r2=(data.guessRadius??data.radius)**2;
  for(const site of set){
    const [x,y]=data.sites[site];
    for(let i=0;i<data.people.n;i++)
      if((data.people.x[i]-x)**2+(data.people.y[i]-y)**2<=r2)found[i]=1;
  }
  const count=found.reduce((sum,v)=>sum+v,0);
  return {found,count,missed:data.people.n-count,cov:count/data.people.n};
}
