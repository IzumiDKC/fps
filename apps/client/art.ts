import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { level, sites } from '../../packages/game-config/maps.ts'
import { guns } from '../../packages/game-config/index.ts'

export function dispose(root: T.Object3D) {
  root.traverse((o) => {
    if (o instanceof T.Mesh || o instanceof T.Sprite) {
      o.geometry.dispose()
      for (const m of [o.material].flat()) {
        m.map?.dispose()
        m.dispose()
      }
    }
    if (o instanceof T.DirectionalLight) o.shadow.dispose()
  })
  root.removeFromParent()
}
export function part(
  root: T.Object3D,
  color: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  shape = 0,
) {
  const geo =
    shape === 1
      ? new T.SphereGeometry(0.5, 12, 9)
      : shape === 2
        ? new T.CylinderGeometry(0.45, 0.5, 1, 12)
        : new T.BoxGeometry()
  const obj = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({ color, roughness: 0.72, flatShading: shape !== 0 }),
  )
  obj.scale.set(w, h, d)
  obj.position.set(x, y, z)
  obj.castShadow = obj.receiveShadow = true
  root.add(obj)
  return obj
}
function batch(group: T.Group) {
  group.updateMatrixWorld(true)
  const entries: T.BufferGeometry[] = []
  for (const m of [...group.children]) {
    if (!(m instanceof T.Mesh) || m.material.map || !(m.material instanceof T.MeshStandardMaterial)) continue
    const geo = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()
    geo.applyMatrix4(m.matrix)
    const colors = new Float32Array(geo.attributes.position.count * 3)
    for (let i = 0; i < colors.length; i += 3) m.material.color.toArray(colors, i)
    geo.setAttribute('color', new T.BufferAttribute(colors, 3))
    entries.push(geo)
    dispose(m)
  }
  if (entries.length) {
    const mesh = new T.Mesh(
      mergeGeometries(entries),
      new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.77 }),
    )
    mesh.castShadow = mesh.receiveShadow = true
    group.add(mesh)
    for (const geo of entries) geo.dispose()
  }
}
function label(
  root: T.Group,
  str: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  angle = 0,
  flat = false,
) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 256
  const c = canvas.getContext('2d')
  if (!c) return
  c.font = '900 185px Arial'
  c.fillStyle = '#fcf3d7'
  c.textAlign = 'center'
  c.fillText(str, 256, 198, 475)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const plane = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, side: T.DoubleSide }),
  )
  plane.rotation.y = angle
  if (flat) plane.rotation.x = -Math.PI / 2
  plane.position.set(x, y, z)
  root.add(plane)
}
const ink = '#19252b',
  trim = '#475762',
  orange = '#f25722'
export function weapon(id: number) {
  const root = new T.Group(),
    g = guns[id],
    kind = g.kind
  const main = ['#354547', '#37414b', '#40535b', '#364448', '#383e41', '#623d30', '#535f3f'][kind]
  const accent = ['#f68437', '#bd865b', '#84a1a4'][id % 3]
  if (kind === 0) {
    part(root, ink, 0, 0, 0, 0.045, 0.05, 0.22, 2).rotation.x = Math.PI / 2
    part(root, '#afbec2', 0, 0, -0.23, 0.012, 0.068, 0.29).rotation.x = 0.07
    part(root, orange, 0, 0, -0.105, 0.075, 0.094, 0.015)
  } else if (kind === 6) {
    part(root, id === 15 ? '#627344' : id === 16 ? '#708a8d' : '#d78f34', 0, 0, 0, 0.13, 0.17, 0.13, 2)
    part(root, ink, 0, 0.09, 0, 0.074, 0.04, 0.074, 2)
    part(root, trim, 0.04, 0.05, 0, 0.025, 0.13, 0.045).rotation.z = 0.27
  } else {
    const long = kind !== 1,
      barrel = kind === 4 ? 0.54 : kind === 2 ? 0.25 : long ? 0.36 : 0.16
    part(root, main, 0, 0, 0, 0.095, 0.12, long ? 0.38 : 0.23)
    part(root, ink, 0, -0.116, 0.045, 0.067, 0.18, 0.096).rotation.x = -0.29
    part(root, trim, 0, 0.067, 0, 0.074, 0.021, long ? 0.39 : 0.23)
    part(root, ink, 0, 0.087, 0.086, 0.075, 0.03, 0.024)
    part(root, accent, 0, 0.094, -0.095, 0.02, 0.028, 0.02)
    if (long) {
      part(root, ink, 0, -0.125, -0.09, 0.067, 0.21, 0.102).rotation.x = 0.21
      part(root, ink, 0, -0.008, 0.296, 0.088, 0.104, 0.26)
      part(root, main, 0, -0.042, 0.388, 0.094, 0.18, 0.07)
      part(root, trim, 0, 0, -0.3, 0.086, 0.095, 0.23)
      for (let k = 0; k < 10; k++)
        part(root, k === 8 ? accent : ink, 0, 0, -0.2 - k * 0.021, 0.094, 0.108, 0.009)
      for (let k = 0; k < 12; k++) part(root, ink, 0, 0.085, -0.18 + k * 0.019, 0.063, 0.013, 0.01)
      if (kind === 4 || kind === 3) {
        const scope = kind === 4 ? 0.29 : 0.1
        part(root, ink, 0, 0.134, 0, 0.1, scope, 0.1, 2).rotation.x = Math.PI / 2
        part(root, '#307785', 0, 0.134, scope / 2, 0.074, 0.006, 0.074, 2).rotation.x = Math.PI / 2
      }
    }
    part(root, ink, 0, 0, -barrel, 0.047, barrel * 1.25, 0.047, 2).rotation.x = Math.PI / 2
    part(root, trim, 0, 0, -barrel * 1.62, 0.055, 0.079, 0.055, 2).rotation.x = Math.PI / 2
    for (const s of [-1, 1])
      for (let k = 0; k < 4; k++)
        part(
          root,
          k === 0 ? accent : ink,
          0.049 * s,
          0.013,
          0.07 - k * 0.022,
          0.005,
          0.05,
          0.013,
        ).rotation.x = 0.23
  }
  batch(root)
  return root
}
export function soldier(team: number) {
  const root = new T.Group(),
    body = new T.Group()
  const coat = team ? '#315e71' : '#924531',
    color = team ? '#39c6ed' : '#ff602e'
  root.add(body)
  part(body, coat, 0, 1.08, 0, 0.5, 0.68, 0.33, 2)
  part(body, ink, 0, 1.13, -0.03, 0.43, 0.43, 0.34)
  part(body, trim, 0, 1.16, 0.16, 0.41, 0.46, 0.2)
  for (let k = -1; k <= 1; k++) part(body, '#4b5145', k * 0.128, 1.04, -0.207, 0.117, 0.19, 0.081)
  part(body, ink, 0, 1.54, 0, 0.354, 0.431, 0.367, 1)
  part(body, trim, 0, 1.663, 0, 0.402, 0.276, 0.416, 1)
  part(body, '#0b1821', 0, 1.57, -0.145, 0.32, 0.106, 0.14, 1)
  part(body, '#ff922b', 0, 1.58, -0.19, 0.28, 0.044, 0.07, 1)
  part(body, color, 0, 1.46, 0.15, 0.29, 0.069, 0.056)
  for (const s of [-1, 1]) {
    part(body, coat, s * 0.273, 1.245, -0.027, 0.19, 0.37, 0.21, 1)
    part(body, color, s * 0.283, 1.285, -0.028, 0.195, 0.072, 0.209, 2)
    part(body, trim, s * 0.205, 1.136, -0.22, 0.162, 0.395, 0.17, 2).rotation.x = 1.16
    part(body, ink, s * 0.163, 1.206, -0.388, 0.169, 0.15, 0.18, 1)
    part(body, ink, s * 0.178, 1.54, 0.015, 0.09, 0.168, 0.132, 1)
  }
  batch(body)
  const legs = [-1, 1].map((s) => {
    const leg = new T.Group()
    leg.position.set(s * 0.128, 0.83, 0)
    root.add(leg)
    part(leg, coat, 0, -0.227, 0, 0.224, 0.525, 0.26, 2)
    part(leg, ink, 0, -0.409, -0.092, 0.18, 0.233, 0.155, 1)
    part(leg, trim, 0, -0.6, 0, 0.173, 0.39, 0.2, 2)
    part(leg, ink, 0, -0.763, -0.04, 0.199, 0.135, 0.302)
    batch(leg)
    return leg
  })
  const hand = new T.Group()
  hand.position.set(0.091, 1.245, -0.395)
  root.add(hand)
  return { root, legs, hand, gun: -1 }
}
export function environment(scene: T.Scene, map: number, tactical: boolean, high: boolean) {
  const root = new T.Group()
  const sky = ['#b5d9e3', '#cbbea0', '#f9ddbc'][map]
  scene.background = new T.Color(sky)
  const dome = new T.Mesh(
    new T.SphereGeometry(92, 48, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: {
        horizon: { value: new T.Color(map === 2 ? '#ffe0b9' : '#f4e6cd') },
        upper: { value: new T.Color(map === 2 ? '#648ca8' : '#4e93ba') },
      },
      vertexShader:
        'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 v;
    uniform vec3 horizon;uniform vec3 upper;
    void main(){
      vec3 n=normalize(v);
      vec3 tint=mix(horizon,upper,smoothstep(-.1,.58,n.y));
      float sun=max(0.,dot(n,normalize(vec3(.42,.36,-.9))));
      tint+=vec3(1.,.8,.46)*(.45*pow(sun,32.)+smoothstep(.997,.998,sun));
      gl_FragColor=vec4(tint,1.);
      #include <colorspace_fragment>
    }`,
    }),
  )
  scene.add(dome)
  scene.fog = new T.FogExp2(sky, 0.017)
  scene.add(new T.HemisphereLight(0xdbf0ff, 0xc9b69f, 1.78))
  const light = new T.DirectionalLight(0xffe4b9, 2.65)
  light.position.set(23, 35, -18)
  light.castShadow = high
  Object.assign(light.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 1, far: 95 })
  light.shadow.mapSize.set(2048, 2048)
  light.shadow.bias = -0.0004
  light.shadow.normalBias = 0.024
  scene.add(light)
  const floor = part(root, '#8c8880', 0, -0.15, 0, 48, 0.3, 48)
  const cv = document.createElement('canvas')
  cv.width = cv.height = 512
  const c = cv.getContext('2d')
  if (c) {
    c.fillStyle = '#b1adaa'
    c.fillRect(0, 0, 512, 512)
    let seed = 1998
    const rnd = () => {
      seed = (seed * 16807) % 2147483647
      return seed / 2147483647
    }
    for (let i = 0; i < 50000; i++) {
      c.fillStyle = rnd() > 0.5 ? '#ffffff17' : '#231f1d20'
      c.fillRect(rnd() * 512, rnd() * 512, 3, 2)
    }
    c.strokeStyle = '#5d5953'
    c.lineWidth = 4
    c.strokeRect(0, 0, 512, 512)
    const tex = new T.CanvasTexture(cv)
    tex.wrapS = tex.wrapT = T.RepeatWrapping
    tex.repeat.set(11, 11)
    tex.colorSpace = T.SRGBColorSpace
    floor.material.map = tex
    floor.material.color.set('#ffffff')
  }
  let idx = 0
  for (const b of level(map)) {
    const { x, y, z, w, h, d, mat } = b
    const steel = mat === 'steel',
      brick = mat === 'brick',
      crate = mat === 'crate'
    const color = steel
      ? ['#b9472b', '#1b6875', '#da812c', '#36516a'][idx++ % 4]
      : brick
        ? '#cb9572'
        : crate
          ? '#be915e'
          : '#8b948f'
    part(root, color, x, y, z, w, h, d)
    if (mat === 'step') continue
    if (steel || crate) {
      for (const s of [-1, 1]) {
        for (let j = 0.14; j < w; j += steel ? 0.31 : 0.78)
          part(root, steel ? color : '#674937', x - w / 2 + j, y, z + (s * d) / 2, 0.068, h, 0.08)
        for (let j = 0.14; j < d; j += steel ? 0.31 : 0.78)
          part(root, steel ? color : '#674937', x + (s * w) / 2, y, z - d / 2 + j, 0.08, h, 0.068)
        part(root, steel ? ink : '#816241', x, y + s * (h / 2 - 0.066), z, w + 0.09, 0.125, d + 0.09)
      }
      if (crate) {
        for (const sign of [-1, 1]) {
          const brace = part(
            root,
            '#935932',
            x,
            y,
            z + sign * (d / 2 + 0.047),
            Math.hypot(w - 0.15, h - 0.15),
            0.1,
            0.05,
          )
          brace.rotation.z = sign * Math.atan2(h - 0.15, w - 0.15)
          for (const off of [-1, 1])
            part(root, '#393f3e', x + off * (w / 2 - 0.21), y, z + sign * (d / 2 + 0.05), 0.08, h, 0.055)
        }
      } else {
        for (const off of [-1, 1]) {
          part(root, '#363e3c', x + off * w * 0.24, y, z - d / 2 - 0.05, 0.055, h - 0.18, 0.08)
          for (const r of [-1, 1])
            part(root, '#b1b9af', x + off * w * 0.24, y + r * h * 0.31, z - d / 2 - 0.08, 0.21, 0.089, 0.08)
        }
      }
      if (steel) label(root, 'W / 07', x, y, z + d / 2 + 0.062, Math.min(w - 0.3, 2.8), 0.9)
    } else {
      for (const s of [-1, 1]) {
        part(root, brick ? '#f5d0a4' : trim, x, y + h / 2, z, w + 0.14, 0.22, d + 0.14)
        part(root, brick ? '#865236' : '#476169', x, y - h / 2 + 0.57, z, w + 0.05, 1.14, d + 0.05)
        for (let j = 0.65; j < w; j += 1.85) {
          if (brick) {
            for (let k = 2.35; k < h; k += 2)
              part(root, '#2b414e', x - w / 2 + j, k, z + (s * d) / 2, 0.89, 1, 0.1)
          } else part(root, trim, x - w / 2 + j, y, z + (s * d) / 2, 0.115, h, 0.119)
        }
      }
    }
  }
  for (const s of [-1, 1]) {
    for (let j = -18; j < 19; j += 3) part(root, '#ebbb54', s * 8, 0.004, j, 0.15, 0.012, 1.66)
    for (let i = -3; i <= 3; i++) {
      const h = 6 + Math.abs(Math.sin(i * 7 + s)) * 11
      part(root, '#768991', i * 9, h / 2, s * 33, 8, h, 8)
      for (let j = 5; j < h; j += 2) part(root, '#354f5b', i * 9, j, s * 33, 7.4, 0.94, 8.08)
    }
    if (map === 0) {
      for (let i = -3; i <= 3; i++) {
        const x = i * 5.9
        part(root, ink, x, 6, s * 21.3, 0.08, 4, 0.09)
        part(root, ink, x, 7.7, s * 21.3, 5.9, 0.052, 0.08)
        for (let j = 0; j < 3; j++) part(root, '#4b5352', x, 5.6 + j * 0.65, s * 21.3, 5.9, 0.022, 0.04)
      }
      for (let i = -2; i <= 2; i++) {
        part(root, '#df6e32', s * 18.5, 0.018, i * 2, 1.5, 0.025, 0.18).rotation.y = -0.7
      }
      const x = s * 15,
        z = -s * 24
      for (const dx of [-1.5, 1.5]) part(root, '#ce552a', x + dx, 7, z, 0.62, 14, 0.8)
      part(root, '#e86a2a', x - s * 6, 13, z, 24, 0.84, 1.15)
      part(root, trim, x, 14, z, 3, 2, 2)
      part(root, ink, x - s * 13, 10, z, 0.073, 6, 0.08)
      for (let j = -14; j < 6; j += 1.5)
        part(root, '#b34321', x + s * j, 13.76, z, 0.128, 1.5, 0.18).rotation.z = 0.57
    } else if (map === 1) {
      for (let j = -18; j <= 18; j += 6) part(root, trim, j, 7, s * 10, 0.25, 0.42, 20)
      part(root, '#677077', 0, 7.5, s * 12, 41, 0.24, 16)
    } else for (let j = -16; j <= 16; j += 6) part(root, '#c1aba1', s * 25, 5, j, 6, 10 + Math.cos(j) * 6, 5)
  }
  if (tactical)
    for (const [n, site] of sites.entries()) {
      const { x, z } = site
      label(root, n ? 'B' : 'A', x, 0.04, z, 3, 3, 0, true)
      for (const s of [-1, 1]) {
        part(root, orange, x + s * 2.24, 0.014, z, 0.1, 0.02, 4.6)
        part(root, orange, x, 0.014, z + s * 2.24, 4.6, 0.02, 0.1)
      }
    }
  batch(root)
  scene.add(root)
}
