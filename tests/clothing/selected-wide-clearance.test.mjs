// Intosica MIT regression test, a6588be; used with the current fit implementation.
import test from 'node:test'
import assert from 'node:assert/strict'
import {project} from '../../src/clothing/stretch-fit.js'
import {bodyColliders} from '../../src/clothing/cloth-contact.js'

// Half a cylinder along y, given by its radius and the spacing of its columns.
function tube(radius,spacing,lift=0,height=.1){
  const columns=Math.ceil(Math.PI*radius/spacing)+1,rows=Math.ceil(height/spacing)+1,positions=[],triangles=[]
  for(let j=0;j<rows;j++)for(let i=0;i<columns;i++){
    const a=Math.PI*i/(columns-1)
    positions.push(-(radius+lift)*Math.cos(a),height*j/(rows-1),(radius+lift)*Math.sin(a))
    if(i&&j){const k=j*columns+i;triangles.push(k-columns-1,k-columns,k,k-columns-1,k,k-1)}
  }
  return {positions:Float64Array.from(positions),triangles:Uint32Array.from(triangles)}
}
const tree=body=>bodyColliders({triangles:body.triangles},{positions:Float32Array.from(body.positions)})[0].tree
// Closest any point of any face comes to the axis, away from the open rims.
function nearest({positions:p,triangles:t}){
  let least=Infinity
  for(let k=0;k<t.length;k+=3){
    const v=[0,1,2].map(e=>[p[3*t[k+e]],p[3*t[k+e]+2]])
    if(v.some(q=>q[1]<.01))continue
    for(let i=0;i<=8;i++)for(let j=0;j<=8-i;j++){
      const w=[i/8,j/8,1-(i+j)/8]
      least=Math.min(least,Math.hypot(w.reduce((s,x,n)=>s+x*v[n][0],0),w.reduce((s,x,n)=>s+x*v[n][1],0)))
    }
  }
  return least
}

test('wide fabric faces clear a tightly curved skin, also where the skin is rounder than its own faces',()=>{
  const radius=.035,body=tube(radius,.02),corners=tube(radius,.03,.002),whole=tube(radius,.03,.002)
  project(tree(body),corners.positions,null,.002)
  project(tree(body),whole.positions,null,.002,whole.triangles)
  assert.ok(nearest(corners)<radius-.0005,'the corners alone are not enough here')
  assert.ok(nearest(whole)>radius-.0002,'skin shows by '+1000*(radius-nearest(whole)))
})

test('ordinary faces and gentle curves are left exactly as fitted',()=>{
  for(const [radius,skin,cloth] of [[.035,.008,.008],[.15,.012,.017]]){
    const body=tube(radius,skin),a=tube(radius,cloth,.001),b=tube(radius,cloth,.001)
    project(tree(body),a.positions,null,.002)
    project(tree(body),b.positions,null,.002,b.triangles)
    assert.deepEqual(b.positions,a.positions)
  }
})
