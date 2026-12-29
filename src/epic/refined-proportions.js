import {smooth} from '../math/mesh.js'

// Adapted from intosica/humanoit-intosica (MIT), a6588be.
// Optional generic shaping controls; no changes to legacy presets.
export const selectedProportions=[
 ['headScale','Head scale (independent)',-15,25],
 ['neckTop','Upper neck width',-30,30],
 ['neckLength','Neck length',-40,25,'mm'],
 ['shoulderSlope','Shoulder slope',-30,30,'mm'],
 ['shoulderZ','Shoulder forward',-30,30,'mm'],
 ['upperBack','Upper back',-35,35,'mm'],
 ['wrist','Wrist width',-25,25]
].map(([id,label,min,max,unit='%'])=>({id,label,min,max,unit,step:1,default:0}))

const armBone=/^(upperarm|lowerarm|wrist|hand|middle|index|ring|pinky|thumb|elbow)_/
function armCarry(lateral,ay,bone=false){
 const shaft=bone?1:smooth(.162,.246,lateral)*Math.max(smooth(1.1,1.25,ay),smooth(.207,.303,lateral))
 const yoke=smooth(.025,.179,lateral)*smooth(1.171,1.401,ay)*smooth(1.515,1.432,ay)
 return shaft+(1-shaft)*yoke
}

// Input and output are in bind-space metres. The original warp stays
// untouched when the new sliders are zero. Apply to skin and joints together.
export function selectedWarp(X,Y,Z,{x,y,z,tx,ty,tz,hy,hz,ex,ey,ez,wx,wy,wz,bone,arm,v}){
 if(v.shoulderSlope||v.shoulderZ){
  const carry=armCarry(tx,ty,bone!==undefined&&armBone.test(bone))
  Y-=v.shoulderSlope*carry; Z+=v.shoulderZ*carry
 }
 if(v.upperBack&&bone===undefined&&tx<.255&&ty<1.5){
  const hump=Math.exp(-(((ty-1.365)/.11)**2))*smooth(1.5,1.41,ty)
  Z+=v.upperBack*hump*smooth(.01,-.072,tz)*smooth(.255,.075,tx)
 }
 if(v.neckTop||v.neckLength||v.headScale){
  const front=smooth(-.052,.06,tz),lateral=smooth(.143,.102,tx)
  if(v.neckTop){
   const w=smooth(1.445,1.49,ty)*smooth(1.575-.075*front,1.525-.06*front,ty)*smooth(.064,.048,tx)*smooth(.07,.04,tz)
   X+=X*v.neckTop*w; Z+=(Z-hz+.012)*v.neckTop*w
  }
  if(v.headScale){
   const frontHead=smooth(-.02,.05,tz),w=smooth(1.505-.06*frontHead,1.565-.08*frontHead,ty)*lateral*v.headScale
   X+=X*w; Y+=(y-(hy-.045))*w; Z+=(z-hz)*w
  }
  Y+=v.neckLength*smooth(1.427-.042*front,1.568-.078*front,ty)*lateral
 }
 if(v.wrist&&arm){
  const fx=wx-ex,fy=wy-ey,fz=wz-ez,l2=fx*fx+fy*fy+fz*fz
  if(l2>1e-10){
   const t=((x-ex)*fx+(y-ey)*fy+(z-ez)*fz)/l2
   const w=arm*v.wrist*Math.exp(-(((t-.96)/.22)**2))
   X+=w*(x-ex-t*fx);Y+=w*(y-ey-t*fy);Z+=w*(z-ez-t*fz)
  }
 }
 return [X,Y,Z]
}