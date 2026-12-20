import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js'
import { prefs } from '../session.ts'
export const V = T.Vector3
export const pi = Math.PI
export type P = [number, number, number]
export type Profile = [number, number][]
export const group = (parent: T.Object3D, x = 0, y = 0, z = 0) => {
  const r = new T.Group()
  r.position.set(x, y, z)
  parent.add(r)
  return r
}
export class Library {
  mats = new Map<string, T.MeshStandardMaterial>()
  textures = new Set<T.Texture>()
  models = new Map<string, T.Object3D>()
  extra = new Set<T.Object3D>()
  sky = new T.Texture()
  async load(map: number) {
    const gltf = new GLTFLoader(),
      tex = new T.TextureLoader()
    const base = '/assets/'
    const texture = async (path: string) => {
      const t = await tex.loadAsync(base + path)
      this.textures.add(t)
      t.anisotropy = prefs.aniso
      t.wrapS = t.wrapT = T.RepeatWrapping
      return t
    }
    const jobs: Promise<void>[] = []
    for (const key of ['operator', ...(map === 0 ? ['lift', 'truck'] : [])]) {
      jobs.push(
        gltf.loadAsync(base + key + '.glb').then(({ scene }) => {
          scene.traverse((m) => {
            if (m instanceof T.Mesh) {
              m.castShadow = m.receiveShadow = true
              for (const t of Object.values(m.material)) if (t instanceof T.Texture) this.textures.add(t)
            }
          })
          this.models.set(key, scene)
        }),
      )
    }
    jobs.push(
      new HDRLoader().loadAsync(base + ['sky', 'hall', 'dusk'][map] + '.hdr').then((t) => {
        this.sky = t
        t.mapping = T.EquirectangularReflectionMapping
        this.textures.add(t)
      }),
    )
    const keys = ['metal', 'cloth', 'wall', 'wood', 'paint', ...(map === 2 ? ['brick', 'road'] : ['ground'])]
    for (const key of keys) {
      const m = new T.MeshStandardMaterial({ vertexColors: true, name: key })
      this.mats.set(key, m)
      jobs.push(
        texture(key + '.jpg').then((t) => {
          t.colorSpace = T.SRGBColorSpace
          m.map = t
        }),
      )
      if (prefs.detail > 0)
        jobs.push(
          texture(key + '-n.jpg').then((t) => {
            m.normalMap = t
          }),
        )
      if (prefs.detail > 1 || key === 'metal' || key === 'paint')
        jobs.push(
          texture(key + '-arm.jpg').then((t) => {
            m.roughnessMap = t
            if (prefs.ao) m.aoMap = t
            if (key === 'metal') m.metalnessMap = t
          }),
        )
      m.metalness = key === 'metal' ? 0.78 : key === 'paint' ? 0.22 : 0
      m.roughness = key === 'metal' ? 0.76 : 1
      m.normalScale.setScalar(key === 'cloth' ? 0.42 : key === 'paint' ? 0.68 : 1)
      // Keep weathering and weave while tinting local albedo in linear space.
      const gain = (
        {
          cloth: 10,
          paint: 13,
          metal: 9,
          ground: 3.2,
          road: 1.45,
          wall: 1.65,
          brick: 1.18,
          wood: 1.6,
        } as Record<string, number>
      )[key]
      m.customProgramCacheKey = () => key
      m.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <map_fragment>',
          `
 vec3 surface = texture2D(map,vMapUv).rgb;
 vec3 albedo = mix(surface,vec3(dot(surface,vec3(.27,.58,.15))),${['cloth', 'metal', 'paint'].includes(key) ? '.96' : '.25'});
 diffuseColor.rgb *= min(vec3(2.25), albedo * ${gain.toFixed(2)} + .035);`,
        )
      }
    }
    const failures = (await Promise.allSettled(jobs)).filter((r) => r.status === 'rejected')
    if (failures.length) throw failures[0].reason
    for (const [name, key, metal, roughness] of [
      ['poly', 'metal', 0.06, 1.18],
      ['rubber', 'cloth', 0, 1.24],
      ['alloy', 'metal', 0.86, 0.54],
      ['window', 'metal', 0.38, 0.21],
    ] as const) {
      const src = this.mat(key),
        m = src.clone()
      m.onBeforeCompile = src.onBeforeCompile
      m.customProgramCacheKey = src.customProgramCacheKey
      m.name = name
      m.roughness = roughness
      m.metalness = metal
      m.metalnessMap = metal > 0.5 ? src.metalnessMap : null
      this.mats.set(name, m)
    }
    this.mats.set(
      'light',
      new T.MeshStandardMaterial({ vertexColors: true, emissive: 0xffeacc, emissiveIntensity: 2.5 }),
    )
  }
  mat(id: string) {
    const m = this.mats.get(id)
    if (!m) throw Error('Missing ' + id)
    return m
  }
  dispose(...roots: T.Object3D[]) {
    const gone = new Set<T.Material | T.BufferGeometry | T.Skeleton>()
    for (const o of [...roots, ...this.models.values(), ...this.extra])
      o.traverse((m) => {
        if (m instanceof T.Mesh || m instanceof T.Sprite) {
          if (m instanceof T.Mesh) gone.add(m.geometry)
          if (m instanceof T.InstancedMesh) m.dispose()
          for (const material of [m.material].flat()) {
            gone.add(material)
            if (material.map) this.textures.add(material.map)
          }
          if (m instanceof T.SkinnedMesh) gone.add(m.skeleton)
        }
        if (m instanceof T.DirectionalLight) m.shadow.dispose()
      })
    for (const item of [...gone, ...this.mats.values()]) item.dispose()
    for (const t of this.textures) {
      t.dispose()
      if (typeof ImageBitmap !== 'undefined' && t.image instanceof ImageBitmap) t.image.close()
    }
  }
}
export function canvasMap(w: number, h: number, paint: (c: CanvasRenderingContext2D) => void) {
  const el = document.createElement('canvas')
  el.width = w
  el.height = h
  const c = el.getContext('2d')
  if (!c) throw Error('Canvas unavailable')
  paint(c)
  const t = new T.CanvasTexture(el)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = prefs.aniso
  return t
}
// Sweep overlapping elliptical sections along a path, with a parallel transported frame.
export function sweep(path: [number, number, number, number, number?][], n = 10) {
  const vertices: number[] = [],
    indices: number[] = [],
    uv: number[] = []
  const points = path.map((r) => new V(r[0], r[1], r[2]))
  let u = new V(1, 0, 0)
  for (let i = 0; i < path.length; i++) {
    const axis = points[Math.min(i + 1, path.length - 1)]
      .clone()
      .sub(points[Math.max(i - 1, 0)])
      .normalize()
    if (Math.abs(u.dot(axis)) > 0.98) u = new V(0, 1, 0)
    const v = axis.clone().cross(u).normalize()
    u = v.clone().cross(axis)
    const [, , , a, b = a] = path[i]
    for (let j = 0; j <= n; j++) {
      const t = (2 * pi * j) / n
      const p = points[i]
        .clone()
        .addScaledVector(u, a * Math.cos(t))
        .addScaledVector(v, b * Math.sin(t))
      vertices.push(p.x, p.y, p.z)
      uv.push(j / n, i / (path.length - 1))
      const k = i * (n + 1) + j
      if (j < n && i) indices.push(k - n - 1, k - n, k, k, k - n, k + 1)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}
export class Forge {
  lib: Library
  parts = new Map<string, T.BufferGeometry[]>()
  unit: number
  constructor(lib: Library, unit = 1) {
    this.lib = lib
    this.unit = unit
  }
  add(
    key: string,
    col: number,
    raw: T.BufferGeometry,
    x = 0,
    y = 0,
    z = 0,
    rot: P = [0, 0, 0],
    tiles = 1,
    retainUV = false,
  ) {
    const geo = raw.index ? raw.toNonIndexed() : raw
    if (geo !== raw) raw.dispose()
    geo.rotateZ(rot[2])
    geo.rotateX(rot[0])
    geo.rotateY(rot[1])
    geo.translate(x, y, z)
    const { position: p, normal: n, uv } = geo.attributes,
      colors = []
    const c = new T.Color(col)
    for (let i = 0; i < p.count; i++) {
      const nx = Math.abs(n.getX(i)),
        ny = Math.abs(n.getY(i)),
        nz = Math.abs(n.getZ(i))
      const px = p.getX(i),
        py = p.getY(i),
        pz = p.getZ(i)
      if (!retainUV)
        uv.setXY(i, (nx > nz && nx > ny ? pz : px) / tiles, (ny >= nx && ny >= nz ? pz : py) / tiles)
      const wear = this.unit === 0.001 && nx + ny + nz > 1.18 ? 1.32 : 1
      const shade = wear * (prefs.ao && this.unit === 1 ? 0.73 + 0.27 * T.MathUtils.clamp(py * 1.6, 0, 1) : 1)
      colors.push(c.r * shade, c.g * shade, c.b * shade)
    }
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    if (!this.parts.has(key)) this.parts.set(key, [])
    this.parts.get(key)?.push(geo)
  }
  plate(
    k: string,
    c: number,
    outline: Profile,
    depth: number,
    bevel: number,
    x = 0,
    y = 0,
    z = 0,
    rot: P = [0, 0, 0],
    tiles = 1,
  ) {
    const shape = new T.Shape(outline.map(([a, b]) => new T.Vector2(a, b)))
    const geo = new T.ExtrudeGeometry(shape, {
      depth: depth - 2 * bevel,
      bevelEnabled: bevel > 0,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 1,
    })
    geo.translate(0, 0, bevel - depth / 2)
    this.add(k, c, geo, x, y, z, rot, tiles)
  }
  panel(
    k: string,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    b = 0,
    rot: P = [0, 0, 0],
    tiles = 2,
  ) {
    const a = w / 2 - b,
      l = h / 2 - b,
      e = Math.min(a * 0.15, l * 0.15, b * 1.5)
    this.plate(
      k,
      c,
      [
        [-a + e, -l],
        [a - e, -l],
        [a, -l + e],
        [a, l - e],
        [a - e, l],
        [-a + e, l],
        [-a, l - e],
        [-a, -l + e],
      ],
      d,
      b,
      x,
      y,
      z,
      rot,
      tiles,
    )
  }
  rod(k: string, c: number, a: P, b: P, r: number, sides = 10) {
    const dir = new V(...b).sub(new V(...a)),
      len = dir.length(),
      ch = Math.min(len * 0.18, r * 0.14)
    const g = new T.LatheGeometry(
      [
        [0, 0],
        [r - ch, 0],
        [r, ch],
        [r, len - ch],
        [r - ch, len],
        [0, len],
      ].map(([x, y]) => new T.Vector2(x, y)),
      sides,
    )
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new V(0, 1, 0), dir.normalize()))
    this.add(k, c, g, ...a, [0, 0, 0], this.unit === 1 ? 1 : 130)
  }
  bake(root: T.Object3D, shadow = true) {
    for (const [name, parts] of this.parts) {
      const g = mergeGeometries(parts)
      g.scale(this.unit, this.unit, this.unit)
      const mesh = new T.Mesh(g, this.lib.mat(name))
      mesh.castShadow = shadow
      mesh.receiveShadow = true
      root.add(mesh)
      for (const p of parts) p.dispose()
    }
    this.parts.clear()
  }
}
