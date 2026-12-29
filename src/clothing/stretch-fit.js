import {jacketBuilder} from './jacket-builder.js'
import {foldClearance,foldDepth} from './fold-clearance.js'
import {bodyColliders} from './cloth-contact.js'
import {nightDesigns} from './night.js'
import {cutProjectGeometry} from './project-geometry.js'
import {sandTop} from './sand-top.js'
import {sandShorts} from './sand-shorts.js'
import {normals} from '../math/mesh.js'
import {rounding,coverWide} from './wide-clearance.js'

export const stretchCuts={
  projectShoes:[cutProjectGeometry],projectProp:[cutProjectGeometry],projectGarment:[cutProjectGeometry],
  sandTop:[sandTop],sandShorts:[sandShorts],
  ...Object.fromEntries(Object.entries(nightDesigns).map(([type,design])=>[type,[design.cut]]))
}

export function cutPanels(body,ref,item,parts=stretchCuts[item.type]){
  const builder=jacketBuilder(ref)
  if(item.geometry||Object.hasOwn(nightDesigns,item.type))builder.occlusion=[]
  for(const part of parts)part(builder,body,ref,item)
  const cut=builder.finish()
  if(builder.occlusion){
    cut.occlusion=new Float32Array(cut.regions.length)
    builder.occlusion.forEach((v,i)=>cut.occlusion[i]=v)
  }
  return cut
}

// Small hard fittings and jewellery can lie closer than a fabric panel.
// Keep the same separation for construction, worker refit and direct edits.
export function project(tree,p,contacts,clearance=.002,indices){
  const radius=.032,limit=contacts?Infinity:radius
  let out,folds,skin
  const wide=indices?.length&&tree.triangles&&tree.positions
  const shade=()=>skin??=normals(tree.positions,tree.triangles)
  let deepest = 0
  for(let i=0;i<p.length;i+=3){
    const x=p[i],y=p[i+1],z=p[i+2]
    // Only a confirmed interior can override the normal capture radius.
    let inside=false
    if(!tree.closest(x,y,z,limit,null)){
      inside=tree.encloses?.(x,y,z)
      if(!inside||!tree.closest(x,y,z,Infinity,null))continue
    }
    if(contacts){
      contacts[i]=tree.face;contacts[i+1]=tree.u;contacts[i+2]=tree.v
    }
    const gap=tree.dx*tree.nx+tree.dy*tree.ny+tree.dz*tree.nz
    const target=wide&&gap<clearance+.008?clearance+rounding(tree,shade):clearance
    if(gap>=target)continue
    const d=target-gap
    const far=tree.dx*tree.dx+tree.dy*tree.dy+tree.dz*tree.dz>=radius*radius
    if(far||d>foldDepth){
      inside||=tree.encloses?.(x,y,z)
      if(far&&!inside)continue
      if(inside&&d>foldDepth){
        folds??=foldClearance()
        folds.support(x,y,z,tree,d)
      }
    }
    deepest = Math.max(deepest, -gap)
    out??=p.slice()
    out[i]+=tree.nx*d;out[i+1]+=tree.ny*d;out[i+2]+=tree.nz*d
  }
  folds?.apply(tree,p,out,clearance,contacts)
  if(out)p.set(out)
  if(wide)coverWide(tree,p,indices,clearance,shade)
  return deepest
}

// A change of relief leaves the panel topology, seams and materials
// intact. Return only attributes that depend on the new fitting surface.
export function refitStretch(body,ref,item){
  const {positions,uv,occlusion,indices}=cutPanels(body,ref,item)
  const base=positions.slice(),contacts=new Float32Array(base.length)
  project(bodyColliders(body,ref)[0].tree,base,contacts,nightDesigns[item.type]?.clearance,indices)
  return {positions,uv,occlusion,base,contacts}
}
