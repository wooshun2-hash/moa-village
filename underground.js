// The earth round a cellar while it is built and furnished. It takes the place of the village, so
// that it is plain to see that one is below the ground.
import * as T from 'three'
import { patch } from './look.js'
import { coords } from './plan.js'

const height = 2.86,
  far = 70
const centre = { value: new T.Vector2() }
const soil = patch(new T.MeshLambertMaterial(), {
  uniforms: { centre },
  head: 'uniform vec2 centre;',
  colour: `{vec3 n=normalize(cross(dFdx(vWorld),dFdy(vWorld)));float cut=1.-abs(n.y);
    vec2 at=cut<.5?vWorld.xz:vec2(vWorld.x+vWorld.z,vWorld.y);
    vec3 c=mix(vec3(.105,.062,.036),vec3(.17,.105,.062),fbm(at*.9));
    c*=.82+.36*noise(at*9.);
    // The cut shows its layers, pale ones between dark ones, and turf on top.
    float bed=vWorld.y*2.1+.5*fbm(at*vec2(.5,.2));
    c=mix(c,c*vec3(1.75,1.6,1.4),cut*smoothstep(.35,.5,fract(bed))*smoothstep(.95,.8,fract(bed)));
    // Stones lie in it here and there.
    vec2 g=floor(at*1.3),o=vec2(noise(g*7.3+.5),noise(g*5.1+9.5))*.5+.25,d=(fract(at*1.3)-o)*vec2(1.,1.35);
    float size=.07+.13*noise(g*3.7+2.5),stone=smoothstep(size,size-.025,length(d))*step(.56,noise(g*11.7+4.5));
    c=mix(c,vec3(.27,.24,.21)*(1.15-1.6*length(d+vec2(.05,.06))/max(size,.01)*.4),stone);
    // What has not been dug away is dark, and all of it gets darker further from the house.
    c*=mix(1.5,.34,step(2.5,vWorld.y)*(1.-cut));c*=1.+.5*cut;
    c*=mix(1.,.3,smoothstep(5.,17.,length(vWorld.xz-centre)));
    diffuseColor.rgb=c;}`,
})
export function createUnderground(scene) {
  const group = new T.Group()
  group.visible = false
  const bed = new T.Mesh(new T.PlaneGeometry(2 * far, 2 * far).rotateX(-Math.PI / 2), soil)
  bed.position.y = 0.02
  bed.receiveShadow = true
  group.add(bed)
  scene.add(group)
  const box = new T.BoxGeometry()
  let banks = null,
    shape = ''
  // The earth stands high behind the far walls and is dug away on the near side. Seen from that
  // corner no earth covers a floor.
  function dig(cells, quadrant) {
    const q = ((quadrant % 4) + 4) % 4,
      sx = q < 2 ? 1 : -1,
      sz = q === 0 || q === 3 ? 1 : -1
    const key = cells ? q + ':' + [...cells].join() : ''
    if (key === shape) return false
    shape = key
    banks?.removeFromParent()
    banks?.dispose()
    banks = null
    if (!cells?.size) return true
    // For each row of half metres, going towards the eye: how far the floor has come so far.
    const edge = new Map()
    for (const id of cells) {
      const { x, z } = coords(id)
      const [near, back] = [sx > 0 ? x / 2 - 5 : -(x / 2 - 4.5), sz > 0 ? z / 2 - 4 : -(z / 2 - 3.5)]
      edge.set(back, Math.min(edge.get(back) ?? Infinity, near))
    }
    const rows = [...edge.keys()].sort((a, b) => a - b),
      gap = 0.06
    const blocks = [{ x0: -far, x1: far, z0: -far, z1: rows[0] - gap }]
    let reach = Infinity
    rows.forEach((from, i) => {
      reach = Math.min(reach, edge.get(from))
      blocks.push({ x0: -far, x1: reach - gap, z0: from - gap, z1: (rows[i + 1] ?? far) - gap })
    })
    banks = new T.InstancedMesh(box, soil, blocks.length)
    const at = new T.Matrix4()
    blocks.forEach(({ x0, x1, z0, z1 }, i) => {
      at.makeScale(x1 - x0, height, z1 - z0)
      at.setPosition((sx * (x0 + x1)) / 2, height / 2, (sz * (z0 + z1)) / 2)
      banks.setMatrixAt(i, at)
    })
    banks.frustumCulled = false
    group.add(banks)
    return true
  }
  return {
    dig,
    show(on, x, z) {
      group.visible = on
      group.position.set(x, 0, z)
      centre.value.set(x, z - 1)
    },
  }
}
