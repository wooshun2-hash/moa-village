// Light, wind and materials shared by everything drawn in the village.
import * as T from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'

// Soft blotches (red) and a fine grain (green), worked out once: the shaders look them up instead of
// reckoning them anew for every dot. They repeat after `span` steps.
const blotches = (() => {
  const n = 512,
    span = 32,
    per = n / span
  const chance = Float32Array.from({ length: 128 * 128 }, (_, i) => {
    const v = Math.sin((i % 128) * 127.1 + (i >> 7) * 311.7) * 43758.5453
    return v - Math.floor(v)
  })
  // Smooth steps between chances that come round again after `size` of them.
  const noise = (x, y, size, seed) => {
    const i = Math.floor(x),
      j = Math.floor(y)
    let u = x - i,
      v = y - j
    u *= u * (3 - 2 * u)
    v *= v * (3 - 2 * v)
    const at = (a, b) => chance[(((b % size) + seed) % 128) * 128 + (((a % size) + seed) % 128)]
    return (
      (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) +
      (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v
    )
  }
  const data = new Uint8Array(n * n * 2)
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const u = (x + 0.5) / per,
        v = (y + 0.5) / per
      const at = (y * n + x) * 2
      data[at] =
        255 *
        (noise(u, v, span, 0) * 0.55 +
          noise(u * 2, v * 2, span * 2, 41) * 0.29 +
          noise(u * 4, v * 4, span * 4, 0) * 0.16)
      data[at + 1] = 255 * noise(u * 8, v * 8, span * 8, 77)
    }
  const map = new T.DataTexture(data, n, n, T.RGFormat)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = map.needsUpdate = true
  return map
})()
// The same for leaves, all through space: tufts of them (red), and four times as fine the leaves
// themselves (green). They repeat after 8 tufts.
const leaves = (() => {
  const n = 64
  const lattice = (cells, seed) => {
    const chance = Float32Array.from({ length: cells ** 3 }, (_, i) => {
      const v = Math.sin(i * 12.9898 + seed) * 43758.5453
      return v - Math.floor(v)
    })
    // Where between two chances each step lies, and how far on.
    const steps = Array.from({ length: n }, (_, i) => {
      const t = ((i + 0.5) * cells) / n,
        a = Math.floor(t),
        f = t - a
      return [a, (a + 1) % cells, f * f * (3 - 2 * f)]
    })
    return (x, y, z) => {
      const [a, b, u] = steps[x],
        [c, d, v] = steps[y],
        [e, f, w] = steps[z]
      const row = (j, k) => {
        const at = (k * cells + j) * cells
        return chance[at + a] * (1 - u) + chance[at + b] * u
      }
      return (row(c, e) * (1 - v) + row(d, e) * v) * (1 - w) + (row(c, f) * (1 - v) + row(d, f) * v) * w
    }
  }
  const tuft = lattice(8, 1),
    leaf = lattice(32, 5)
  const data = new Uint8Array(n ** 3 * 2)
  let i = 0
  for (let z = 0; z < n; z++)
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        data[i++] = 255 * tuft(x, y, z)
        data[i++] = 255 * leaf(x, y, z)
      }
  const map = new T.Data3DTexture(data, n, n, n)
  map.format = T.RGFormat
  map.wrapS = map.wrapT = map.wrapR = T.RepeatWrapping
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = map.needsUpdate = true
  return map
})()
export const air = {
  blotches: { value: blotches },
  time: { value: 0 },
  // 0 stands still, 1 is a light breeze.
  wind: { value: 0 },
  night: { value: 0 },
  // Where there are rooms, and how much lamplight falls there: red and blue for the ground floor,
  // green and alpha for the upper one, and below that the same for the third floor and the cellar. `lit` is 0 where rooms are seen with the roof off.
  rooms: { value: null },
  lit: { value: 0 },
  // 1 while a cellar is seen from above. It is drawn as high as the ground floor then.
  below: { value: 0 },
  roomSky: { value: new T.Color() },
  roomEarth: { value: new T.Color() },
  sunDir: { value: new T.Vector3(-0.42, 0.75, 0.38).normalize() },
  sunColor: { value: new T.Color('#fff0d2') },
  zenith: { value: new T.Color('#4fb4ea') },
  horizon: { value: new T.Color('#dff3f5') },
}
// Shadows are only worked out round whoever is looking. They thin out towards that edge, so that
// none springs up as someone walks.
T.ShaderChunk.shadowmap_pars_fragment = T.ShaderChunk.shadowmap_pars_fragment.replaceAll(
  /(float getShadow\([\s\S]*?)return mix\( 1\.0, shadow, shadowIntensity \);/g,
  `$1vec2 off = abs( shadowCoord.xy - 0.5 );
			return mix( 1.0, shadow, shadowIntensity * smoothstep( 0.5, 0.4, max( off.x, off.y ) ) );`,
)
// Slower machines look a shadow up once instead of five times: its radius is 0 there.
T.ShaderChunk.shadowmap_pars_fragment = T.ShaderChunk.shadowmap_pars_fragment.replace(
  /float phi = [\s\S]*?\) \* 0\.2;/,
  (soft) =>
    `if ( shadowRadius == 0.0 ) shadow = texture( shadowMap, shadowCoord.xyz ); else { ${soft} }`,
)
// What faces away from the sun is dark anyway, so nobody needs to ask whether a shadow falls there.
T.ShaderChunk.lights_fragment_begin = T.ShaderChunk.lights_fragment_begin.replaceAll(
  '( directLight.visible && receiveShadow )',
  '( directLight.visible && receiveShadow && dot( geometryNormal, directLight.direction ) > 0.0 )',
)
// The part of the village covered by `rooms`, in quarters of a metre.
export const roomMap = { x: -58, z: -20, w: 116, d: 144, per: 4 }
{
  const { w, d, per } = roomMap
  const map = new T.DataTexture(new Uint8Array(w * d * per * per * 8), w * per, 2 * d * per)
  map.magFilter = map.minFilter = T.LinearFilter
  map.needsUpdate = true
  air.rooms.value = map
}
const sheltered = /* glsl */ `
uniform sampler2D rooms;uniform float lit,below;uniform vec3 roomSky,roomEarth;
vec3 sheltered(vec3 p){p.y-=2.94*below;float storey=clamp(floor(p.y/2.94),-1.,2.);
  // The second half of the map is for the third floor and the cellar.
  float page=step(1.5,storey)+step(storey,-.5),up=max(step(.5,storey)-step(1.5,storey),step(storey,-.5));
  vec2 at=(p.xz-vec2(${roomMap.x}.,${roomMap.z}.))/vec2(${roomMap.w}.,${roomMap.d}.);
  vec4 r=texture2D(rooms,vec2(at.x,.5*(at.y+page)))*lit;
  float under=step(p.y-2.94*storey,2.93);
  return vec3(smoothstep(.4,.6,mix(r.r,r.g,up))*under,mix(r.b,r.a,up),step(storey,-.5));}
`
// Rooms have a soft light of their own, warmer round a lamp, that is there whether they are seen
// from within or through the door.
const homely = {
  head: sheltered + 'vec3 shelter;vec3 faces;\n',
  start: 'faces=normalize(cross(dFdx(vWorld),dFdy(vWorld)));shelter=sheltered(vWorld+faces*.12);',
  lights: `{vec3 room=mix(roomEarth,roomSky,.5+.5*faces.y);
    float warm=shelter.y*shelter.y*(3.-2.*shelter.y);
    // No daylight comes into a cellar, only that of its lamps.
    room*=mix(vec3(1.),vec3(.66,.58,.5),shelter.z);
    room=room*(1.-.22*night)+vec3(1.,.56,.2)*warm*(.85+1.6*night);
    irradiance=mix(irradiance,room,shelter.x);}`,
}
export const noise = /* glsl */ `
uniform sampler2D blotches;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return texture2D(blotches,p/32.).r;}
// Blotches, and eight times as fine a grain.
vec2 grain(vec2 p){return texture2D(blotches,p/32.).rg;}
`
// The sky as seen in direction d, down to the hills on the horizon.
export const heavens = /* glsl */ `
float puffs(vec2 p){return noise(p)*.55+noise(p*2.1+7.)*.29+noise(p*4.3+3.)*.16;}
vec3 heavens(vec3 d){float h=max(0.,d.y);
        vec3 c=mix(horizon,zenith,pow(h,.55));
        float s=max(0.,dot(d,normalize(sunDir*vec3(1.,.62,1.))));
        c+=sunColor*(.32*pow(s,9.)+.5*pow(s,90.))*(1.-.8*night);
        c=mix(c,vec3(1.,.97,.85),smoothstep(.9975,.9984,s));
        vec2 p=d.xz/(d.y+.16);float n=puffs(p*1.25+time*vec2(.009,.004)),m=puffs(p*1.25+vec2(.05,.09)+time*vec2(.009,.004));
        float cover=smoothstep(.5,.68,n)*smoothstep(.02,.16,d.y);
        vec3 puff=mix(vec3(1.),horizon*.82,smoothstep(-.02,.14,m-n+.05));
        c=mix(c,mix(puff,zenith*1.6+.05,night*.85),cover*.92);
        vec2 q=d.xz/(abs(d.y)+.4)*46.;float star=step(.985,hash(floor(q)))*smoothstep(.32,.05,length(fract(q)-.5));
        c+=star*night*(1.-cover)*smoothstep(.05,.3,d.y)*(.6+.4*sin(time*2.+hash(floor(q))*40.));
        vec2 a=normalize(d.xz+1e-5);
        float far=.035+.05*noise(a*3.+20.)+.02*noise(a*11.+40.);
        float close=.012+.03*noise(a*5.+60.)+.009*noise(a*37.+80.);
        c=mix(c,mix(horizon,zenith*.8+vec3(.02,.08,.06),.42),smoothstep(far+.004,far-.004,d.y));
        c=mix(c,mix(horizon,vec3(.27,.5,.36)*(1.-.75*night),.5),smoothstep(close+.004,close-.004,d.y));
        return c;}
`
// Rewrites the shader of a built-in material. `vertex` may move `drift` (world space) and `colour`
// changes diffuseColor; both can read vWorld and the values in `air`.
export function patch(material, options) {
  const { head = '', vertex = '', uniforms = {}, lights = '', veil } = options
  let { colour = '', glow = '' } = options
  recipes.set(material, options)
  if (veil) colour += sieve
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, air, uniforms, veil && { veil })
    const shared =
      (veil ? 'uniform vec2 veil;' : '') +
      'varying vec3 vWorld;varying vec3 vLocal;uniform float time,wind,night;uniform vec3 sunDir,sunColor,zenith,horizon;\n' +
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
      .replace('#include <lights_fragment_begin>', '#include <lights_fragment_begin>\n' + lights)
  }
  material.customProgramCacheKey = () => head + vertex + colour + glow + lights
  return material
}
// Things fade by losing more and more of their dots. Kept off the everyday materials, because a
// shader that can drop dots is slower to draw. A dot shows while veil.x <= n < veil.y, so one thing
// can fade in through exactly the holes left by another.
const recipes = new WeakMap()
const sieve = `{float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  if(n<veil.x||n>=veil.y)discard;}`
export function createVeil() {
  const veil = { value: new T.Vector2(0, 1) }
  const twins = new Map()
  const shadow = new T.MeshDepthMaterial()
  shadow.onBeforeCompile = (shader) => {
    shader.uniforms.veil = veil
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec2 veil;')
      .replace(/void main\(\)\s*{/, 'void main(){' + sieve)
  }
  shadow.customProgramCacheKey = () => 'veiled shadow'
  const twin = (material) => {
    if (!twins.has(material))
      twins.set(material, patch(material.clone(), { ...recipes.get(material), veil }))
    return twins.get(material)
  }
  return {
    set: (from, to) => veil.value.set(from, to),
    put(group) {
      group.traverse((o) => {
        if (!o.isMesh || o.userData.plain) return
        o.userData.plain = o.material
        o.material = twin(o.material)
        o.customDepthMaterial = shadow
      })
    },
    lift(group) {
      group.traverse((o) => {
        if (!o.userData.plain) return
        o.material = o.userData.plain
        delete o.userData.plain
        delete o.customDepthMaterial
      })
    },
  }
}
const clouds = `diffuseColor.rgb*=1.-.17*smoothstep(.5,.72,fbm(vWorld.xz*.045+time*vec2(.012,.006)));`
// Solid things: a little brushwork, and shade gathering where walls meet the ground.
export const painted = (material) =>
  patch(material, {
    ...homely,
    colour: `${homely.start}{vec3 n=faces;float side=1.-abs(n.y);
      vec2 at=abs(n.y)>.6?vWorld.xz:vec2(vWorld.x+vWorld.z,vWorld.y);
      vec2 g=grain(at*2.2);diffuseColor.rgb*=.93+.1*g.r+.05*g.g;
      diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.76,.72,.77),vec3(1.),smoothstep(-.1,1.15,vWorld.y)),side*.9);
      if(shelter.x<.5){${clouds}}}`,
  })
const breeze = (strength) =>
  `{float g=sin(time*1.7+spot.x*.7+spot.z*.45)+.5*sin(time*3.9+spot.x*2.1+spot.z*1.7);
   drift=wind*${strength}*vec3(g,-.25*abs(g),g*.55);}`
// Leaves glow when the sun is behind them, and get deeper towards the bottom of the crown.
const leafy = {
  vertex: breeze(0.03),
  head: 'uniform highp sampler3D leaves;\n',
  uniforms: { leaves: { value: leaves } },
  colour: `{float h=smoothstep(-.5,.5,vLocal.y);
    diffuseColor.rgb*=mix(vec3(.6,.72,.78),vec3(1.16,1.12,.92),h);
    vec2 both=texture(leaves,vWorld*2.75/8.).rg;float tuft=both.r,leaf=both.g;
    diffuseColor.rgb*=mix(vec3(.8,.87,.93),vec3(1.12,1.1,1.),smoothstep(.3,.68,tuft));
    diffuseColor.rgb*=1.+.24*smoothstep(.56,.66,leaf)-.16*smoothstep(.42,.32,leaf);
    ${clouds}}`,
  glow: `totalEmissiveRadiance+=diffuseColor.rgb*sunColor*(1.-night)*.12*pow(max(0.,dot(normalize(vViewPosition),-normalize((viewMatrix*vec4(sunDir,0.)).xyz))),2.);`,
}
export const grove = patch(new T.MeshLambertMaterial(), leafy)
function ball(radius, detail, lumps = 0) {
  let g = new T.IcosahedronGeometry(radius, detail)
  if (g.index) g = g.toNonIndexed()
  const p = g.attributes.position,
    n = g.attributes.normal,
    v = new T.Vector3()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize()
    n.setXYZ(i, v.x, v.y, v.z)
    const bump =
      1 + lumps * (Math.sin(v.x * 7 + 1) * Math.sin(v.y * 6 + 2) + Math.sin(v.z * 8 + v.x * 3) * 0.6)
    p.setXYZ(i, v.x * radius * bump, v.y * radius * bump, v.z * radius * bump)
  }
  // Corners that faces share are worked out once.
  g.deleteAttribute('uv')
  return mergeVertices(g, 1e-3)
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
  return mergeVertices(g, 1e-3)
}
export const foliage = { crown: ball(0.52, 3, 0.07), grove: ball(0.5, 2, 0.07), far: ball(0.5, 1, 0.07), fir: firTier() }
// Panes mirror the sky by day and glow softly after dark. From inside they are see-through, and
// from outside too where the rooms behind them are drawn (`clear`).
const glass = (clear) =>
  patch(new T.MeshStandardMaterial({ roughness: 1, transparent: true, depthWrite: !clear }), {
    head: heavens + sheltered + 'float within;\n',
    // Whoever looks from the side of a room sees the pane from within.
    colour: `within=sheltered(vWorld+normalize((cameraPosition-vWorld)*vec3(1.,0.,1.))*.3).x;
    {float outdoors=1.-within,slant=vWorld.x+vWorld.z+vWorld.y*.55;
    float up=smoothstep(.2,2.6,vWorld.y);
    vec3 sky=mix(mix(horizon,vec3(.62,.86,.93),.6),mix(zenith,vec3(.4,.72,.88),.55),up);
    float band=smoothstep(.0,.03,sin(slant*2.1)-.62)*.2+smoothstep(.0,.03,sin(slant*2.1+.75)-.955)*.24;
    diffuseColor.rgb=mix(sky*.86,vec3(1.),band)*outdoors*(1.-.9*night);
    diffuseColor.a=mix(.05+.4*band,${clear ? '.2+.14*up+1.3*band' : '1.'},outdoors);}`,
    glow: `if(within>.5)totalEmissiveRadiance+=mix(vec3(.9,.97,1.),vec3(.3,.36,.5),night);
    else{float edge=1.-dot(vLocal.xy,vLocal.xy)*1.5;
    vec3 room=mix(vec3(.72,.33,.12),vec3(1.,.7,.36),edge);
    totalEmissiveRadiance+=night*room*(.42+.2*edge)+(1.-night)*.1*vec3(.7,.9,1.);}`,
  })
export const glazing = glass(false),
  clearGlazing = glass(true)
// Lanterns outside, and the bulbs of lamps, which are always on.
export const lampGlass = patch(new T.MeshStandardMaterial({ roughness: 0.6 }), {
  glow: 'totalEmissiveRadiance+=diffuseColor.rgb*(.25+1.5*night);',
})
export const bulbGlass = patch(new T.MeshStandardMaterial({ roughness: 0.6 }), {
  glow: 'totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.86,.6)*(.8+.8*night);',
})
// A flat glow that always faces the viewer. No light is worked out for it, so it costs next to nothing.
export const halo = patch(
  new T.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    fog: false,
  }),
  {
    vertex: `{vec3 middle=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;float size=length(instanceMatrix[0].xyz);
      vec3 right=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),up=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]),
      back=vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]);
      drift=middle+(right*position.x+up*position.y)*size+back*min(.22,size*.2)-vWorld;}`,
    colour: `{float r=clamp(1.-2.*length(vLocal.xy),0.,1.);
      // It stops short of the ceiling.
      float high=vWorld.y-2.94*floor(vWorld.y/2.94);
      diffuseColor.rgb*=r*r*(.3+.42*night)*smoothstep(2.7,2.35,high);}`,
  },
)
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
