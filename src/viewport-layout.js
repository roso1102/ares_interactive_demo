export function isLandscapeTablet(width,height,coarse=false){
  return width>=744&&width>height&&(width<1280||(coarse&&width<=1600));
}

export function landscapeMapZoom(width,height,S){
  // Keep the stranded valley readable, with enough vertical extent for its groups.
  return Math.max(1,height/width,height*S/(width*3200));
}
