// Light, wind and materials shared by everything drawn in the village.
import * as T from 'three'

export const air = {
  time: { value: 0 },
  // 0 stands still, 1 is a light breeze.
  wind: { value: 0 },
  night: { value: 0 },
  outdoors: { value: 1 },
  sunDir: { value: new T.Vector3(-0.42, 0.75, 0.38).normalize() },
  sunColor: { value: new T.Color('#fff0d2') },
  zenith: { value: new T.Color('#4fb4ea') },
  horizon: { value: new T.Color('#dff3f5') },
}
export const noise = /* glsl */ `
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return noise(p)*.55+noise(p*2.1+7.)*.29+noise(p*4.3+3.)*.16;}
`
// Rewrites the shader of a built-in material. `vertex` may move `drift` (world space) and `colour`
// changes diffuseColor; both can read vWorld and the values in `air`.
export function patch(material, { head = '', vertex = '', colour = '', glow = '', uniforms = {} }) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, air, uniforms)
    const shared =
      'varying vec3 vWorld;varying vec3 vLocal;uniform float time,wind,night,outdoors;uniform vec3 sunDir,sunColor,zenith,horizon;\n' +
      noise +
      head
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#define BANKED\n#include <common>\n' + shared)
      .replace(
        '#include <project_vertex>',
        `vec4 spot=vec4(transformed,1.);
        #ifdef USE_INSTANCING
        spot=instanceMatrix*spot;
        #endif
        vWorld=(modelMatrix*spot).xyz;vLocal=position;vec3 drift=vec3(0.);
        ${vertex}
        #include <project_vertex>
        if(drift!=vec3(0.)){mvPosition.xyz+=(viewMatrix*vec4(drift,0.)).xyz;gl_Position=projectionMatrix*mvPosition;}`,
      )
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\n' + shared)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + colour)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + glow)
  }
  material.customProgramCacheKey = () => head + vertex + colour + glow
  return material
}
const clouds = `diffuseColor.rgb*=1.-outdoors*.17*smoothstep(.5,.72,fbm(vWorld.xz*.045+time*vec2(.012,.006)));`
// Solid things: a little brushwork, and shade gathering where walls meet the ground.
export const painted = (material) =>
  patch(material, {
    colour: `{vec3 n=normalize(cross(dFdx(vWorld),dFdy(vWorld)));float side=1.-abs(n.y);
      vec2 at=abs(n.y)>.6?vWorld.xz:vec2(vWorld.x+vWorld.z,vWorld.y);
      diffuseColor.rgb*=.93+.1*fbm(at*2.3)+.05*noise(at*17.);
      diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.76,.72,.77),vec3(1.),smoothstep(-.1,1.15,vWorld.y)),side*.9);
      ${clouds}}`,
  })
const breeze = (strength) =>
  `{float g=sin(time*1.7+spot.x*.7+spot.z*.45)+.5*sin(time*3.9+spot.x*2.1+spot.z*1.7);
   drift=wind*${strength}*vec3(g,-.25*abs(g),g*.55);}`
// Leaves glow when the sun is behind them, and get deeper towards the bottom of the crown.
const leafy = (sway, clumps) => ({
  vertex: breeze(sway),
  head: `float hash3(vec3 p){p=fract(p*vec3(.1031,.1130,.1377)+.17);p+=dot(p,p.yzx+19.19);return fract((p.x+p.y)*p.z);}
    float noise3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 e=vec2(0,1);
    return mix(mix(mix(hash3(i),hash3(i+e.yxx),f.x),mix(hash3(i+e.xyx),hash3(i+e.yyx),f.x),f.y),
    mix(mix(hash3(i+e.xxy),hash3(i+e.yxy),f.x),mix(hash3(i+e.xyy),hash3(i+1.),f.x),f.y),f.z);}\n`,
  colour: `{float h=smoothstep(-.5,.5,vLocal.y);
    diffuseColor.rgb*=mix(vec3(.6,.72,.78),vec3(1.16,1.12,.92),h);
    ${
      clumps
        ? `float tuft=noise3(vWorld*2.7),leaf=noise3(vWorld*vec3(10.,13.,10.));
    diffuseColor.rgb*=mix(vec3(.8,.87,.93),vec3(1.12,1.1,1.),smoothstep(.3,.68,tuft));
    diffuseColor.rgb*=1.+.24*smoothstep(.56,.66,leaf)-.16*smoothstep(.42,.32,leaf);`
        : 'diffuseColor.rgb*=.88+.24*noise(vWorld.xz*3.+vWorld.y*2.);'
    }
    ${clouds}}`,
  glow: `totalEmissiveRadiance+=diffuseColor.rgb*sunColor*(1.-night)*.12*pow(max(0.,dot(normalize(vViewPosition),-normalize((viewMatrix*vec4(sunDir,0.)).xyz))),2.);`,
})
function leafSheet() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')
  // The top left corner is solid, for the inside of the crown.
  g.fillStyle = '#fff'
  g.fillRect(0, 0, 14, 14)
  for (let j = 0; j < 17; j++) {
    const a = j * 2.4,
      r = Math.sqrt(j / 17) * 41
    g.save()
    g.translate(72 + r * Math.cos(a), 72 + r * Math.sin(a))
    g.rotate(a + 0.6)
    const v = 205 + ((j * 37) % 50)
    g.fillStyle = `rgb(${v},${v},${v})`
    g.beginPath()
    g.moveTo(-15, 0)
    g.quadraticCurveTo(0, -12, 16, 0)
    g.quadraticCurveTo(0, 12, -15, 0)
    g.fill()
    g.restore()
  }
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  return map
}
export const crown = patch(
  new T.MeshLambertMaterial({ map: leafSheet(), alphaTest: 0.45, side: T.DoubleSide }),
  leafy(0.045, false),
)
export const grove = patch(new T.MeshLambertMaterial(), leafy(0.03, true))
const solidUv = 5 / 128
function merge(list) {
  const out = new T.BufferGeometry()
  for (const [name, size] of [
    ['position', 3],
    ['normal', 3],
    ['uv', 2],
  ]) {
    const all = new Float32Array(list.reduce((n, g) => n + g.attributes[name].array.length, 0))
    let at = 0
    for (const g of list) {
      all.set(g.attributes[name].array, at)
      at += g.attributes[name].array.length
    }
    out.setAttribute(name, new T.BufferAttribute(all, size))
  }
  return out
}
function ball(radius, detail, lumps = 0) {
  let g = new T.IcosahedronGeometry(radius, detail)
  if (g.index) g = g.toNonIndexed()
  const p = g.attributes.position,
    n = g.attributes.normal,
    uv = g.attributes.uv,
    v = new T.Vector3()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize()
    n.setXYZ(i, v.x, v.y, v.z)
    const bump =
      1 + lumps * (Math.sin(v.x * 7 + 1) * Math.sin(v.y * 6 + 2) + Math.sin(v.z * 8 + v.x * 3) * 0.6)
    p.setXYZ(i, v.x * radius * bump, v.y * radius * bump, v.z * radius * bump)
    uv.setXY(i, solidUv, 1 - solidUv)
  }
  return g
}
// A crown of leaf clusters around a dark core. Every leaf is lit as part of the round whole.
function leafBall() {
  const leaves = []
  const up = new T.Vector3(0, 0, 1)
  for (let j = 0; j < 44; j++) {
    const y = 1 - (2 * (j + 0.5)) / 44,
      r = Math.sqrt(1 - y * y),
      a = j * 2.39996
    const out = new T.Vector3(r * Math.cos(a), y, r * Math.sin(a))
    const tilt = out
      .clone()
      .add(new T.Vector3(Math.sin(j * 7.1), Math.sin(j * 3.7), Math.sin(j * 5.3)).multiplyScalar(0.55))
      .normalize()
    const g = new T.PlaneGeometry(0.42, 0.42)
      .rotateZ(j * 1.3)
      .applyQuaternion(new T.Quaternion().setFromUnitVectors(up, tilt))
      .translate(out.x * 0.43, out.y * 0.43, out.z * 0.43)
      .toNonIndexed()
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const v = new T.Vector3().fromBufferAttribute(p, i).normalize()
      g.attributes.normal.setXYZ(i, v.x, v.y, v.z)
      // Stay clear of the solid corner of the sheet.
      g.attributes.uv.setXY(
        i,
        0.16 + g.attributes.uv.getX(i) * 0.82,
        0.02 + g.attributes.uv.getY(i) * 0.82,
      )
    }
    leaves.push(g)
  }
  return merge([ball(0.43, 1), ...leaves])
}
// A fir tier with a ragged hem.
function firTier() {
  const n = 18
  const at = []
  for (let j = 0; j < n; j++) {
    const a = (j / n) * Math.PI * 2,
      r = j % 2 ? 0.5 : 0.4,
      y = j % 2 ? -0.5 : -0.42
    at.push(new T.Vector3(Math.cos(a) * r, y, Math.sin(a) * r))
  }
  const top = new T.Vector3(0, 0.5, 0),
    under = new T.Vector3(0, -0.3, 0)
  const p = [],
    normal = []
  for (let j = 0; j < n; j++) {
    const a = at[j],
      b = at[(j + 1) % n]
    p.push(top, b, a, under, a, b)
    for (const v of [top, b, a]) {
      const d = new T.Vector3(v.x || (a.x + b.x) / 2, 0, v.z || (a.z + b.z) / 2).normalize()
      normal.push(new T.Vector3(d.x, 0.45, d.z).normalize())
    }
    for (let k = 0; k < 3; k++) normal.push(new T.Vector3(0, -1, 0))
  }
  const g = new T.BufferGeometry().setFromPoints(p)
  g.setAttribute(
    'normal',
    new T.Float32BufferAttribute(
      normal.flatMap((v) => [v.x, v.y, v.z]),
      3,
    ),
  )
  g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(p.length * 2), 2))
  return g
}
export const foliage = { crown: leafBall(), grove: ball(0.5, 2, 0.07), fir: firTier() }
// Panes mirror the sky by day and show a lit room after dark.
export const glazing = patch(new T.MeshStandardMaterial({ roughness: 0.18, metalness: 0.05 }), {
  colour: `{vec3 toEye=isOrthographic?normalize(vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z)):normalize(cameraPosition-vWorld);
    vec3 n=normalize(cross(dFdx(vWorld),dFdy(vWorld)));vec3 r=reflect(-toEye,n);
    float up=clamp(r.y*1.5+.32+.25*(vWorld.y-1.4)*.5,0.,1.);
    vec3 sky=mix(horizon,zenith,up);sky=mix(sky,vec3(1.),.75*smoothstep(.5,.7,fbm(vec2(vWorld.x+vWorld.z,vWorld.y*1.7)*.8+r.xz*1.6)));
    float streak=smoothstep(.0,.06,sin((vWorld.x+vWorld.z)*3.+vWorld.y*1.6)-.86);
    diffuseColor.rgb=mix(vec3(.12,.24,.3),sky*.92,.6+.28*up)+streak*.16;
    // From inside, a window is simply the brightest thing in the room.
    diffuseColor.rgb=mix(vec3(0.),diffuseColor.rgb,outdoors);
    diffuseColor.rgb*=1.-.8*night;}`,
  glow: `if(outdoors<.5){float h=clamp((vWorld.y-.9)*.42,0.,1.);vec3 view=mix(horizon,zenith,h*.75);
    view=mix(view,vec3(1.),.8*smoothstep(.46,.66,fbm(vec2(vWorld.x+vWorld.z,vWorld.y*1.8)*.55+time*.012))*(1.-.8*night));
    float hill=.62+.16*sin((vWorld.x+vWorld.z)*1.3)+.07*sin((vWorld.x-vWorld.z)*3.1);
    view=mix(view,mix(vec3(.42,.66,.36),horizon,.3)*(1.-.75*night),smoothstep(hill+.03,hill-.03,vWorld.y*.62));
    totalEmissiveRadiance+=view*.8;}else{float lit=step(.28,hash(floor(vWorld.xz*.11)));
    totalEmissiveRadiance+=night*lit*vec3(1.,.66,.28)*(.75+.35*noise(vWorld.xy*2.));}`,
})
// Lanterns and bulbs.
export const lampGlass = patch(new T.MeshStandardMaterial({ roughness: 0.6 }), {
  glow: 'totalEmissiveRadiance+=diffuseColor.rgb*(.25+1.5*night);',
})
const ripple = (edge) => ({
  colour: `{float depth=${edge};vec2 q=vWorld.xz;float flow=time*.32;
    float a=noise(q*2.2+vec2(.3*flow,-flow*1.6)),b=noise(q*3.7+vec2(-.4*flow,-flow*2.3)+4.);
    float web=1.-smoothstep(.0,.13,abs(a-b));
    vec3 deep=mix(vec3(.07,.42,.6),zenith*.55,.35),shallow=vec3(.36,.8,.76);
    diffuseColor.rgb=mix(shallow,deep,smoothstep(.05,.75,depth));
    diffuseColor.rgb+=web*.12*(1.-.6*night);
    float foam=smoothstep(.2,.02,depth-.09*noise(q*4.+flow*2.));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95,1.,.97),foam*.8);
    float glint=smoothstep(.86,.95,noise(q*vec2(17.,9.)+flow*5.)*noise(q*7.3-flow*3.)*1.62);
    diffuseColor.rgb+=glint*sunColor*.8*(1.-.5*night);
    diffuseColor.rgb*=1.-.55*night;}`,
})
export const river = patch(new T.MeshLambertMaterial({ side: T.DoubleSide }), {
  ...ripple('1.-abs(vBank*2.-1.)'),
  head: 'varying float vBank;\n#ifdef BANKED\nattribute float bank;\n#endif\n',
  vertex: 'vBank=bank;',
})
export const pool = patch(
  new T.MeshLambertMaterial(),
  ripple('min(1.-2.*abs(vLocal.x),1.6*(1.-2.*abs(vLocal.z)))+.25'),
)
export const pond = patch(new T.MeshLambertMaterial(), ripple('1.-2.*length(vLocal.xz)'))
