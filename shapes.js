import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

const geometries = {
 box:new T.BoxGeometry(), round:new RoundedBoxGeometry(1,1,1,1,.13),
 ball:new T.DodecahedronGeometry(.52,0), soft:new T.DodecahedronGeometry(.5,1),
 cylinder:new T.CylinderGeometry(.5,.5,1,12), cone:new T.CylinderGeometry(.04,.5,1,9),
 pot:new T.CylinderGeometry(.5,.37,1,10),disk:new T.CylinderGeometry(.5,.5,1,32),
 ring:new T.TorusGeometry(.45,.05,6,24)
}
const material = new T.MeshStandardMaterial({roughness:1,flatShading:true})
const shadeCanvas = document.createElement('canvas')
shadeCanvas.width=shadeCanvas.height=64
const ctx = shadeCanvas.getContext('2d')
const gradient=ctx.createRadialGradient(32,32,0,32,32,32)
gradient.addColorStop(0,'#392a22af')
gradient.addColorStop(.55,'#44332658')
gradient.addColorStop(1,'#42362400')
ctx.fillStyle=gradient
ctx.fillRect(0,0,64,64)
geometries.shade=new T.PlaneGeometry().rotateX(-Math.PI/2)
const shade=new T.MeshBasicMaterial({map:new T.CanvasTexture(shadeCanvas),transparent:true,depthWrite:false})
export const pi=Math.PI
export const wood='#975033',dark='#6b3d2c',white='#fff5d9',leaf='#68ac46',gold='#ffc34d',blue='#7ac7da'
export function random(seed){
 let n=seed
 return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}
}
export class Model{
 constructor(seed=78){
  this.parts={}
  this.frame=new T.Matrix4()
  this.rand=random(seed)
 }
 at(x,y,z,angle,draw,scale=1){
  const prev=this.frame
  this.frame=prev.clone().multiply(new T.Matrix4().makeRotationY(angle).setPosition(x,y,z)).scale(new T.Vector3(scale,scale,scale))
  draw()
  this.frame=prev
 }
 shape(type,color,x,y,z,w,h,d,rz=0,rx=0,ry=0){
  const local=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ'))
  local.setPosition(x,y,z).scale(new T.Vector3(w,h,d))
  ;(this.parts[type]??=[]).push([local.premultiply(this.frame),new T.Color(color)])
 }
 box(...args){this.shape('box',...args)}
 round(...args){this.shape('round',...args)}
 ball(...args){this.shape('ball',...args)}
 cyl(...args){this.shape('cylinder',...args)}
 shadow(x,y,z,w,d){this.shape('shade',0xffffff,x,y+.012,z,w,1,d)}
 group(){
  const g=new T.Group()
  for(const [type,list] of Object.entries(this.parts)){
   const m=new T.InstancedMesh(geometries[type],type==='shade'?shade:material,list.length)
   list.forEach(([matrix,color],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,color)})
   m.castShadow=m.receiveShadow=type!=='shade'
   g.add(m)
  }
  return g
 }
}
export function dispose(g){
 g.removeFromParent()
 g.traverse(o=>{if(o.isInstancedMesh)o.dispose()})
}
export function flowers(m,x,y,z,count=8,color=0xff837c,size=.25){
 for(let i=0;i<count;i++){
  const a=i*2.4,r=Math.sqrt(m.rand())*.56
  const xx=x+r*Math.sin(a),zz=z+r*Math.cos(a)*.56,h=size*(.65+m.rand())
  m.box('#609442',xx,y+h/2,zz,.04,h,.04)
  m.ball(i%3?color:white,xx,y+h,zz,size*.8,size*.68,size*.84)
  m.ball(gold,xx,y+h+.05,zz+.04,.084,.074,.086)
 }
}
export function tree(m,i,c){
 m.shadow(0,0,0,3.7,2.7)
 if(i===2||i===5){
  m.cyl(wood,0,.6,0,.32,1.2,.32)
  for(let k=0;k<3;k++)m.shape('cone',c||['#308666','#3b996c','#66bb72'][k],0,1.38+k*.73,0,2.32-k*.45,2,2.32-k*.45)
  return
 }
 m.cyl(wood,0,1.1,0,.38,2.2,.38)
 if(i===6){
  for(let k=0;k<8;k++)m.at(0,2.3,0,k*pi/4,()=>m.ball(c||leaf,.85,0,0,2.5,.44,.69,k%2?.35:-.23))
  return
 }
 const palette=i===3||i===7?['#f493a0','#ffaeb4','#ffced0']:i===0?['#539a38','#77ba38','#a6cf43']:['#489d49','#71b343','#94cd46']
 for(let k=0;k<4;k++){
  m.at(0,1.1,0,k*pi/2+.6,()=>{
   m.cyl(wood,.29,.35,0,.2,1,.17,-.75)
   m.shape('soft',c||palette[k%2],.66,1.17+m.rand()*.38,0,2.07,2.14,2.13)
  })
 }
 m.shape('soft',c||palette[2],0,3.22,0,2.43,2.02,2.46)
 if(i===0||i===7)for(let k=0;k<13;k++)m.at(0,0,0,k*2.4,()=>m.ball(i===0?'#f85430':white,1.46,2.25+.48*Math.cos(k*3),0,.27,.31,.27))
}
export function bush(m,x,z,s=1,c='#74b83f'){
 m.shadow(x,0,z,s*2.4,s*1.35)
 for(let j=-1;j<=1;j++)m.ball(j===0?c:'#88c946',x+s*.49*j,.36*s,z,s,(1-Math.abs(j)*.32)*s,s)
}
