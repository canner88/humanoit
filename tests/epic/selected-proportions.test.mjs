import test from 'node:test'
import assert from 'node:assert/strict'
import {checkProportions,primaryProportions,proportions,shapeProportions} from '../../src/epic/proportions.js'
const points={
 root:[0,0,0],head:[0,1.6,0],upperarm_l:[.18,1.4,0],lowerarm_l:[.33,1.2,0],
 hand_l:[.45,.98,.12],thigh_l:[.1,.9,0],calf_l:[.1,.46,0],foot_l:[.1,.08,0],
 thigh_out_l:[.18,.94,.03],index_03_l:[.5,.88,.2],index_03_r:[-.5,.88,.2],
 tricep_l:[.30,1.3,.04],sternum:[0,1.34,.12],forehead:[.04,1.65,.04],
 neckSide:[.035,1.52,0],upperBackSurface:[.06,1.365,-.1],wristSurface:[.47,.98,.12]
}
const names=Object.keys(points),positions=Float32Array.from(Object.values(points).flat())
const data={jointNames:names,anchor:positions,jointBase:positions.map(x=>x*100),contours:[],triangles:[0,1,2]}
const rest={positions,joints:positions.slice()}
const fit=settings=>shapeProportions(data,rest,settings)
const point=(body,key,field='positions')=>Array.from(body[field].slice(names.indexOf(key)*3,names.indexOf(key)*3+3))
test('seven opt-in sliders validate without expanding legacy automatic fitting',()=>{
 const ids=['headScale','neckTop','neckLength','shoulderSlope','shoulderZ','upperBack','wrist']
 for(const id of ids){assert.ok(proportions.some(x=>x.id===id));assert.ok(!primaryProportions.some(x=>x.id===id))}
 checkProportions(Object.fromEntries(ids.map(id=>[id,5])))
 assert.throws(()=>checkProportions({neckLength:200}),/Invalid body proportion/)
 assert.equal(fit(Object.fromEntries(ids.map(id=>[id,0]))),rest)
})
test('head scale and neck length leave torso and hands unchanged',()=>{
 const b=fit({headScale:20,neckLength:20})
 assert.ok(point(b,'forehead')[1]>point(rest,'forehead')[1]+.015)
 for(const name of ['sternum','hand_l','thigh_out_l','root'])assert.deepEqual(point(b,name),point(rest,name))
 assert.deepEqual(point(b,'head'),point(b,'head','joints'))
})
test('optional shoulder motion carries distal arms on both sides but not pelvis',()=>{
 const b=fit({shoulderSlope:20,shoulderZ:15})
 for(const name of ['index_03_l','index_03_r']){
  assert.ok(Math.abs(point(b,name)[1]-point(rest,name)[1]+.02)<1e-6)
  assert.ok(Math.abs(point(b,name)[2]-point(rest,name)[2]-.015)<1e-6)
  assert.deepEqual(point(b,name),point(b,name,'joints'))
 }
 assert.deepEqual(point(b,'thigh_out_l'),point(rest,'thigh_out_l'))
})
test('wrist width expands radial surface without shifting wrist pivot',()=>{
 const b=fit({wrist:20})
 assert.notDeepEqual(point(b,'wristSurface'),point(rest,'wristSurface'))
 assert.deepEqual(point(b,'hand_l'),point(rest,'hand_l'))
 assert.deepEqual(point(b,'thigh_out_l'),point(rest,'thigh_out_l'))
})
test('upper-back surface adjustment does not displace its skeleton',()=>{
 const b=fit({upperBack:20})
 assert.ok(point(b,'upperBackSurface')[2]>point(rest,'upperBackSurface')[2])
 assert.deepEqual(point(b,'upperBackSurface','joints'),point(rest,'upperBackSurface','joints'))
})
test('legacy hand and hip behavior is preserved',()=>{
 assert.ok(Math.abs(point(fit({hand:20}),'index_03_l')[0]-.51)<1e-6)
 assert.ok(Math.abs(point(fit({shoulderY:-30}),'index_03_r')[1]-.85)<1e-6)
 for(const val of [{hip:10},{pelvisY:30},{seatDepth:15},{seatZ:-20}])
  for(const name of ['hand_l','index_03_l','index_03_r'])assert.deepEqual(point(fit(val),name),point(rest,name))
})