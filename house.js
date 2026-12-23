import {pi,wood,dark,white,gold,flowers} from './shapes.js'
import {lookup} from './catalog.js'
import {object} from './objects.js'
const walls=['#ffebbc','#fffbef','#e7d1ad','#ffefcd','#ecc887','#c78a52','#9edad3','#ffc4a2']
const roofs=['#db5132','#e9dfce','#449ace','#404960','#e8a542','#487767','#ab6c3e','#8761ac']
const frames=['#8b4928','#445660','#f2eee1','#82412a','#9f6237','#744632','#faf8cd','#fff2db']
const doors=['#299f94','#528492','#eb664b','#a45b30','#bb7b45','#6c4933','#6eada2','#ee844b']
function attic(m,y,z){
 m.shape('disk',dark,0,y,z,.94,.12,.94,0,pi/2)
 m.shape('disk','#69bcd6',0,y,z+.075,.78,.12,.78,0,pi/2)
 m.shape('ring',white,0,y,z+.15,.92,.92,.92)
 m.box(white,0,y,z+.15,.075,.77,.05)
 m.box(white,0,y,z+.15,.77,.075,.05)
}
function windowPart(m,i,tint){
 const w=[1.17,1.68,1.55,1.48,1.17,1.2,1.45,1.13][i],h=i===1?1.94:1.22
 const frame=tint||frames[i]
 if(i===7){attic(m,0,0);return}
 m.box(frame,0,0,0,w+.16,h+.16,.12)
 m.box('#417388',0,0,.08,w,h,.065)
 m.box('#89d5e5',0,-.08,.117,w-.09,h-.22,.025)
 const count=[2,2,3,5,4,2,2][i],trim=i===0||i===5?white:frame
 for(let j=1;j<count;j++)m.box(trim,w*(j/count-.5),0,.15,.064,h,.06)
 if(i!==1&&i!==2)for(let j=0;j<(i===3?4:1);j++)m.box(trim,0,i===3?j*.25-.37:.08,.15,w,.06,.06)
 if([0,5,6].includes(i)){
  for(const side of [-1,1]){
   const x=side*(w/2+.21),c=tint||(i===0?'#389888':frame)
   m.round(c,x,0,.06,.31,h+.1,.13)
   for(let k=-3;k<=3;k++)m.box(i===0?'#76b798':dark,x,k*.155,.14,.26,.06,.045)
  }
 }
 m.box(white,0,-h/2-.1,.07,w+.35,.13,.38)
 if(i===0||i===6){
  m.round(wood,0,-.83,.23,1.32,.29,.34)
  m.box('#c77943',0,-.74,.23,1.41,.09,.41)
  m.ball('#64a935',0,-.62,.24,1.45,.27,.42)
  flowers(m,0,-.68,.25,14,'#ff4771',.18)
 }
}
function doorPart(m,i,tint){
 const c=tint||doors[i],arch=i===0||i===7
 const w=i===7?1.63:1.23,h=arch?1.48:2.08
 m.box(dark,0,h/2,0,w+.22,h,.23)
 m.box(c,0,h/2,.11,w,h,.12)
 if(arch){
  m.shape('disk',dark,0,h,0,w+.22,.22,w+.22,0,pi/2)
  m.shape('disk',c,0,h,.11,w,.12,w,0,pi/2)
  m.shape('disk','#28505c',0,h,.18,.54,.08,.54,0,pi/2)
  m.shape('ring',gold,0,h,.24,.54,.54,.64)
  m.box(white,0,h,.24,.42,.05,.04)
  m.box(white,0,h,.24,.05,.42,.04)
 }else{
  const n=[1,1,2,6,4,3,2][i]
  for(let j=0;j<n;j++)m.box([1,3,6].includes(i)?'#bce4e0':dark,w*((j+.5)/n-.5),1.27,.18,w/n-.075,1.25,.05)
  if(i===3)for(let j=0;j<5;j++)m.box(c,0,.7+j*.27,.22,w,.048,.04)
  if(i===5)m.box(c,0,1.27,.23,1.51,.13,.1,.84)
 }
 for(let j=-2;j<=2;j++)m.box('#000000',j*w/5,arch?.52:.3,.169,.008,arch?1:.55,.005)
 m.ball(gold,.43,.92,.255,.17,.17,.17)
 m.round('#cdad86',0,.055,.28,1.7,.11,.66)
}
function roof(m,i,tint){
 const c=tint||roofs[i]
 if(i===1){
  m.box('#554d48',0,.02,0,6.65,.24,5.25)
  m.box(c,0,.24,0,6.83,.28,5.42)
  for(const side of [-1,1]){
   m.box(c,0,.53,side*2.54,6.58,.36,.16)
   m.box(c,side*3.22,.53,0,.16,.36,5.22)
  }
  return
 }
 const rise=[2.06,0,1.03,1.67,1.42,3.05,1.94,2.62][i]
 const span=i===3?3.18:2.86,half=3.5
 const theta=Math.atan(rise/span),len=Math.hypot(rise,span)
 for(let j=0;j<26;j++)m.box(i===5?wood:white,0,rise*(j+.5)/26,0,6.04,rise/26+.012,Math.min(4.6,2*span*(1-j/26)))
 for(const side of [-1,1]){
  m.at(side*3.04,0,0,side*pi/2,()=>{if(rise>1.5)attic(m,.65,0)})
  m.at(0,0,0,side===1?0:pi,()=>{
   m.box(dark,0,rise/2,span/2,7,.23,len,0,theta)
   if(i===3||i===4||i===6){
    for(let j=0;j<8;j++){
     const p=(j+.5)/8
     const w=4.3+p*3.34
     const y=.18+rise*(1-p)**1.5
     m.round(c,0,y,span*p,w,i===4?.76:.39,1.02,0,theta*(1.5-p))
     if(i===3)for(let k=-11;k<=11;k++)m.cyl('#626477',k*w/23,y+.18,p*span,.126,.76,.126,0,pi/2+theta*(1.5-p))
    }
   }else{
    m.box(c,0,rise/2+.13,span/2,7.03,.18,len+.12,0,theta)
    if(i===2){
     for(let j=-16;j<=16;j++)m.box('#83c2dd',j*.21,rise/2+.24,span/2,.07,.09,len,0,theta)
    }else{
     for(let j=0;j<9;j++){
      const p=(j+.5)/9
      for(let k=-7;k<=7;k++){
       let color=c
       if(!tint&&i===0)color=['#ed6941','#e75d32','#e96036','#d9502b','#f47744'][Math.floor(m.rand()*5)]
       m.round(color,k*.47,rise*(1-p)+.26,span*p,.477,.19,len/9+.092,0,theta-.115)
      }
     }
    }
    m.box(wood,0,.01,span,7.13,.18,.19)
    for(const k of [-1,1])m.box(white,k*3.54,rise/2+.07,span/2,.135,.255,len+.23,0,theta)
   }
  })
 }
 m.round(i===3?dark:c,0,rise+.29,0,i===3?5:7.12,.29,.39)
 if([0,5,7].includes(i)){
  m.at(-2.05,0,-.61,0,()=>{
   m.box('#c15736',0,rise+.23,0,.74,1.75,.7)
   for(let k=0;k<5;k++)m.box('#f6925c',k%2?.17:-.17,rise-.23+k*.26,.355,.31,.135,.04)
   m.round(dark,0,rise+1.14,0,.92,.25,.87)
   m.round('#ffc58c',0,rise+1.23,0,.98,.17,.93)
   m.box('#6d3928',0,rise+1.32,0,.62,.04,.58)
  })
  m.at(.18,0,1.8,0,()=>{
   for(let j=0;j<16;j++)m.box(white,0,.26+j*.099,0,2.32-j*.148,.12,1.7)
   for(const k of [-1,1])m.box(wood,k*.68,1.03,.05,2.37,.21,1.95,-k*.84)
   for(const k of [-1,1])m.box(c,k*.68,1.17,.05,2.45,.18,1.99,-k*.84)
   attic(m,.77,.85)
  })
 }
}
function outerWall(m,i,c,width){
 m.box(c||walls[i],(width/4+.36),1.4,0,width/2-.72,2.8,.17)
 m.box(c||walls[i],-(width/4+.36),1.4,0,width/2-.72,2.8,.17)
 m.box(c||walls[i],0,2.54,0,1.5,.52,.17)
}
function panel(m,house,width,front=false){
 const i=house.wall,c=house.tint.wall||walls[i]
 if(front)outerWall(m,i,c,width)
 else m.box(c,0,1.4,0,width,2.8,.17)
 for(const side of [-1,1]){
  m.box([1,2].includes(i)?'#e5dfcb':wood,side*(width/2-.09),1.4,0,.19,2.8,.26)
  if(i===3||i===0)m.box(wood,side*.86,1.4,.065,.14,2.8,.15)
  if(i===5||i===6)for(let j=0;j<11;j++)m.box(c,side*(width/4+.37),j*.24+.16,.1,width/2-.79,.212,.08)
  for(let k=0;k<Math.floor(width/1.5);k++)m.round('#bc9673',side*(1.1+.69*k),.14,.03,.675,.27,.28)
  if(i===2||i===7)for(let j=0;j<7;j++)m.box(i===7?'#ed8e6a':'#c7bba5',side*(width*.5-.47-(j%2)*.4),.46+j*.29,.1,.55,.22,.05)
 }
 m.box(i===1?'#777676':wood,0,2.7,0,width+.16,.19,.29)
}
export function sample(m,item,c){
 const i=item.style
 switch(item.type){
 case 'wall':panel(m,{wall:i,tint:{wall:c}},3.2);break
 case 'window':windowPart(m,i,c);break
 case 'door':doorPart(m,i,c);break
 case 'roof':roof(m,i,c);break
 default:object(m,item,c)
 }
}
export function houseModel(m,house,cut,inside){
 m.shadow(0,0,0,9.2,7.7)
 for(let k=0;k<15;k++)m.box(k%2?'#e6ae75':'#efbd87',0,.06,(k-7)*.301,6,.12,.297)
 m.at(0,.12,0,0,()=>{
  for(let k=0;k<4;k++){
   if(cut&&(k===0||k===1))continue
   const wide=k%2===0
   m.at(0,0,0,k*pi/2,()=>m.at(0,0,wide?2.26:2.94,0,()=>{
    panel(m,house,wide?6:4.6,k===0)
    for(const x of wide?[-1.88,1.88]:[0])m.at(x,1.44,.12,0,()=>windowPart(m,house.window,house.tint.window))
    if(k===0){
     if(!inside)m.at(0,0,.1,0,()=>doorPart(m,house.door,house.tint.door))
     for(const s of [-1,1]){
      m.box(dark,s*.94,1.84,.22,.19,.54,.21)
      m.round('#ffdc72',s*.94,1.84,.33,.22,.34,.22)
     }
    }
   }))
  }
  if(!cut)m.at(0,2.76,0,0,()=>roof(m,house.roof,house.tint.roof))
  for(const {x,z,dx,dz,c} of house.walls)m.box(c||white,x+(dx-x)/2,cut?.53:1.32,z+(dz-z)/2,Math.abs(dx-x)+.11,cut?1.06:2.64,Math.abs(dz-z)+.11)
 })
 for(const p of house.parts)m.at(p.x,Math.abs(p.x)<3&&Math.abs(p.z)<2.32?.125:.025,p.z,p.r*pi/2,()=>object(m,lookup[p.id],p.c))
}

