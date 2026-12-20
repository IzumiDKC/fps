import * as T from 'three'
import { level, sites, type Block } from '../../../packages/game-config/maps.ts'
import { prefs } from '../session.ts'
import { Forge, pi, V, group, canvasMap, type Library, type P } from './kit.ts'
const iron = 0x515961,
  steel = 0x9ba4a1,
  tar = 0x2e3335,
  safety = 0xe0a240
function sheet(lib: Library) {
  const map = canvasMap(2048, 2048, (c) => {
    c.textBaseline = 'middle'
    for (let i = 0; i < 16; i++) {
      c.save()
      c.translate((i % 2) * 1024, Math.floor(i / 2) * 256)
      c.fillStyle = '#ece6cf'
      c.font = 'bold 198px Arial'
      if (i < 6) {
        c.font = '900 italic 164px Arial'
        c.fillText(['NORTH', 'AXIOM', 'VANTA', 'DOCK', 'CARGO', 'HYDRA'][i], 205, 123, 790)
        c.beginPath()
        for (let n = 0; n < 3; n++) {
          c.moveTo(20 + n * 51, 187)
          c.lineTo(70 + n * 51, 56)
          c.lineTo(110 + n * 51, 56)
          c.lineTo(60 + n * 51, 187)
        }
        c.fill()
        c.font = 'bold 32px monospace'
        c.fillText('T R A N S I T   / /   0 7', 225, 221)
      } else if (i < 10) {
        c.font = 'bold 87px monospace'
        c.fillText('CXM U   75' + 3782 * i + '   4', 15, 69)
        c.font = 'bold 57px monospace'
        c.fillText('MAX GR   30 480 KG', 15, 151)
        c.fillText('TARE      2 240 KG', 15, 212)
        c.fillStyle = '#f6b73a'
        c.fillRect(749, 117, 234, 122)
        c.fillStyle = '#151919'
        c.font = 'bold 50px Arial'
        c.fillText('2.80 m', 775, 179)
      } else if (i === 10) {
        c.fillStyle = '#efae30'
        c.fillRect(0, 0, 1024, 256)
        c.fillStyle = '#222524'
        for (let x = -150; x < 1100; x += 146) {
          c.beginPath()
          c.moveTo(x, 256)
          c.lineTo(x + 138, 0)
          c.lineTo(x + 211, 0)
          c.lineTo(x + 73, 256)
          c.fill()
        }
      } else if (i === 11) {
        c.fillStyle = '#eecc66'
        c.fillRect(0, 0, 1024, 256)
        c.fillStyle = '#242523'
        c.font = 'bold 100px Arial'
        c.fillText('⚠   KEEP CLEAR', 68, 134)
      } else if (i < 14) c.fillText(i === 12 ? 'A' : 'B', 418, 127)
      else {
        c.font = '900 186px Arial'
        c.fillText(i === 14 ? 'BAY  07' : 'SECTOR  2', 33, 136, 965)
      }
      c.globalCompositeOperation = 'destination-out'
      let seed = 731
      const random = () => {
        seed = (seed * 16807) % 2147483647
        return seed / 2147483647
      }
      for (let t = 0; t < 4100; t++) c.fillRect(random() * 1024, random() * 256, random() * 5, random() * 3)
      c.restore()
    }
  })
  lib.textures.add(map)
  lib.mats.set(
    'sign',
    new T.MeshStandardMaterial({
      map,
      alphaTest: 0.45,
      roughness: 0.82,
      vertexColors: true,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  )
}
function sign(f: Forge, id: number, x: number, y: number, z: number, w: number, h: number, floor = false) {
  const g = new T.PlaneGeometry(w, h),
    a = g.attributes.uv
  for (let j = 0; j < a.count; j++)
    a.setXY(
      j,
      ((id % 2) + 0.005 + a.getX(j) * 0.99) / 2,
      (7 - Math.floor(id / 2) + 0.02 + a.getY(j) * 0.96) / 8,
    )
  f.add('sign', 0xffffff, g, x, y, z, [floor ? -pi / 2 : 0, 0, 0], 1, true)
}
function fold(target: Forge, source: Forge, x: number, y: number, z: number, angle: number) {
  for (const [name, parts] of source.parts) {
    if (!target.parts.has(name)) target.parts.set(name, [])
    for (const g of parts) target.parts.get(name)?.push(g.rotateY(angle).translate(x, y, z))
  }
}
function container(f: Forge, w: number, h: number, id: number, end: boolean) {
  id = id * 7 + Math.floor(id / 4)
  const c = [0x347788, 0x9b482d, 0x406890, 0x487b70, 0xa04331, 0xd0b472][id % 6]
  const field = w - 0.22
  if (end) {
    for (const side of [-1, 1]) {
      const x = (side * w) / 4
      f.panel('paint', c, x, h / 2, -0.052, w / 2 - 0.15, h - 0.16, 0.063, 0.012)
      for (let y = 0.28; y < h - 0.1; y += 0.41)
        f.panel('paint', c, x, y, -0.023, w / 2 - 0.28, 0.23, 0.045, 0.015)
      for (const j of [-1, 1]) {
        const a = x + j * w * 0.132
        f.rod('alloy', steel, [a, 0.12, 0.033], [a, h - 0.12, 0.033], 0.027, 8)
        for (const y of [0.21, h * 0.44, h - 0.21])
          f.panel('metal', iron, a, y, 0.037, 0.104, 0.089, 0.089, 0.009)
        f.panel('alloy', steel, a - j * 0.076, h * 0.36, 0.079, 0.21, 0.037, 0.028, 0.005)
      }
      for (let i = 0; i < 4; i++)
        f.panel(
          'metal',
          steel,
          side * (w / 2 - 0.115),
          0.27 + (i * (h - 0.54)) / 3,
          0.055,
          0.196,
          0.079,
          0.046,
          0.009,
        )
    }
    sign(f, 6 + (id % 4), w * 0.248, h - 0.48, 0.066, w * 0.31, 0.207)
    sign(f, 11, -w * 0.25, 0.71, 0.068, 0.62, 0.16)
  } else {
    const n = Math.ceil(field / 0.286),
      s = field / n
    for (let i = 0; i < n; i++) {
      const x = -field / 2 + s * i
      const xs = [0, 0.14, 0.3, 0.7, 0.86, 1],
        zs = [-0.049, -0.049, -0.004, -0.004, -0.049, -0.049]
      for (let j = 0; j < 5; j++) {
        const dx = (xs[j + 1] - xs[j]) * s,
          dz = zs[j + 1] - zs[j]
        f.add(
          'paint',
          c,
          new T.PlaneGeometry(Math.hypot(dx, dz), h - 0.15),
          x + xs[j] * s + dx / 2,
          h / 2,
          zs[j] + dz / 2,
          [0, -Math.atan2(dz, dx), 0],
          2.24,
        )
      }
    }
    sign(f, id % 6, -w * 0.079, h * 0.61, 0.003, Math.min(2.74, w * 0.55), Math.min(0.74, w * 0.157))
    sign(f, 6 + (id % 4), w / 2 - 0.765, h - 0.43, 0.004, 1.14, 0.29)
    sign(f, 11, w / 2 - 0.606, 0.38, 0.004, 0.73, 0.18)
  }
  for (const y of [0.066, h - 0.066]) {
    f.panel('paint', c, 0, y, -0.045, w - 0.1, 0.132, 0.11, 0.007)
    for (const side of [-1, 1]) {
      f.panel('metal', iron, side * (w / 2 - 0.085), y, -0.033, 0.168, 0.144, 0.122, 0.009)
      f.panel('metal', tar, side * (w / 2 - 0.085), y, 0.03, 0.078, 0.056, 0.015, 0.005)
      sign(f, 10, side * (w / 2 - 0.435), y, 0.024, 0.42, 0.095)
    }
  }
  for (const side of [-1, 1])
    f.panel('paint', c, side * (w / 2 - 0.061), h / 2, -0.061, 0.121, h - 0.27, 0.155, 0.009)
}
function warehouseWall(f: Forge, w: number, h: number, door: boolean, id: number) {
  if (door) {
    const a = Math.min(5.7, w - 0.47)
    f.panel('metal', 0x808b8b, 0, 1.97, 0.022, a, 3.94, 0.04)
    for (let i = 0; i < 25; i++) f.panel('metal', iron, 0, 0.12 + i * 0.157, 0.051, a, 0.02, 0.022)
    for (const side of [-1, 1]) {
      f.panel('metal', tar, (side * a) / 2, 2, 0.078, 0.16, 4, 0.17)
      sign(f, 10, (side * a) / 2, 0.75, 0.17, 0.14, 1.46)
    }
    f.panel('metal', iron, 0, 3.97, 0.085, a + 0.21, 0.28, 0.18)
    sign(f, 14 + (id % 2), 0, 4.55, 0.025, 2.43, 0.66)
    for (let i = -1; i <= 1; i++) f.panel('window', 0x436177, i * 1.14, 2.4, 0.074, 0.89, 0.36, 0.04, 0.012)
  } else {
    f.panel('paint', id % 2 ? 0x65797b : 0x667785, 0, 0.55, 0.009, w, 1.1, 0.017)
    f.panel('paint', safety, 0, 1.09, 0.023, w, 0.086, 0.013)
    for (let x = -w / 2 + 0.18; x < w / 2; x += 3.6) {
      f.panel('metal', iron, x, h / 2, 0.033, 0.15, h, 0.126)
      if (w > 4 && h > 4) {
        f.panel('metal', tar, x, 3.78, 0.119, 0.81, 0.23, 0.2)
        f.panel('light', steel, x, 3.78, 0.222, 0.63, 0.105, 0.018)
      }
    }
    if (w > 4) {
      sign(f, 11, 0, 1.78, 0.022, 1.16, 0.29)
      const x = -w * 0.29
      f.panel('metal', steel, x, 1.39, 0.067, 0.68, 1.06, 0.124, 0.015)
      f.panel('paint', 0xa4a68b, x, 1.39, 0.137, 0.61, 0.98, 0.025, 0.008)
      for (let i = 0; i < 5; i++) f.panel('metal', tar, x, 1.03 + i * 0.044, 0.155, 0.46, 0.017, 0.012)
      f.panel('poly', tar, x + 0.215, 1.5, 0.176, 0.041, 0.18, 0.04)
      for (const u of [-0.13, 0.13]) f.rod('metal', iron, [x + u, 1.91, 0.062], [x + u, h, 0.062], 0.032, 8)
    }
  }
}
function facade(f: Forge, w: number, h: number, n: number) {
  if (w >= 3) {
    const x = w / 2 - 0.72
    if (n % 3 !== 1 && w >= 4) {
      const door = -w / 2 + 1.05
      f.panel('wall', 0xc7b89f, door, 1.22, 0.046, 1.6, 2.44, 0.098)
      f.panel('paint', n % 2 ? 0x345256 : 0x694537, door, 1.15, 0.103, 1.32, 2.3, 0.06, 0.011)
      for (const i of [-1, 1]) {
        f.panel('window', 0x293639, door + i * 0.285, 1.64, 0.143, 0.48, 0.93, 0.019)
        f.panel('metal', steel, door + i * 0.064, 1.06, 0.167, 0.035, 0.35, 0.047)
      }
      f.panel('metal', iron, door, 0.112, 0.094, 1.4, 0.212, 0.205)
      f.panel('paint', n % 2 ? 0x49746d : 0x8a5732, door, 2.42, 0.18, 1.97, 0.087, 0.49, 0.01, [0.21, 0, 0])
    }
    f.panel('metal', iron, x, 2.26, 0.175, 0.92, 0.48, 0.33, 0.016)
    for (let j = 0; j < 8; j++) f.panel('alloy', steel, x, 2.08 + j * 0.049, 0.35, 0.81, 0.016, 0.039)
    f.panel('paint', n % 2 ? 0x37645c : 0x693b2f, 0, 2.52, 0.075, w, 0.13, 0.16)
  }
  for (let i = 0; i < h; i += 2.68) {
    f.panel('wall', 0xd2c9ad, 0, i + 0.12, 0.023, w, 0.235, 0.13, 0.013)
    for (let x = -w / 2 + 1.05; x < w / 2 - 0.51; x += 2.13) {
      if (i + 2.1 > h) break
      if (!i && n % 3 !== 1 && w >= 4 && x < -w / 2 + 1.1) continue
      const y = i + 1.46
      f.panel('metal', tar, x, y, 0.023, 1.32, 1.68, 0.073)
      f.panel(
        'window',
        (n + Math.round(x * 11 + y)) % 3 === 0 ? 0x667885 : 0x344756,
        x,
        y,
        0.071,
        1.21,
        1.56,
        0.03,
      )
      f.panel('paint', 0xd8d6ca, x, y, 0.097, 0.053, 1.56, 0.04)
      f.panel('paint', 0xcac7b7, x, y + 0.36, 0.097, 1.21, 0.052, 0.04)
      f.panel('wall', 0xe8d9c1, x, y - 0.866, 0.087, 1.48, 0.11, 0.24)
      if (i >= 2.68 && x < 0.7) {
        f.panel('wall', 0xd8c7a2, x, i + 0.35, 0.23, 1.92, 0.14, 0.59)
        for (let j = 0; j <= 8; j++)
          f.panel('metal', iron, x - 0.85 + j * 0.21, i + 0.84, 0.517, 0.033, 0.94, 0.038)
        f.panel('metal', tar, x, i + 1.29, 0.51, 1.85, 0.06, 0.06)
      }
    }
  }
  if (w > 2) f.rod('metal', steel, [w / 2 - 0.13, 0, 0.087], [w / 2 - 0.13, h, 0.087], 0.078)
}
function structure(batch: Forge, b: Block, id: number, map: number) {
  const { w, d, h, x, y, z, mat } = b,
    offset = y - h / 2,
    base = new Forge(batch.lib)
  const cargo = mat === 'steel',
    crate = mat === 'crate',
    wall = mat === 'wall',
    city = mat === 'brick' || (wall && map === 2)
  const boundary = w >= 40 || d >= 40
  if (cargo) base.panel('paint', iron, 0, h / 2, 0, w - 0.18, h, d - 0.18, 0.01)
  else
    base.panel(
      crate ? 'wood' : city ? 'brick' : 'wall',
      crate ? 0xd7b590 : city ? 0xe7cbb7 : 0xe5e6e0,
      0,
      h / 2,
      0,
      w,
      h,
      d,
      0.012,
      [0, 0, 0],
      city ? 2.65 : crate ? 2 : 3.37,
    )
  if (mat !== 'step')
    for (let j = 0; j < 4; j++) {
      const angle = (pi * j) / 2,
        a = j % 2 ? d : w,
        dep = (j % 2 ? w : d) / 2
      if (boundary && (a < 2 || Math.sin(angle) * x + Math.cos(angle) * z > 0)) continue
      const side = new Forge(batch.lib)
      if (cargo) container(side, a, h, id, a === Math.min(w, d))
      else if (crate) {
        for (const k of [-1, 1]) {
          side.panel('wood', 0xe4c999, 0, h / 2 + k * (h / 2 - 0.066), 0.022, a, 0.132, 0.08, 0.009)
          side.panel('metal', iron, k * (a / 2 - 0.15), h / 2, 0.057, 0.075, h, 0.052)
        }
        side.panel('wood', 0xd1ac77, 0, h / 2, 0.047, Math.hypot(a - 0.47, h - 0.28), 0.129, 0.06, 0.009, [
          0,
          0,
          Math.atan2(h - 0.28, a - 0.47),
        ])
        if (a >= 1.8) sign(side, 6 + (id % 4), 0, 0.28, 0.008, 1.09, 0.27)
      } else if (boundary) {
        for (let n = 0; n < 5; n++) {
          const bay = new Forge(batch.lib)
          if (city) facade(bay, 8, 5, n)
          else warehouseWall(bay, 8, h, n % 2 === 0, n)
          fold(side, bay, (n - 2) * 8, 0, 0, 0)
        }
      } else if (city) facade(side, a, h, id)
      else if (a > 1) warehouseWall(side, a, h, false, id)
      fold(base, side, Math.sin(angle) * dep, 0, Math.cos(angle) * dep, angle)
    }
  fold(batch, base, x, offset, z, 0)
}
function paving(world: T.Scene, lib: Library, map: number, tactical: boolean) {
  const f = new Forge(lib)
  f.add(
    map === 2 ? 'road' : 'ground',
    0xe1e1df,
    new T.PlaneGeometry(46, 46),
    0,
    -0.004,
    0,
    [-pi / 2, 0, 0],
    map === 2 ? 4.8 : 5.3,
  )
  const bars = new Forge(lib)
  bars.panel('metal', iron, 0, 0, 0, 0.44, 0.009, 0.038, 0.002)
  const buffer = new T.Group()
  bars.bake(buffer)
  const proto = buffer.children[0] as T.Mesh
  const drains = new T.InstancedMesh(proto.geometry, proto.material, 140)
  let count = 0
  for (const s of [-1, 1]) {
    for (let i = -19; i < 20; i += 3) f.panel('paint', safety, s * 8, 0.001, i, 0.125, 0.003, 1.74)
    f.panel('paint', 0xe2decc, s * 9.43, 0.001, 0, 0.066, 0.003, 40)
    for (let i = -16; i < 18; i += 8) {
      f.panel('metal', tar, s * 6.4, 0.003, i, 0.46, 0.007, 1.25)
      for (let j = 0; j < 14; j++)
        drains.setMatrixAt(count++, new T.Matrix4().makeTranslation(s * 6.4, 0.008, i - 0.56 + j * 0.086))
    }
    for (let i = -5; i <= 5; i++)
      f.panel('paint', safety, s * 18, 0.002, i, 1.59, 0.003, 0.21, 0, [0, -0.74, 0])
  }
  drains.count = count
  drains.receiveShadow = true
  world.add(drains)
  if (tactical)
    sites.forEach(({ x, z }, i) => {
      sign(f, 12 + i, x, 0.018, z, 9, 2.4, true)
      for (const k of [-1, 1]) {
        f.panel('paint', safety, x + k * 2.24, 0.008, z, 0.1, 0.01, 4.6)
        f.panel('paint', safety, x, 0.008, z + k * 2.24, 4.6, 0.01, 0.1)
      }
    })
  f.bake(world, false)
  const dirt = canvasMap(2048, 2048, (c) => {
    c.translate(1024, 1024)
    c.scale(51.2, 51.2)
    let seed = 4
    const rand = () => {
      seed = (seed * 16807) % 2147483647
      return seed / 2147483647
    }
    for (const b of level(map)) {
      if (b.y > b.h / 2 + 0.01) continue
      c.shadowColor = '#110f0a'
      c.shadowBlur = 22
      c.fillRect(b.x - b.w / 2, b.z - b.d / 2, b.w, b.d)
    }
    c.shadowBlur = 0
    for (let i = 0; i < 22; i++) {
      c.fillStyle = 'rgba(38,28,15,.09)'
      const x = rand() * 40 - 20,
        z = rand() * 40 - 20
      for (let j = 0; j < 43; j++) {
        c.beginPath()
        c.arc(x + rand() * 0.81, z + rand() * 0.45, 0.01 + rand() * 0.16, 0, pi * 2)
        c.fill()
      }
    }
    for (let i = 0; i < 6; i++) {
      c.save()
      c.translate(rand() * 30 - 15, 0)
      c.rotate(rand() - 0.5)
      for (let t = 0; t < 300; t++)
        for (const s of [-1, 1]) {
          c.fillStyle = 'rgba(32,29,23,' + rand() * 0.38 + ')'
          c.fillRect(s * 0.84 + Math.cos(t * 0.014), t * 0.13 - 20, 0.25, 0.099)
        }
      c.restore()
    }
  })
  const overlay = new T.Mesh(
    new T.PlaneGeometry(40, 40),
    new T.MeshStandardMaterial({
      map: dirt,
      color: 0x514c3b,
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
      roughness: 0.54,
    }),
  )
  overlay.rotation.x = -pi / 2
  overlay.position.y = 0.012
  overlay.receiveShadow = true
  world.add(overlay)
}
function truss(f: Forge, a: P, b: P, width: number, color: number) {
  const dir = new V(...b).sub(new V(...a)),
    p = new V(...a).addScaledVector(dir, 0.5)
  f.panel('paint', color, p.x, p.y, p.z, dir.length(), width, width, 0, [0, 0, Math.atan2(dir.y, dir.x)])
}
function backdrop(world: T.Scene, lib: Library, map: number) {
  const f = new Forge(lib)
  if (map === 1) {
    for (const x of [-11, 11]) {
      f.panel('paint', safety, x, 5.86, 0, 1.1, 0.65, 40)
      f.panel('metal', iron, x, 5.48, 0, 1.2, 0.12, 40)
      for (let i = -17; i <= 17; i += 4) f.panel('metal', tar, x, 5.86, i, 1.14, 0.66, 0.085)
    }
    for (let z = -20; z <= 20; z += 5) {
      f.panel('metal', iron, 0, 7, z, 41, 0.3, 0.24)
      f.panel('metal', steel, 0, 8.4, z, 41, 0.24, 0.22)
      for (let i = -10; i < 10; i++) truss(f, [i * 2, 7, z], [i * 2 + (i % 2 ? -2 : 2), 8.42, z], 0.13, steel)
      for (const x of [-16, -8, 0, 8, 16]) {
        f.panel('metal', tar, x, 6.79, z, 2.5, 0.2, 0.49)
        f.panel('light', steel, x, 6.675, z, 2.38, 0.065, 0.42)
      }
    }
    for (const k of [-1, 1]) {
      f.panel('metal', 0x839297, k * 20.6, 6.82, 0, 0.45, 3.66, 42)
      f.panel('window', 0xb3c4cc, 0, 6.82, k * 20.64, 42, 3.66, 0.36)
      f.panel('metal', steel, k * 12.7, 8.74, 0, 16, 0.19, 42)
      f.panel('light', steel, k * 2.34, 8.82, 0, 4.67, 0.06, 42)
      for (let i = 0; i < 3; i++)
        f.rod(
          'paint',
          i === 1 ? safety : 0x486573,
          [k * (15 + i * 0.44), 6.55, -20],
          [k * (15 + i * 0.44), 6.55, 20],
          0.17,
        )
    }
  } else {
    for (let s = 0; s < 4; s++) {
      const band = new Forge(lib)
      for (let i = -3; i <= 3; i++) {
        const h = (map === 2 ? 13 : 6) + Math.sin(i * 13.41 + s) * 4
        const x = i * 10.4
        band.panel(map === 2 ? 'brick' : 'wall', 0xb7b3a8, x, h / 2, 0, 10, h, 9)
        for (let k = 5; k < h - 0.46; k += 2.6) {
          band.panel('window', 0x405261, x, k, 4.53, 9.86, 1.1, 0.08)
          for (let j = -4; j <= 4; j += 2) band.panel('wall', steel, x + j, k, 4.59, 0.18, 1.16, 0.1)
        }
        band.panel('metal', steel, x, h + 0.39, 0, 5, 0.81, 3.1)
        band.rod('metal', iron, [x + 2, h, 0], [x + 2, h + 3.4, 0], 0.062)
      }
      if (map === 2) {
        for (const x of [-16, 0, 16]) {
          band.rod('metal', iron, [x, 4.1, 9.7], [x, 8.9, 9.7], 0.06)
          band.panel('metal', iron, x, 8.86, 10.39, 0.104, 0.113, 1.46)
          band.panel('light', steel, x, 8.78, 10.89, 0.32, 0.116, 0.55, 0.024)
        }
        for (let x = -16; x < 16; x += 16) {
          for (let i = 0; i < 10; i++) {
            const sag = (u: number) => 8.17 - 1.15 * Math.sin((pi * u) / 10)
            band.rod(
              'rubber',
              tar,
              [x + i * 1.6, sag(i), 9.7],
              [x + (i + 1) * 1.6, sag(i + 1), 9.7],
              0.024,
              5,
            )
          }
        }
        band.rod('metal', iron, [5, 7, 3], [5, 14, 3], 0.09)
        for (let j = -2; j <= 2; j++) band.panel('metal', iron, 5, 13 + j * 0.39, 3, 2, 0.035, 0.04)
        for (let j = 0; j < 3; j++) {
          const x = 12 - j * 0.18
          band.rod('metal', steel, [x, 0, 9], [x, 9, 9], 0.08)
          band.rod('metal', steel, [x - 3, 8, 9], [x + 3, 8, 9], 0.06)
        }
      }
      if (map === 0) {
        for (let i = -20; i <= 20; i += 4) band.panel('metal', iron, i, 6, 10, 0.072, 2.3, 0.072)
        for (let j = 0; j < 5; j++) band.panel('metal', iron, 0, 5.33 + j * 0.41, 10, 40, 0.028, 0.03)
        if (s % 2 === 0) {
          const orange = 0xc6652d
          for (const z of [4, 7]) {
            for (const k of [-1, 1]) {
              truss(band, [9 + k * 4, 0, z], [9 + k * 1.65, 15, z], 0.52, orange)
              truss(band, [9, 20, z], [9 + k * 10, 14, z], 0.081, iron)
            }
            for (let j = -12; j < 17; j += 2)
              truss(band, [j, 13, z], [j + (j % 4 ? -2 : 2), 14.5, z], 0.182, orange)
            for (const y of [13, 14.5]) band.panel('paint', orange, 2, y, z, 31, 0.29, 0.26)
            band.panel('paint', orange, 9, 17, z, 0.32, 6, 0.32)
            for (const x of [-6, -3]) band.panel('metal', tar, x, 10.6, z, 0.055, 5, 0.05)
          }
          band.panel('paint', orange, -4.5, 8.12, 5.5, 4, 0.35, 3.3)
          band.panel('paint', 0xebe3c8, 8, 13.57, 7, 3, 2, 3)
          band.panel('window', 0x33485c, 8, 13.8, 8.52, 2.7, 1, 0.1)
        }
      }
      const angle = (s * pi) / 2
      fold(f, band, -Math.sin(angle) * 31, 0, -Math.cos(angle) * 31, angle)
    }
    if (map === 0)
      for (const [name, x, z, length] of [
        ['lift', -9, -22, 4.1],
        ['truck', 11, -23, 7.8],
        ['lift', -3, 23, 4.1],
        ['truck', -18, 24, 7.8],
      ] as const) {
        const model = lib.models.get(name)?.clone()
        if (!model) continue
        const scale = length / 1.9
        model.scale.setScalar(scale)
        model.rotation.y = 1.23
        model.position.set(x, 5 + (name === 'lift' ? 0.713 : 0.521) * scale, z)
        world.add(model)
        f.panel('wall', steel, x, 2.49, z, length + 0.6, 4.98, 4.6)
      }
  }
  f.bake(world, map === 1)
}
export function environment(world: T.Scene, hands: T.Scene, lib: Library, map: number, tactical: boolean) {
  sheet(lib)
  const shadow = canvasMap(96, 96, (c) => {
    const g = c.createRadialGradient(48, 48, 5, 48, 48, 47)
    g.addColorStop(0, '#100d09ac')
    g.addColorStop(1, '#00000000')
    c.fillStyle = g
    c.fillRect(0, 0, 96, 96)
  })
  lib.mats.set('contact', new T.MeshStandardMaterial({ transparent: true, map: shadow, depthWrite: false }))
  world.background = lib.sky
  world.backgroundIntensity = [0.7, 0.52, 0.8][map]
  world.environment = hands.environment = lib.sky
  world.environmentIntensity = [0.49, 0.44, 0.68][map]
  hands.environmentIntensity = 0.74
  world.fog = new T.FogExp2([0xb8c6cb, 0x9ba7a9, 0xd7bca4][map], map === 1 ? 0.013 : 0.012)
  const sun = new T.DirectionalLight(map === 2 ? 0xffc79b : 0xffeed1, [3.55, 2.55, 3.2][map])
  sun.position.set(map === 1 ? 6 : 18, map === 2 ? 18 : 32, 13)
  sun.castShadow = prefs.shadows > 0
  const res = [512, 1024, 2048, 4096][prefs.shadows]
  sun.shadow.mapSize.set(res, res)
  Object.assign(sun.shadow.camera, { left: -29, right: 29, top: 29, bottom: -29, near: 0.5, far: 86 })
  sun.shadow.normalBias = 0.024
  sun.shadow.bias = -0.00023
  sun.shadow.radius = 1.6
  world.add(sun, new T.HemisphereLight(0xdce9fa, 0x978878, map === 1 ? 1.9 : 1.09))
  const key = new T.DirectionalLight(0xfff2dd, 2.8)
  key.position.set(-3, 5, -1)
  hands.add(key, new T.HemisphereLight(0xd5edff, 0x9c9183, 1.56))
  paving(world, lib, map, tactical)
  const clusters = new Map<number, Forge>()
  for (const [i, b] of level(map).entries()) {
    const id = (b.x < 0 ? 1 : 0) + (b.z < 0 ? 2 : 0)
    const f = clusters.get(id) ?? new Forge(lib)
    clusters.set(id, f)
    structure(f, b, i, map)
  }
  for (const f of clusters.values()) f.bake(group(world))
  backdrop(world, lib, map)
}
