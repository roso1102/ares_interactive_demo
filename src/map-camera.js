export const viewportScale=(width,S,zoom)=>width*zoom/S;
export const overviewZoom=(width,height)=>Math.min(1,height/width);
export const coverZoom=(width,height)=>Math.max(1,height/width);
export function pinchCamera({width,height,S,startZoom,startDistance,distance,anchor,midpoint}){
  const zoom=Math.max(overviewZoom(width,height),Math.min(8,startZoom*distance/Math.max(1,startDistance)));
  const scale=viewportScale(width,S,zoom);
  return {zoom,center:[anchor[0]-(midpoint[0]-width/2)/scale,anchor[1]+(midpoint[1]-height/2)/scale]};
}
