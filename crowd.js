import * as T from 'three'
import { foliage } from './look.js'

const shift = new T.Matrix4(),
  one = new T.Matrix4()
const onlyMoved = ({ elements: e }) =>
  e[0] === 1 && e[5] === 1 && e[10] === 1 && !e[1] && !e[2] && !e[4] && !e[6] && !e[8] && !e[9]

// From so far away trees need fewer corners.
const shapeOf = ({ geometry }) => (geometry === foliage.grove ? foliage.far : geometry)

// Everything of one shape and one material, out of many groups, as a single thing to draw. The
// groups stay as they are and are only not drawn meanwhile.
export function gather(groups) {
  const piles = new Map()
  for (const group of groups) {
    if (!group.visible) continue
    group.updateWorldMatrix(true, true)
    group.traverseVisible((mesh) => {
      if (!mesh.isInstancedMesh || mesh.userData.own || mesh.userData.plain) return
      const key = [shapeOf(mesh).id, mesh.material.id, mesh.castShadow, mesh.receiveShadow].join()
      if (!piles.has(key)) piles.set(key, [])
      piles.get(key).push(mesh)
    })
  }
  const lots = []
  for (const pile of piles.values()) {
    if (pile.length < 2) continue
    const [{ material, castShadow, receiveShadow }] = pile
    const count = pile.reduce((n, m) => n + m.count, 0)
    const lot = new T.InstancedMesh(shapeOf(pile[0]), material, count)
    lot.instanceColor = new T.InstancedBufferAttribute(new Float32Array(count * 3), 3)
    const places = lot.instanceMatrix.array
    let at = 0
    for (const mesh of pile) {
      const from = mesh.instanceMatrix.array,
        n = mesh.count
      if (onlyMoved(mesh.matrixWorld)) {
        const { 12: x, 13: y, 14: z } = mesh.matrixWorld.elements
        places.set(from.subarray(0, n * 16), at * 16)
        for (let i = at * 16; i < (at + n) * 16; i += 16) {
          places[i + 12] += x
          places[i + 13] += y
          places[i + 14] += z
        }
      } else {
        shift.copy(mesh.matrixWorld)
        for (let i = 0; i < n; i++)
          one.fromArray(from, i * 16).premultiply(shift).toArray(places, (at + i) * 16)
      }
      lot.instanceColor.array.set(mesh.instanceColor.array.subarray(0, n * 3), at * 3)
      at += n
    }
    Object.assign(lot, { castShadow, receiveShadow })
    lots.push({ lot, pile })
  }
  return lots
}
export function createCrowd(scene, groups) {
  let lots = null,
    old = false
  function scatter() {
    for (const { lot, pile } of lots ?? []) {
      lot.removeFromParent()
      lot.dispose()
      for (const mesh of pile) mesh.visible = true
    }
    lots = null
  }
  return {
    // Some group changed, came or went.
    stale: () => (old = true),
    show(on) {
      if (lots && (!on || old)) scatter()
      old = false
      if (!on || lots) return
      lots = gather(groups())
      for (const { lot, pile } of lots) {
        for (const mesh of pile) mesh.visible = false
        scene.add(lot)
      }
    },
  }
}
