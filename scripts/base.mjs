import * as T from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import fs from 'node:fs'
globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer()
    this.onloadend()
  }
}
export async function save(name, group, animations = []) {
  const buffer = await new GLTFExporter().parseAsync(group, { binary: true, animations, trs: true })
  fs.writeFileSync('public/models/' + name + '.glb', Buffer.from(buffer))
}
export function builder() {
  const group = new T.Group(),
    mats = new Map()
  function add(geo, color, x, y, z, name = '', rx = 0, ry = 0, rz = 0) {
    let key = name + '_' + color.toString(16)
    if (!mats.has(key)) {
      const m = new T.MeshStandardMaterial({ color, roughness: 0.53, side: T.DoubleSide })
      m.name = key
      mats.set(key, m)
    }
    const o = new T.Mesh(geo, mats.get(key))
    o.position.set(x, y, z)
    o.rotation.set(rx, ry, rz)
    group.add(o)
    return o
  }
  function box(c, x, y, z, w, h, d, ...a) {
    return add(new T.BoxGeometry(w, h, d), c, x, y, z, ...a)
  }
  function ball(c, x, y, z, w, h, d, ...a) {
    let g = new T.SphereGeometry(1, 10, 7)
    g.scale(w, h, d)
    return add(g, c, x, y, z, ...a)
  }
  function rod(c, x, y, z, r, h, b = r, ...a) {
    return add(new T.CylinderGeometry(r, b, h, 10), c, x, y, z, ...a)
  }
  function merge() {
    const out = new T.Group()
    for (let mat of mats.values()) {
      let meshes = group.children.filter((o) => o.material === mat)
      if (!meshes.length) continue
      let geos = meshes.map((o) => {
        o.updateMatrix()
        const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry
        return g.applyMatrix4(o.matrix)
      })
      out.add(new T.Mesh(mergeGeometries(geos), mat))
    }
    return out
  }
  return { add, box, ball, rod, group, merge }
}
