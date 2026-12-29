// Adapted from intosica/humanoit-intosica a6588be (MIT). Generic cloth-edge clearance.
export function rounding(tree,shade){
  const {positions:p,triangles:t,face:f,u,v}=tree
  // Only a mesh has faces to round. A plain distance field is exact already.
  if(!t||!p||!Number.isInteger(f)||f<0||f+2>=t.length||!Number.isFinite(u)||!Number.isFinite(v))return 0
  const w=1-u-v,i=3*t[f],j=3*t[f+1],k=3*t[f+2]
  const long=(a,b)=>(p[a]-p[b])**2+(p[a+1]-p[b+1])**2+(p[a+2]-p[b+2])**2>.014*.014
  if(!long(i,j)&&!long(j,k)&&!long(k,i))return 0
  const n=shade()
  // Same edge curve as the refined skin in studio/anatomy-mesh.js.
  const rise=(a,b)=>{
    const x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2],lean=c=>n[c]*tree.nx+n[c+1]*tree.ny+n[c+2]*tree.nz
    return .5*((x*n[b]+y*n[b+1]+z*n[b+2])*lean(b)-(x*n[a]+y*n[a+1]+z*n[a+2])*lean(a))
  }
  return Math.max(0,w*u*rise(i,j)+u*v*rise(j,k)+v*w*rise(k,i)-.001)
}

// A fabric face is flat. Stretched wide over a tight curve it cuts through the
// skin although all of its corners clear it. Hold the middle of every wide edge
// off the skin as well, by moving both ends. It may come half a millimetre
// closer than the corners, so gentle curves stay exactly as fitted.
export function coverWide(tree,p,indices,fabric,shade){
  const wide=[],seen=new Set(),moved=new Map()
  for(let f=0;f<indices.length;f+=3)for(let e=0;e<3;e++){
    const a=3*indices[f+e],b=3*indices[f+(e+1)%3]
    if((p[a]-p[b])**2+(p[a+1]-p[b+1])**2+(p[a+2]-p[b+2])**2<=.018*.018)continue
    const id=Math.min(a,b)*p.length+Math.max(a,b)
    if(!seen.has(id)){seen.add(id);wide.push(a,b)}
  }
  for(let pass=0;pass<3;pass++){
    let clear=true
    for(let i=0;i<wide.length;i+=2){
      const a=wide[i],b=wide[i+1]
      if(!tree.closest(.5*(p[a]+p[b]),.5*(p[a+1]+p[b+1]),.5*(p[a+2]+p[b+2]),.02,null))continue
      const need=fabric-.0005+rounding(tree,shade)-tree.dx*tree.nx-tree.dy*tree.ny-tree.dz*tree.nz
      // Anything deeper is a fold or another limb, not a flat face.
      if(need<.00002||need>.01)continue
      clear=false
      for(const k of [a,b]){
        if(!moved.has(k))moved.set(k,[p[k],p[k+1],p[k+2]])
        p[k]+=need*tree.nx;p[k+1]+=need*tree.ny;p[k+2]+=need*tree.nz
      }
    }
    if(clear)break
  }
  if(!moved.size)return
  // Panels meet in separate vertices at a seam. Keep them together.
  const key=q=>q.map(v=>Math.round(v*1e5)).join(),seams=new Map()
  for(const [k,from] of moved){
    const id=key(from),to=[p[k],p[k+1],p[k+2]],old=seams.get(id)
    if(!old||Math.hypot(...to.map((v,c)=>v-from[c]))>Math.hypot(...old.map((v,c)=>v-from[c])))seams.set(id,to)
  }
  for(let k=0;k<p.length;k+=3){
    const to=seams.get(key(moved.get(k)??[p[k],p[k+1],p[k+2]]))
    if(to){p[k]=to[0];p[k+1]=to[1];p[k+2]=to[2]}
  }
}

