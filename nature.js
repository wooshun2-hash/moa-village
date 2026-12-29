// Sky, lawn, river and the small things that drift about.
import * as T from 'three'
import { plots } from './catalog.js'
import { roads, riverX, bankWidth } from './streets.js'
import { air, heavens, noise, patch, river } from './look.js'

// The part of the world whose ground is drawn from maps: metres from its corner.
const area = { x: -74, z: -110, w: 148, d: 334 }
const place = { value: new T.Vector4(area.x, area.z, area.w, area.d) }

function trodden() {
  const k = 6
  const c = document.createElement('canvas')
  c.width = area.w * k
  c.height = area.d * k
  const g = c.getContext('2d')
  g.fillStyle = '#000'
  g.fillRect(0, 0, c.width, c.height)
  g.setTransform(k, 0, 0, k, -area.x * k, -area.z * k)
  g.lineCap = g.lineJoin = 'round'
  // Lighter means closer to a path. Each narrower pass brightens the middle.
  for (let pass = 0; pass < 6; pass++) {
    const spread = 1.5 - pass * 0.3,
      v = 45 + pass * 42
    g.strokeStyle = `rgb(${v},${v},${v})`
    for (const { a, b, width } of roads) {
      g.lineWidth = width + spread
      g.beginPath()
      g.moveTo(a.x, a.z)
      g.lineTo(b.x, b.z)
      g.stroke()
    }
    g.lineWidth = bankWidth + spread
    g.beginPath()
    for (let z = -110; z < 220; z += 0.5) g.lineTo(riverX(z), z)
    g.stroke()
    g.fillStyle = g.strokeStyle
    g.beginPath()
    g.ellipse(plots[12].x + 1, plots[12].z + 8.5, 6 + spread / 2, 3.2 + spread / 2, 0, 0, 7)
    g.fill()
  }
  const map = new T.CanvasTexture(c)
  map.flipY = false
  return map
}
export function createNature(scene) {
  const paths = { value: trodden() }
  // Half-metre squares that are built on, so no grass grows through a floor.
  const W = area.w * 2,
    D = area.d * 2
  const built = { value: new T.DataTexture(new Uint8Array(W * D), W, D, T.RedFormat) }
  built.value.unpackAlignment = 1
  built.value.needsUpdate = true
  const maps = { paths, built, place }
  const head = `uniform sampler2D paths,built;uniform vec4 place;
    vec2 onMap(vec2 p){return (p-place.xy)/place.zw;}
    vec3 lawn(vec2 p){float big=fbm(p*.11),mid=fbm(p*.55+9.);
      vec3 c=mix(vec3(.21,.46,.09),vec3(.4,.63,.14),smoothstep(.25,.75,big));
      return mix(c,vec3(.55,.68,.19),.45*smoothstep(.52,.8,mid));}`
  // The ground is open where a stair goes down into a cellar.
  const pit = { value: new T.Vector4() }
  const lawns = (hole) =>
    patch(new T.MeshLambertMaterial(), {
      head: head + 'uniform vec4 pit;',
      uniforms: { ...maps, pit },
      colour: `${hole}{vec2 p=vWorld.xz;vec3 c=lawn(p);
        vec2 fine=grain(p*3.7);
        c*=.9+.2*grain(p*vec2(1.6,.62)).g;c*=.93+.14*fine.g;
        float near=texture2D(paths,onMap(p)).r;
        float worn=smoothstep(.3,.62,near+.55*(fine.r-.5));
        c=mix(c,vec3(.71,.54,.28)*(.9+.2*fine.r),worn*.85);
        c*=1.-.26*smoothstep(.1,.35,near)*(1.-worn);
        c*=1.-.17*smoothstep(.5,.72,fbm(p*.045+time*vec2(.012,.006)));
        diffuseColor.rgb=c;}`,
    })
  // A shader that can leave dots out is slower to draw, so the one with the hole has its own.
  const whole = lawns(''),
    dug = lawns('if(all(greaterThan(vWorld.xz,pit.xy))&&all(lessThan(vWorld.xz,pit.zw)))discard;')
  const ground = new T.Mesh(new T.PlaneGeometry(540, 540).rotateX(-Math.PI / 2), whole)
  ground.position.z = 52
  ground.receiveShadow = true

  // One ribbon of water, so the current has no seams.
  const strip = []
  const across = [-1.38, 1.38]
  const spot = (z, k) => {
    const lean = (riverX(z + 0.2) - riverX(z - 0.2)) / 0.4,
      s = 1 / Math.hypot(1, lean)
    return [riverX(z) + across[k] * s, z - across[k] * lean * s]
  }
  const uv = []
  for (let z = -110; z < 220; z += 0.5) {
    const [a, b] = [spot(z, 0), spot(z, 1)],
      [c, d] = [spot(z + 0.5, 0), spot(z + 0.5, 1)]
    for (const [[x, y], k] of [
      [a, 0],
      [c, 0],
      [b, 1],
      [b, 1],
      [c, 0],
      [d, 1],
    ]) {
      strip.push(x, 0, y)
      uv.push(k)
    }
  }
  const ribbon = new T.BufferGeometry()
  ribbon.setAttribute('position', new T.Float32BufferAttribute(strip, 3))
  ribbon.setAttribute('bank', new T.Float32BufferAttribute(uv, 1))
  ribbon.setAttribute(
    'normal',
    new T.Float32BufferAttribute(
      strip.map((_, i) => Number(i % 3 === 1)),
      3,
    ),
  )
  const water = new T.Mesh(ribbon, river)
  water.position.y = 0.062
  water.receiveShadow = true

  // Tufts wrap around whoever is looking, so a few thousand cover the whole village.
  const reach = { value: 30 },
    ahead = { value: new T.Vector2() },
    centre = { value: new T.Vector2() }
  const blade = []
  const tint = []
  for (let j = 0; j < 4; j++) {
    const a = j * 1.9,
      lean = 0.05 + 0.03 * j,
      h = 0.8 + ((j * 7) % 4) * 0.1,
      [x, z] = [Math.cos(a) * 0.05 * j, Math.sin(a) * 0.05 * j],
      [u, w] = [Math.cos(a + 1) * 0.024, Math.sin(a + 1) * 0.024],
      [tx, tz] = [x + Math.cos(a) * lean * 2.2, z + Math.sin(a) * lean * 2.2]
    blade.push(x - u, 0, z - w, x + u, 0, z + w, tx, h, tz)
    tint.push(0, 0, 1)
  }
  const tuft = new T.InstancedBufferGeometry()
  tuft.setAttribute('position', new T.Float32BufferAttribute(blade, 3))
  tuft.setAttribute(
    'normal',
    new T.Float32BufferAttribute(
      blade.map((_, i) => Number(i % 3 === 1)),
      3,
    ),
  )
  const most = 15000
  const seeds = new Float32Array(most * 3)
  for (let i = 0; i < most; i++) {
    // Spread evenly however many are drawn.
    seeds[i * 3] = (i * 0.7548776662) % 1
    seeds[i * 3 + 1] = (i * 0.5698402909) % 1
    seeds[i * 3 + 2] = (i * 0.61803) % 1
  }
  tuft.setAttribute('seed', new T.InstancedBufferAttribute(seeds, 3))
  const grass = new T.Mesh(
    tuft,
    patch(new T.MeshLambertMaterial({ side: T.DoubleSide }), {
      head: head + 'varying vec3 vTuft;\n',
      uniforms: { ...maps, reach, centre, ahead },
      vertex: '',
      colour: `diffuseColor.rgb=vTuft;diffuseColor.rgb*=1.-.17*smoothstep(.5,.72,fbm(vWorld.xz*.045+time*vec2(.012,.006)));`,
    }),
  )
  const base = grass.material.onBeforeCompile
  grass.material.onBeforeCompile = (shader) => {
    base(shader)
    shader.vertexShader = shader.vertexShader
      .replace(
        'varying vec3 vTuft;',
        'varying vec3 vTuft;attribute vec3 seed;uniform float reach;uniform vec2 centre,ahead;',
      )
      .replace(
        '#include <begin_vertex>',
        `vec2 home=centre+mod(seed.xy*reach-centre,reach)-reach*.5;
        // Nothing is worked out for tufts behind the viewer or too far off.
        vec2 way=home-centre;float grow=0.;vTuft=vec3(0.);
        if(dot(way,ahead)>-2.5&&length(way)<reach*.5){
        grow=smoothstep(.34,.1,texture2D(paths,onMap(home)).r)*step(texture2D(built,onMap(home)).r,.1);
        grow*=.35+.65*smoothstep(.3,.62,fbm(home*.42+3.));
        grow*=smoothstep(reach*.5,reach*.4,length(way));
        vTuft=lawn(home)*mix(.72,1.38,position.y)+vec3(.05,.05,0.)*position.y;}
        float turn=seed.z*6.28;mat2 spin=mat2(cos(turn),-sin(turn),sin(turn),cos(turn));
        vec3 transformed=position*vec3(1.6,.24*(.7+.6*seed.z),1.6)*grow;transformed.xz=spin*transformed.xz;
        float gust=sin(time*1.9+home.x*.6+home.y*.4)+.6*sin(time*4.3+home.x*1.7);
        transformed.xz+=position.y*position.y*grow*wind*gust*vec2(.05,.03);
        transformed.xz+=home;`,
      )
    // Both sides of a blade catch the light alike, else those turned away look like black splinters.
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal=normalize(vNormal);',
    )
  }
  grass.material.customProgramCacheKey = () => 'grass'
  grass.frustumCulled = false
  grass.receiveShadow = true
  grass.visible = false

  const dome = new T.Mesh(
    new T.SphereGeometry(70, 32, 20),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: air,
      vertexShader:
        'varying vec3 dir;void main(){dir=position;gl_Position=(projectionMatrix*modelViewMatrix*vec4(position,1.)).xyww;}',
      fragmentShader:
        'varying vec3 dir;uniform float time,night;uniform vec3 sunDir,sunColor,zenith,horizon;' +
        noise +
        heavens +
        `void main(){vec3 c=heavens(normalize(dir));
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        }`,
    }),
  )
  dome.frustumCulled = false
  // What covers much is drawn after what may stand before it, and the sky behind it all, so that
  // hardly anything is worked out only to be painted over.
  grass.renderOrder = water.renderOrder = 1
  ground.renderOrder = 2
  dome.renderOrder = 3
  const life = drifting()
  let thick = 0
  scene.add(ground, water, grass, dome, life.group)
  return {
    // Mark what plot `i` covers: tests a half-metre square given by its middle, in plot coordinates.
    build(i, covers) {
      const { x, z } = plots[i],
        data = built.value.image.data
      for (let a = -17; a <= 17; a++)
        for (let b = -15; b <= 15; b++) {
          const u = Math.floor((x - area.x) * 2) + a,
            w = Math.floor((z - area.z) * 2) + b
          if (u < 0 || w < 0 || u >= W || w >= D) continue
          data[w * W + u] = covers((u + 0.5) / 2 + area.x - x, (w + 0.5) / 2 + area.z - z) ? 255 : 0
        }
      built.value.needsUpdate = true
    },
    dig(hole) {
      ground.material = hole ? dug : whole
      if (hole) pit.value.set(...hole)
    },
    show({ under, outside, grass: amount, view, focus, yaw, ortho }) {
      ground.visible = !under
      water.visible = outside
      dome.visible = !ortho
      dome.position.copy(view)
      grass.visible = outside && amount > 0
      // Thins out or thickens bit by bit when the machine cannot keep up.
      thick +=
        Math.sign(amount - thick) * Math.min(Math.abs(amount - thick), grass.visible && thick ? 0.02 : 1)
      tuft.instanceCount = Math.round(most * thick)
      reach.value = ortho ? 34 : 26
      centre.value.set(focus.x, focus.z)
      ahead.value.set(-Math.sin(yaw), -Math.cos(yaw)).multiplyScalar(Number(!ortho))
      life.show(outside, focus, ortho)
    },
    life,
  }
}
// Petals by day, fireflies by night, butterflies over the lawns and smoke from chimneys.
function drifting() {
  const group = new T.Group()
  const centre = { value: new T.Vector3() }
  const motes = new T.InstancedBufferGeometry()
  const flat = new T.PlaneGeometry(1, 1)
  motes.index = flat.index
  motes.attributes = flat.attributes
  const count = 70
  motes.instanceCount = count
  motes.setAttribute(
    'seed',
    new T.InstancedBufferAttribute(
      Float32Array.from(
        { length: count * 4 },
        (_, i) => Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1,
      ),
      4,
    ),
  )
  const petals = new T.Mesh(
    motes,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      uniforms: { ...air, centre },
      vertexShader: `attribute vec4 seed;varying vec2 at;varying float kind;uniform float time,night;uniform vec3 centre;
        void main(){at=uv-.5;kind=seed.w;float t=time*(.22+.16*seed.y);
        vec3 box=vec3(22.,6.,22.);vec3 p=seed.xyz*box+vec3(t*1.6,-t*(1.-night)*1.5,t*.7);
        p.x+=sin(time*.9+seed.w*30.)*.5;p.y+=night*sin(time*.7+seed.w*50.)*.5;
        vec3 low=vec3(centre.x-11.,0.,centre.z-11.);p=low+mod(p-low,box);
        if(night>.5)p.y*=.42;
        float a=time*2.+seed.w*40.;vec2 c=position.xy*mix(.11,.2,night);
        c=mix(mat2(cos(a),-sin(a),sin(a),cos(a))*c*vec2(1.,.45+.55*abs(sin(a*.7))),c,night);
        vec4 m=viewMatrix*vec4(p,1.);m.xy+=c;gl_Position=projectionMatrix*m;}`,
      fragmentShader: `varying vec2 at;varying float kind;uniform float time,night;
        void main(){float r=length(at*2.);
        float petal=step(length(at*vec2(2.6,1.9)),.9);
        float glow=pow(max(0.,1.-r),2.)*(.55+.45*sin(time*2.4+kind*60.));
        vec3 c=mix(mix(vec3(1.,.66,.74),vec3(1.,.86,.88),kind),vec3(1.,.93,.42),night);
        gl_FragColor=vec4(c,mix(petal*.92,glow,night));if(gl_FragColor.a<.02)discard;
        #include <colorspace_fragment>
        }`,
    }),
  )
  petals.frustumCulled = false
  const wings = new T.InstancedBufferGeometry()
  wings.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [-1, 1].flatMap((s) => [
        0,
        0,
        -0.5,
        s,
        0,
        -0.75,
        s * 0.75,
        0,
        0.1,
        0,
        0,
        -0.5,
        s * 0.75,
        0,
        0.1,
        0,
        0,
        0.35,
        0,
        0,
        0,
        s * 0.8,
        0,
        0.15,
        s * 0.45,
        0,
        0.8,
      ]),
      3,
    ),
  )
  wings.instanceCount = 9
  wings.setAttribute(
    'seed',
    new T.InstancedBufferAttribute(
      Float32Array.from({ length: 36 }, (_, i) => Math.abs(Math.sin(i * 78.233) * 9631.17) % 1),
      4,
    ),
  )
  const butterflies = new T.Mesh(
    wings,
    new T.ShaderMaterial({
      side: T.DoubleSide,
      uniforms: { ...air, centre },
      vertexShader: `attribute vec4 seed;varying vec3 tint;uniform float time,night;uniform vec3 centre;
        vec3 way(float t){return vec3(sin(t*.6+seed.x*20.)*3.+sin(t*1.7+seed.y*9.)*.8,.75+.35*sin(t*2.3+seed.z*7.)+seed.w*.7,cos(t*.5+seed.y*20.)*3.+cos(t*1.3)*.7);}
        void main(){tint=mix(mix(vec3(1.,.72,.2),vec3(.55,.78,1.),step(.4,seed.x)),vec3(1.,.97,.9),step(.75,seed.x));
        float t=time*.55+seed.w*40.;vec2 low=centre.xz-10.;vec3 p=way(t),f=normalize(way(t+.1)-p);
        p.xz=low+mod(seed.xy*20.+p.xz-low,20.);
        float flap=1.05*sin(time*15.+seed.z*20.);vec3 l=position*.12;
        l=vec3(l.x*cos(flap),abs(l.x)*sin(flap),l.z);
        vec3 right=normalize(vec3(f.z,0.,-f.x)),fwd=vec3(f.x,0.,f.z);
        gl_Position=projectionMatrix*viewMatrix*vec4(p+(right*l.x+vec3(0.,1.,0.)*l.y+fwd*l.z)*(1.-night),1.);}`,
      fragmentShader: `varying vec3 tint;void main(){gl_FragColor=vec4(tint,1.);
        #include <colorspace_fragment>
        }`,
    }),
  )
  butterflies.frustumCulled = false
  group.add(petals, butterflies)
  return {
    group,
    show(outside, focus, ortho) {
      group.visible = outside && air.wind.value > 0
      petals.visible = !ortho || air.night.value > 0.5
      centre.value.set(focus.x, 0, focus.z)
    },
  }
}
