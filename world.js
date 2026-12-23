import * as T from 'three'
import {Model,pi,tree,flowers,bush,wood,white,gold,random,dispose} from './shapes.js'
import {plots} from './catalog.js'
import {houseModel} from './house.js'

function path(m,x,z,endX,endZ,width,c='#f4ce86',y=.005){
 const length=Math.hypot(endX-x,endZ-z)
 m.box(c,(x+endX)/2,y,(z+endZ)/2,width,.018,length+.08,0,0,Math.atan2(endX-x,endZ-z))
 m.cyl(c,x,y,z,width,.018,width)
}
function terrain(index){
 const {x,z}=plots[index]
 const m=new Model(index+74),rand=m.rand
 const road='#ffdc9b'
 if(index<5){
  for(let j=0;j<30;j++){
   const a=rand()*18-9,b=-7-rand()*9
   if(index===2&&Math.abs(a)>6.7)continue
   m.at(a,0,b,0,()=>tree(m,[1,5,1,2,3,1][j%6]),.72+rand()*.72)
  }
 }
 for(let j=0;j<7;j++){
  const a=rand()*12-6,b=9.5+rand()*1.2
  bush(m,a,b,.69+rand())
 }
 for(let i=0;i<125;i++){
  const a=rand()*17-8.5,b=rand()*16-9
  if(Math.abs(a)<3.3&&Math.abs(b)<2.5||Math.abs(a)<.98||b>5.4)continue
  m.ball(i%3?'#a0ce51':'#abd45c',a,-.036,b,.35+rand()*1.5,.09,.38+rand()*.6)
  m.box('#7eb842',a,.085,b,.057,.17,.05,-.3)
  m.box('#7eb842',a+.08,.07,b,.045,.135,.042,.4)
  if(i%6===1)flowers(m,a,.035,b,5,i%4===1?'#ffce32':'#ff9260',.149)
 }
 const next=index%5===4?{x:x+9,z}:plots[index+1]
 path(m,0,6.65,next.x-x,6.65+next.z-z,2.58,road)
 if(index%5===0)path(m,-9,6.65,0,6.65,2.58,road)
 if(index%5===0||index%5===4||index%5===2){
  const sign=index%5===0?-1:1
  const prev=plots[index-5]||{x,z:z-18}
  const a=sign*7.21
  path(m,a,7,a+sign*1.2,-2,2.1,road)
  path(m,a+sign*1.2,-2,a+prev.x-x,prev.z-z+6.8,2.1,road)
 }
 path(m,0,2.43,0,6.62,1.69,road)
 for(let i=0;i<6;i++)m.round(i%2?'#ffedc9':'#fef5d4',rand()*.2-.1,.046,2.95+i*.56,1.1+rand()*.3,.08,.44,0,0,rand()*.24-.12)
 for(let i=0;i<24;i++){
  const a=rand()*15,b=6.65+(next.z-z)*a/17+(rand()-.5)*2
  m.ball(i%2?'#ffeabb':'#efbd76',a,.023,b,.14+rand()*.34,.025,.19)
 }
 for(let i=0;i<10;i++){
  const a=-6.25+rand()*12.5,b=-4.6-rand()*1.35
  bush(m,a,b,.8+rand()*.79)
  if(i%2===1)m.at(a,0,b-.65,0,()=>tree(m,[1,2,5,1,0,3][i%6]),.77+rand()*.48)
 }
 for(let side of [-1,1]){
  for(let j=0;j<4;j++)bush(m,side*(5.62+rand()*.5),-3.2+j*1.84,.82+rand()*.48)
  for(let j=0;j<3;j++)flowers(m,side*(2.2+j*1.33),0,4.97,9,j%2?'#ff9075':'#ffca28',.197)
  for(let j=0;j<5;j++)m.ball(j%2?'#b8bca2':'#dddbb6',side*(5.45+rand()*.73),.15,3.6+rand(),.6,.49,.53)
 }
 // A winding stream on the west side of the central lane.
 if(index%5===2){
  const curve=t=>-8.1+Math.sin(t*.35)*.87
  for(let t=-10;t<10;t+=.6){
   const a=curve(z+t),b=curve(z+t+.6)
   path(m,a,t,b,t+.6,3.2,'#ffe3aa',.026)
   path(m,a,t,b,t+.6,2.76,'#5dcad4',.052)
   m.round('#aff2e3',a+rand()*1.8-.91,.071,t,.18+rand()*.72,.016,.053)
   if(t<4.5&&rand()>.44)m.ball('#cbc8b5',a+1.4,.15,t,.58,.54,.57)
  }
  const bridgeZ=5.62
  m.at(curve(z+bridgeZ),.15,bridgeZ,-.1,()=>{
   for(let j=-5;j<=5;j++)m.round(j%2?'#d48645':'#e19c5d',j*.35,0,0,.335,.21,2.37)
   for(let k of [-1,1]){
    m.box(wood,0,.63,k*1.12,4,.14,.12)
    for(let j=-1;j<=1;j++)m.box(wood,j*1.79,.37,k*1.12,.19,1,.19)
   }
  })
 }
 return m.group()
}
function player(id){
 const m=new Model()
 const coat=['#fa7959','#5c9fe2','#ffba31','#dc88be','#20b198'][id%5]
 m.shadow(0,0,0,1,.77)
 for(let s of [-1,1]){
  m.round('#434c56',.117*s,.13,0,.17,.26,.2)
  m.round(wood,.117*s,.082,.046,.205,.14,.28)
  m.ball('#ffcc9c',s*.244,.37,.01,.17,.32,.18)
  m.ball(coat,s*.244,.49,.01,.19,.23,.21)
 }
 m.shape('pot',coat,0,.42,0,.41,.44,.45,0,pi)
 m.round('#ffce9e',0,.88,0,.65,.6,.6)
 for(let s of [-1,1])m.ball('#422e2a',.135*s,.89,.299,.069,.1,.067)
 m.round('#623723',0,1.12,-.05,.71,.29,.65)
 m.round('#623723',0,.92,-.22,.71,.49,.27)
 m.cyl(coat,0,1.23,0,.86,.09,.86)
 m.shape('soft',coat,0,1.27,0,.66,.41,.66)
 return m.group()
}
export function world(canvas){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false})
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFShadowMap
 renderer.shadowMap.autoUpdate=false
 const scene=new T.Scene()
 scene.background=new T.Color('#ace1f9')
 scene.fog=new T.FogExp2('#fff9dd',.033)
 const ortho=new T.OrthographicCamera(-1,1,1,-1,.1,115)
 const perspective=new T.PerspectiveCamera(58,1,.08,82)
 let camera=ortho
 const sun=new T.DirectionalLight('#fff0d2',2.26)
 sun.castShadow=true
 sun.shadow.mapSize.set(1536,1536)
 Object.assign(sun.shadow.camera,{left:-13,right:13,top:13,bottom:-13,near:.1,far:66})
 sun.shadow.normalBias=.022
 sun.shadow.bias=-.00023
 sun.shadow.radius=2.25
 scene.add(new T.HemisphereLight('#fffaff','#ffe2d4',1.73),sun,sun.target)
 const ground=new T.Mesh(new T.PlaneGeometry(200,220),new T.MeshStandardMaterial({color:'#9bd45c'}))
 ground.rotation.x=-pi/2
 ground.position.z=44
 ground.receiveShadow=true
 scene.add(ground)
 const nodes=new Map(), people=new Map()
 const grid=new T.GridHelper(12,24,0xffffff,0xffffff)
 grid.position.y=.15
 grid.material.transparent=true
 grid.material.opacity=.37
 scene.add(grid)
 let dirty=true,lastKey=''
 function invalidate(){dirty=true;renderer.shadowMap.needsUpdate=true}
 function resize(){
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.65))
  renderer.setSize(innerWidth,innerHeight,false)
  perspective.aspect=innerWidth/innerHeight
  perspective.updateProjectionMatrix()
  invalidate()
 }
 resize()
 function refresh(state){
  const {mine,walk,inside,houses,cut,pos,preview}=state
  const focus=walk?pos:plots[mine]
  plots.forEach(({x,z},i)=>{
   const dist=Math.hypot(focus.x-x,focus.z-z)
   const current=nodes.get(i)
   if(dist>(walk?35:21)||(!walk&&z-focus.z>10)){
    if(current){dispose(current.plot);dispose(current.building);nodes.delete(i)}
    return
   }
   const node=current||{plot:terrain(i)}
   if(!current){
    scene.add(node.plot)
    node.plot.position.set(x,0,z)
    nodes.set(i,node)
   }
   const house=i===mine&&preview?preview:houses[i]
   const hideRoof=walk?inside===i:i===mine&&cut
   if(node.house===house&&node.hideRoof===hideRoof) return
   if(node.building)dispose(node.building)
   const m=new Model()
   houseModel(m,house,hideRoof,walk&&inside===i)
   node.building=m.group()
   node.house=house
   node.hideRoof=hideRoof
   node.building.position.set(x,0,z)
   scene.add(node.building)
  })
  grid.visible=!walk&&!!state.grid
  grid.position.set(plots[mine].x,.149,plots[mine].z)
  invalidate()
 }
 function draw(state){
  const {walk,inside,pos,mine,yaw,pitch,zoom,cut}=state
  const aspect=innerWidth/innerHeight
  const f=walk?pos:plots[mine]
  const key=[yaw,pitch,zoom,cut,walk,inside,mine,f.x,f.z].join()
  if(key===lastKey&&!dirty)return
  lastKey=key
  dirty=false
  if(walk){
   scene.fog.density=.046
   camera=perspective
   camera.position.set(f.x,inside===null?1.65:1.45,f.z)
   camera.rotation.order='YXZ'
   camera.rotation.set(pitch,yaw,0)
   camera.fov=66/zoom
   camera.updateProjectionMatrix()
  }else{
   scene.fog.density=0
   camera=ortho
   const height=Math.max(cut?9.5:15.3,(cut?10.2:16.4)/aspect)/zoom
   const offset=(document.querySelector('#dock')?.offsetHeight||185)*.31/innerHeight*height
   Object.assign(camera,{top:height/2-offset,bottom:-height/2-offset,left:-height*aspect/2,right:height*aspect/2})
   camera.updateProjectionMatrix()
   const aim=new T.Vector3(f.x,cut?.26:1.95,f.z+.42)
   camera.position.copy(aim).add(new T.Vector3().setFromSphericalCoords(39,cut?.64:pi/2-pitch,yaw))
   camera.lookAt(aim)
  }
  if(sun.target.position.distanceTo(new T.Vector3(f.x,0,f.z))>3||renderer.shadowMap.needsUpdate){
   sun.target.position.set(f.x,0,f.z)
   sun.position.set(f.x-9,17,f.z+8)
   renderer.shadowMap.needsUpdate=true
  }
  renderer.render(scene,camera)
 }
 function point(x,y,level=.1){
  const ray=new T.Raycaster()
  ray.setFromCamera(new T.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),camera)
  return ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-level),new T.Vector3())
 }
 function person(id,p){
  if(people.has(id)&&!p){dispose(people.get(id));people.delete(id)}
  if(p){
   if(!people.has(id)){const g=player(id);people.set(id,g);scene.add(g)}
   const g=people.get(id)
   g.rotation.y=Math.atan2(p.x-g.position.x,p.z-g.position.z)
   g.position.set(p.x,.12,p.z)
  }
  invalidate()
 }
 return {refresh,draw,resize,point,person,invalidate}
}

