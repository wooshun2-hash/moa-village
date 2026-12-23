import {pi,wood,white,blue,dark,gold,leaf,flowers,tree,bush} from './shapes.js'

const palette=['#ffae42','#649ba5','#ec735c','#7b9b7a','#e5c282','#a7673d','#4fbdad','#f493ac']
const timbers=['#ae6238','#353f50','#815641','#663e29','#bf8745','#71381e','#c68e52','#bd726c']
export function object(m,item,tint){
 const {type,style:s,kind:k}=item
 const c=tint||palette[s],frame=timbers[s]
 const w=[1,.94,1.12,1.08,.87,1.02,1.16,.98][s]
 const h=[1,.92,1.06,.75,.91,1.13,.9,1.08][s]
 const count=s%4+2
 const box=(...a)=>m.round(...a)
 function legs(y,width,depth,thick=.09){
  if(s===1||s===6){
   m.cyl(frame,0,y/2,0,thick*2,y,thick*2)
   m.cyl(frame,0,.045,0,width*.88,.09,depth*.88)
  }else for(const x of [-1,1])for(const z of [-1,1])m.box(frame,x*width*.42,y/2,z*depth*.41,thick,y,thick,s%2?x*.14:0)
 }
 function surface(y,width,depth){
  legs(y,width,depth)
  if(s===6||s===7)m.cyl(c,0,y,0,width,.14,depth)
  else box(c,0,y,0,width,.14,depth)
 }
 function railing(width,y){
  for(const x of [-1,1]){
   m.box(frame,x*width/2,y/2,0,.14,y,.16)
   m.ball(c,x*width/2,y+.05,0,.24,.23,.24)
  }
  m.box(frame,0,y*.77,0,width,.12,.12)
  m.box(frame,0,.2,0,width,.11,.11)
  for(let j=0;j<count+2;j++)m.box(c,((j+.5)/(count+2)-.5)*width,y*.5,0,.12,y*.79,.08)
 }
 function pot(y,size){
  m.shape('pot',c,0,y+size*.45,0,size,size*.9,size)
  m.cyl(frame,0,y+size*.86,0,size+.06,.09,size+.06)
 }
 function books(x,y,z,n){
  for(let j=0;j<n;j++){
   const height=.22+((s+j)%3)*.052
   m.box(palette[(s+j)%8],x+j*.13,y+height/2,z,.115,height,.24)
  }
 }
 m.shadow(0,0,0,1.65*w,1.22)
 if(type==='furniture'){
  m.at(0,0,0,0,()=>{
   if(k===0||k===1||k===4){
    const width=(k===0?2.03:.91)*w
    if(k===4){
     surface(.47*h,width,.73)
     m.at(0,.43*h,-.3,0,()=>railing(width*.9,.66*h))
     return
    }
    legs(.26,width,.96,.13)
    box(c,0,.35,0,width,.32,1)
    box(c,0,.72*h,-.39,width,.86*h,.29)
    for(const side of [-1,1])box(c,side*(width/2-.065),.55,0,s%2?.18:.24,.26+.045*s,.99)
    const n=k===0?s%2+2:1
    for(let j=0;j<n;j++){
     const x=(width-.28)*((j+.5)/n-.5)
     box(c,x,.58,.1,(width-.32)/n,.21,.72)
     box(s%2?white:c,x,.86*h,-.19,(width-.32)/n,.51*h,.22,0,-.15)
    }
    if(k===0&&s===6)box(c,.62,.39,.71,.79,.55,1.05)
    if(k===0)box(white,-width*.26,.83,.08,.46,.46,.2,.33,-.22)
   }else if([2,3,8,10,11].includes(k)){
    const width=({2:1.66,3:1.4,8:1.9,10:.6,11:.8})[k]*w
    const y=(k===3?.36:k===10?.5:.82)*h
    surface(y,width,k===10?.6:.9)
    if(k===2){books(-.69,y+.08,-.14,count);box(white,.26,y+.09,.12,.53,.035,.33)}
    if(k===11){box(frame,0,y-.19,0,width,.26,.76);m.ball(gold,0,y-.19,.42,.12,.12,.1)}
   }else if(k===5||k===21||k===22){
    const width=(k===22?.8:1.41)*w
    for(let j=0;j<(k===21?2:1);j++)m.at(0,j*1.24,0,0,()=>{
     legs(.3,width,2,.14)
     box(frame,0,.31,0,width,.22,2.08)
     box(white,0,.51,0,width,.24,2)
     box(c,0,.63,.37,width+.035,.16,1.32)
     box(white,0,.69,-.67,width*.75,.21,.46)
     box(frame,0,.68*h,-.98,width+.04,.75*h,.14)
     if(k===21)for(const a of [-1,1])m.box(frame,a*width*.49,.59,-.98,.1,1.24,.1)
     if(k===22)box(c,0,.81,-.64,width,.14,.87,0,.5)
    })
   }else if(k===9){
    surface(.5,1.88*w,.71)
    m.at(0,.5,-.29,0,()=>railing(1.77*w,.57*h))
   }else if([6,7,12,15].includes(k)){
    const width=(k===12?.93:1.45)*w,y=1.96*h
    box(k===6?frame:c,0,y/2,0,width,y,.59)
    if(k===12)for(let j=0;j<s%4;j++)m.box(frame,0,.24+j*.28,.3,width,.035,.04)
    if(k===6||k===15){
     for(let j=0;j<(k===6?4:2);j++){
      m.box(dark,0,j*y/4+.23,.304,width-.14,y/4-.09,.06)
      if(k===6)books(-width/2+.16,j*y/4+.075,.38,count+1)
      else m.cyl(white,0,j*y/4+.13,.38,.47,.19,.43)
      m.box(frame,0,j*y/4+.03,.32,width,.055,.32)
     }
    }
    if(k===7||k===15)for(let a of [-1,1]){
     box(s%2?white:frame,a*width/4,k===15?y*.74:y/2,.32,width*.46,k===15?y*.44:y*.92,.08)
     m.ball(gold,a*.1,y*.58,.39,.09,.09,.09)
    }
    if(k===12){m.box(frame,0,y*.65,.3,width,.035,.04);box(white,.3,y*.52,.33,.07,.36,.12)}
   }else if(k===13||k===14){
    box(c,0,.44,0,1.39*w,.87,.8)
    box(white,0,.91,0,1.48*w,.09,.9)
    if(k===13){
     box(blue,0,.96,0,.95,.045,.55)
     m.cyl(frame,0,1.09,-.32,.08,.34,.08)
     m.box(frame,0,1.25,-.2,.08,.08,.3)
    }else for(let a of [-1,1])m.cyl('#353645',a*.34,.99,0,.46,.09,.46)
    for(let j=0;j<count;j++)m.ball(white,(j-(count-1)/2)*.21,.72,.42,.1,.1,.1)
   }else if(k===16||k===17||k===18){
    const width=k===16?1.83*w:.86*w,y=k===17?.94:.51
    m.cyl(c,0,y/2,0,width*.78,y,.75)
    m.shape('pot',white,0,y,0,width,.38,.94)
    m.cyl(blue,0,y+.2,0,width*.84,.023,.72)
    for(let j=0;j<count;j++)m.box(frame,(j-(count-1)/2)*width/(count+1),y-.27,.366,.038,.34,.035)
    if(k===18)box(white,0,.79,-.41,width,.89,.28)
    else m.cyl(frame,.21,y+.29,-.4,.09,.32,.09)
   }else if(k===19){
    box(c,0,.54,0,w,1.08,.89)
    m.cyl(dark,0,.5,.45,.71,.09,.71,0,pi/2)
    m.cyl(blue,0,.5,.5,.53,.05,.53,0,pi/2)
    m.ball(white,.29,.95,.46,.14,.14,.14)
   }else{
    surface(.48,1.78*w,.8)
    if(k===20){
     box('#242e3d',0,1.12,0,1.65*w,1.03*h,.13)
     box('#54778b',0,1.12,.075,1.56*w,.91*h,.025)
    }else{
     m.cyl(frame,0,1.22,-.19,1.08,.15,1.35,0,pi/2)
     m.cyl('#addbec',0,1.22,-.1,.94,.07,1.21,0,pi/2)
     pot(.55,.32)
    }
   }
  })
 }else if(type==='garden'){
  if(k===0){
   m.at(0,0,0,0,()=>tree(m,s,tint),s===2?.78:s===7?.85:1)
   if(s===4)m.ball('#fca42e',0,2.6,0,3.4,2.78,3.42)
  }
  if(k===1||k===2){
   if(k===1)bush(m,0,0,w,tint||leaf)
   else box(frame,0,.16,0,1.45*w,.32,.58)
   flowers(m,0,k===1?.54:.25,0,8+s,c,.28*h)
  }
  if(k===3){
   const col=tint||(s===0?white:frame)
   for(let j=0;j<6;j++){
    const x=(j-2.5)*.296,y=.83*h+Math.cos(j*1.25)*s*.017
    box(col,x,y/2,0,.21,y,.13)
    m.shape('cone',col,x,y+.057,0,.27,.16,.19)
   }
   for(let y of [.24,.59])m.box(col,0,y,-.068,1.85,.124,.09)
  }
  if(k===4)for(let j=0;j<3;j++)for(let a=-1;a<=1;a++)box(tint||'#a9a194',a*.55*w+(j%2)*.12,.145*h+j*.27*h,0,.53*w,.27*h,.36)
  if(k===5){
   railing(1.81,1.31*h)
   box(c,0,1.37*h,0,2.2,.17,.53)
  }
  if(k===6||k===7){
   m.cyl(frame,0,.12,0,2.5*w,.24,2.1)
   m.cyl('#4cd1dd',0,.25,0,2.28*w,.035,1.9)
   if(k===7){
    m.cyl(c,0,.73,0,.32,1,.32)
    m.shape('pot',c,0,1,0,1.13,.29,1)
    m.ball(blue,0,1.35,0,.48,.48,.48)
   }else flowers(m,0,.25,0,count,c,.21)
  }
  if(k===8||k===10){
   m.cyl(frame,0,1,0,.14,2,.14)
   if(k===8)box('#ffed8c',0,1.91,0,.46*w,.61*h,.45)
   m.shape('cone',c,0,2.32,0,k===8?.85:2.74*w,.58*h,k===8?.85:2.74*w)
   m.ball(gold,0,2.64,0,.17,.19,.17)
  }
  if(k===9){
   m.box(wood,0,.59,0,.14,1.18,.15)
   if(s%2)m.shape("cone",frame,0,1.47,0,.88,.36,.96)
   box(tint||(s===0?'#ed4e35':c),0,1.14,0,.6*w,.48,.64)
   m.box(dark,0,1.17,.33,.37,.067,.04)
   m.box(white,0,1.06,.34,.27,.12,.03)
   m.box(gold,.34,1.48,0,.066,.42,.08)
   m.box('#ef5e35',.34,1.65,.11,.08,.18,.24)
  }
  if(k===11||k===14)for(let j=0;j<count;j++)m.ball(tint||'#b5aaa0',Math.sin(j*2.4)*.55,k===11?.034:.2,Math.cos(j*2.4)*.44,w,k===11?.12:h*.86,w)
  if(k===12){
   box(dark,0,.1,0,1.7,.21,1.48)
   for(let j=0;j<count;j++)for(let a=-1;a<=1;a++){
    const x=(j-(count-1)/2)*.29
    m.ball(c,x,.26,a*.45,.25,.29,.25)
    m.ball(leaf,x,.43,a*.45,.32,.18,.25)
   }
  }
  if(k===13)for(let j=0;j<count;j++)m.at(Math.sin(j*2)*.52,0,Math.cos(j*2)*.52,0,()=>{
   m.cyl(white,0,.28,0,.24,.56,.24)
   m.ball(c,0,.58,0,.72,.55,.72)
   m.ball(white,.12,.76,.19,.15,.14,.15)
  },.62+j*.18)
  if(k===15){
   if(s>2)m.at(0,.15,-1,0,()=>railing(2.29,.8))
   box(frame,0,.09,0,2.8,.18,2.52)
   for(const a of [-1,1])for(const b of [-1,1])m.box(frame,a*1.16,1.12,b*1.03,.14,2.24,.14)
   m.shape('cone',c,0,2.59,0,3.95*w,1.23*h,3.88*w)
  }
 }else{
  if(k===0||k===7){
   m.cyl(frame,0,.07,0,.57,.13,.57)
   if(k===0){
    m.cyl(frame,0,.74*h,0,.07,1.47*h,.07)
    m.shape(s%3===1?'cylinder':s%3===2?'ball':'pot',c,0,1.51*h,0,.78*w,.57,.78*w,0,pi)
    m.ball('#ffed9d',0,1.24*h,0,.21,.21,.21)
   }else{pot(0,.87*w);m.cyl(frame,0,.27,0,.89*w,.1,.89*w);m.shape('cone','#ff9827',0,1,0,.54,.85,.54)}
  }
  if(k===1||k===3||k===6){
   pot(0,k===6?.8:.57)
   if(k===1)for(let j=0;j<count+2;j++)m.at(0,.54,0,j*2.4,()=>m.ball(j%2?'#58a552':leaf,.19,.29,0,.34,.99*h,.25,-.55))
   if(k===3)flowers(m,0,.42,0,8+s,c,.46*h)
   if(k===6)for(let j=0;j<count;j++)m.cyl(frame,0,.15+j*.088,0,.69+j*.017,.033,.69+j*.017)
   if(k===6)m.shape('ring',frame,0,.74,0,.71,.68,.65)
  }
  if(k===2){
   box(c,0,.019,0,2.15*w,.04,1.56)
   for(let j=0;j<count;j++)m.box(white,(j-(count-1)/2)*.32,.045,0,.07,.008,1.56)
  }
  if(k===4){box(c,0,.18,0,.87*w,.39*h,.76);for(let j=0;j<count;j++)m.ball(white,(j-(count-1)/2)*.13,.37*h,0,.07,.06,.07)}
  if(k===5){
   m.ball(c,0,.36,0,.73,.75,.58)
   m.ball(c,0,.93,0,.86,.78,.65)
   for(const a of [-1,1]){
    m.ball(c,a*.33,1.25,0,.32*w,.34*h,.23)
    m.ball(dark,a*.15,1,.29,.085,.1,.08)
    m.ball(c,a*.37,.35,0,.26,.39,.26)
   }
   m.ball(white,0,.84,.27,.36,.24,.21)
  }
  if(k===8){
   box(c,0,.13,0,.8,.26,.37)
   m.cyl(frame,0,.57,0,.84,.23,.84,0,pi/2)
   m.cyl(white,0,.57,.13,.72,.07,.72,0,pi/2)
   m.box(dark,0,.67,.18,.034,.29,.04,s*.37)
  }
  if(k===9){
   box(blue,0,.47,0,1.28*w,.86,.76)
   box(frame,0,.94,0,1.35*w,.11,.82)
   for(let j=0;j<count;j++)m.ball(c,Math.sin(j*3.7)*.41,.34+j*.1,.39,.26,.16,.09)
  }
  if(k===10)for(let j=0;j<count;j++)m.box(j%2?c:frame,0,.06+.124*j,0,.66,.12,.46,0,0,j*.2)
  if(k===11){
   box(c,0,.62*h,0,.56,1.24*h,.52)
   for(const y of [.35,.89])m.cyl('#2c333e',0,y*h,.27,.39,.08,.39,0,pi/2)
  }
 }
}

