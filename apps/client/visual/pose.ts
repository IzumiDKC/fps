import * as T from 'three'
import type { Body, Player } from '../../../packages/shared/types.ts'
import { guns } from '../../../packages/game-config/index.ts'
import { V, Forge, group, sweep, pi, type Library, type P } from './kit.ts'
import { dimensions, type Armory } from './armory.ts'
const smooth = T.MathUtils.smoothstep
function joint(parent: T.Object3D, ...p: P) {
  const bone = new T.Bone()
  bone.position.set(...p)
  parent.add(bone)
  return bone
}
function skin(g: T.BufferGeometry, assign: (x: number, y: number, z: number) => [number, number, number]) {
  const p = g.attributes.position,
    ids = [],
    weights = []
  for (let i = 0; i < p.count; i++) {
    const [a, b, mix] = assign(p.getX(i), p.getY(i), p.getZ(i))
    ids.push(a, b, 0, 0)
    weights.push(1 - mix, mix, 0, 0)
  }
  g.setAttribute('skinIndex', new T.Uint16BufferAttribute(ids, 4))
  g.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
}
function glove(lib: Library, side: number) {
  const f = new Forge(lib, 0.001),
    support = side < 0
  const padding = 0x282b31,
    cloth = 0x272a26,
    rubber = 0x121519
  // Palm origin at the grip. Thumb follows the other side of the stock.
  const k = side
  f.add(
    'cloth',
    cloth,
    sweep(
      [
        [k * 17, -12, 100, 1, 1],
        [k * 17, -12, 94, 29, 29],
        [k * 20, -8, 63, 35, 34],
        [k * 20, -6, 36, 35, 36],
        [k * 24, 0, 10, 29, 37],
        [k * 22, 2, -24, 24, 37],
        [k * 19, 1, -37, 12, 27],
        [k * 20, 0, -42, 1, 1],
      ],
      18,
    ),
    0,
    0,
    0,
    [0, 0, 0],
    116,
    true,
  )
  f.add(
    'rubber',
    rubber,
    sweep(
      [
        [k * 18, -8, 84, 37, 36],
        [k * 18, -8, 77, 39, 38],
        [k * 18, -8, 57, 38, 37],
        [k * 18, -8, 52, 35, 34],
      ],
      18,
    ),
    0,
    0,
    0,
    [0, 0, 0],
    84,
    true,
  )
  for (let i = 0; i < 4; i++) {
    const y = 26 - i * 17
    const reach = i === 0 && !support ? 17 : 0
    const z = -24 - Math.sin(i * 0.95) * 5 - reach
    f.add(
      'cloth',
      padding,
      sweep(
        [
          [k * 36, y, 3, 10],
          [k * 33, y, z + 12, 11],
          [k * 24, y, z - 4, 10],
          [k * 10, y, z - 9, 9.8],
          [-k * 6, y, z - 8, 9],
          [-k * 17, y, z - 3, 8],
          [-k * 21, y, z + 7, 6],
          [-k * 21, y, z + 10, 1],
        ],
        12,
      ),
      0,
      0,
      0,
      [0, 0, 0],
      96,
      true,
    )
    f.add(
      'rubber',
      rubber,
      sweep(
        [
          [k * 43, y, 8, 6, 8],
          [k * 43, y, -4, 9, 10],
          [k * 40, y, -16, 7, 9],
          [k * 37, y, -20, 2],
        ],
        10,
      ),
      0,
      0,
      0,
      [0, 0, 0],
      72,
      true,
    )
    f.rod('poly', 0x74736a, [k * 51, y - 5, -4], [k * 51, y + 5, -4], 1.2, 6)
  }
  f.add(
    'cloth',
    cloth,
    sweep(
      [
        [k * 10, 2, 56, 20],
        [-k * 12, 14, 37, 19],
        [-k * 22, 25, 13, 14],
        [-k * 26, 30, -11, 12],
        [-k * 24, 28, -25, 8],
        [-k * 24, 28, -29, 1],
      ],
      14,
    ),
    0,
    0,
    0,
    [0, 0, 0],
    110,
    true,
  )
  for (let i = 0; i < 4; i++)
    f.rod('rubber', rubber, [k * 50, 22 - i * 13, 14], [k * 48, 17 - i * 12, 43], 3.5, 8)
  f.panel('poly', padding, k * 46, -8, 66, 22, 44, 26, 3)
  f.rod('rubber', rubber, [k * 18, -8, 46], [k * 18, -8, 91], 34, 24)
  if (support) {
    f.panel('rubber', 0x24282a, -48, -3, 65, 14, 44, 27, 4)
    for (let j = 0; j < 6; j++) f.panel('cloth', 0x83856c, -55, -18 + j * 6, 64, 2, 2.1, 17, 0.5)
  }
  const root = new T.Group(),
    base = joint(root, 0, 0, 0.087),
    wrist = joint(base, 0, 0, -0.034)
  const fingers = Array.from({ length: 4 }, (_, i) => joint(wrist, k * 0.03, 0.026 - i * 0.017, -0.065))
  const skeleton = new T.Skeleton([base, wrist, ...fingers])
  const holder = new T.Group()
  f.bake(holder, false)
  for (const m of holder.children)
    if (m instanceof T.Mesh) {
      skin(m.geometry, (_x, y, z) =>
        z < -0.01
          ? [1, 2 + T.MathUtils.clamp(Math.round((0.026 - y) / 0.017), 0, 3), smooth(-z, 0.01, 0.038)]
          : [0, 1, 1 - smooth(z, 0.022, 0.081)],
      )
      const mesh = new T.SkinnedMesh(m.geometry, m.material)
      root.add(mesh)
      root.updateMatrixWorld()
      mesh.bind(skeleton)
      mesh.frustumCulled = false
    }
  const arm = new T.Group(),
    sleeve = new Forge(lib, 0.001)
  const rings: [number, number, number, number, number][] = []
  for (let i = 0; i <= 32; i++) {
    const u = i / 32,
      r = 39 + 32 * u + (Math.sin(i * 1.7) + Math.cos(i * 0.65)) * 3
    rings.push([Math.cos(i * 1.56) * 2, Math.sin(i) * 3, 310 * u, r, r * 0.91])
  }
  sleeve.add('cloth', 0x323933, sweep(rings, 18), 0, 0, 0, [0, 0, 0], 195, true)
  for (let i = 0; i < 3; i++)
    sleeve.rod('rubber', i === 1 ? padding : rubber, [0, 0, i * 12], [0, 0, i * 12 + 12], 46 + i * 2, 22)
  for (let j = 0; j < 2; j++) sleeve.rod('rubber', 0x292c24, [0, 0, 55 + j * 6], [0, 0, 58 + j * 6], 49, 24)
  if (support) {
    // Field watch, bezel, dial, tick indices and hands in wrist space.
    sleeve.rod('rubber', 0x151918, [0, 0, 78], [0, 0, 111], 57, 32)
    sleeve.rod('metal', 0x45484a, [0, 46, 95], [0, 59, 95], 30, 32)
    sleeve.rod('poly', 0x15191a, [0, 58, 95], [0, 60, 95], 25, 32)
    for (let i = 0; i < 12; i++) {
      const a = (i * pi) / 6
      sleeve.panel('poly', 0xe9e8c9, Math.sin(a) * 20, 61, 95 + Math.cos(a) * 20, 2, 1, 5, 0, [0, a, 0])
    }
    sleeve.rod('poly', 0xffffff, [0, 61, 95], [14, 61, 89], 1.5, 6)
    sleeve.rod('paint', 0xf69039, [0, 61, 95], [-6, 61, 84], 1.6, 6)
  }
  sleeve.bake(arm, false)
  return { root, arm, wrist, fingers }
}
export function viewRig(scene: T.Scene, armory: Armory) {
  const rig = group(scene),
    held = group(rig),
    left = glove(armory.lib, -1),
    right = glove(armory.lib, 1)
  rig.add(left.root, right.root)
  scene.add(left.arm, right.arm)
  const muzzle = group(rig),
    eject = group(rig)
  let active = -1,
    lower = 0,
    swap = 1,
    aimed = 0,
    bob = 0,
    landing = 0,
    wasGround = true,
    sy = 0,
    sx = 0,
    oldYaw = 0,
    oldPitch = 0
  const reach = new V()
  function update(
    id: number,
    p: Player,
    at: Body,
    aim: boolean,
    time: number,
    elapsed: number,
    tick: number,
    yaw: number,
    pitch: number,
  ) {
    const dt = Math.min(55, elapsed) / 1000,
      blend = 1 - Math.exp(-dt * 15)
    if (active !== id && active >= 0 && lower < 1) {
      lower = Math.min(1, lower + dt * 14)
      rig.position.y -= dt * 2.6
      rig.rotation.x -= dt * 3.4
      left.arm.position.y -= dt * 2.6
      right.arm.position.y -= dt * 2.6
      if (lower < 1) return
    }
    lower = 0
    if (active !== id) {
      held.clear()
      held.add(armory.get(id, true))
      active = id
      swap = 1
      aimed = 0
    }
    const { pistol, kind, length, support, mag, sight } = dimensions(id)
    const knife = id === 0,
      throwable = kind === 6,
      gun = !knife && !throwable
    const progress = p.load ? 1 - p.load / guns[id].reload : 0
    const tilt = Math.sin(progress * pi)
    const out = smooth(progress, 0.15, 0.39) * (1 - smooth(progress, 0.53, 0.79))
    const grasp = smooth(progress, 0, 0.16) * (1 - smooth(progress, 0.81, 1))
    const bolt =
      !p.bag[p.hand]?.ammo && p.load
        ? 1 - smooth(progress, 0.84, 0.93)
        : smooth(progress, 0.79, 0.9) * (1 - smooth(progress, 0.9, 1))
    const age = p.shot && tick >= p.shot ? (tick - p.shot) / 40 : 5
    const recoil = Math.max(0, 1 - age / 0.13) ** 2
    const strike = age < 0.4 ? Math.sin((age / 0.4) * pi) : 0
    const speed = Math.hypot(at.vx, at.vz)
    bob += dt * (4 + speed * 1.85)
    if (!wasGround && at.ground) landing = 1
    wasGround = at.ground
    landing *= Math.exp(-dt * 10)
    swap = Math.max(0, swap - dt * 3.8)
    aimed += ((aim && gun && p.hp && !p.load ? 1 : 0) - aimed) * blend
    const hip = 1 - aimed
    sy += (T.MathUtils.clamp(oldYaw - yaw, -0.07, 0.07) - sy) * blend
    sx += (T.MathUtils.clamp(pitch - oldPitch, -0.07, 0.07) - sx) * blend
    oldYaw = yaw
    oldPitch = pitch
    const gait = Math.min(1, speed / 5) * (at.ground ? 1 : 0.15)
    const sway = hip * (Math.sin(bob) * gait * 0.009 + sy * 0.24)
    const rise =
      hip *
      (Math.sin(time * 0.0024) * 0.0016 -
        Math.abs(Math.cos(bob)) * 0.008 * gait -
        landing * 0.032 +
        T.MathUtils.clamp(at.vy * 0.004, -0.02, 0.02))
    const x = pistol ? 0.133 : throwable ? 0.153 : 0.169
    rig.position.set(
      hip * x + sway - tilt * 0.043,
      -(0.154 * hip + aimed * sight * 0.001) + rise - 0.22 * swap + 0.064 * tilt + (gun ? 0 : 0.06 * strike),
      (pistol ? -0.408 : knife ? -0.364 : throwable ? -0.39 : -0.322) +
        recoil * 0.036 +
        p.kick * 0.021 -
        tilt * 0.065 -
        (gun ? 0 : 0.16 * strike),
    )
    rig.rotation.set(
      hip * (0.025 + sx - 0.46 * swap - 0.12 * tilt) + recoil * (pistol ? 0.093 : 0.041) + p.kick * 0.038,
      hip * ((knife ? 0.34 : 0.15) + sy - 0.11 * tilt) + (gun ? 0 : 0.68 * strike),
      hip * ((knife ? -0.59 : -0.042) + 0.015 * gait * Math.cos(bob)) - 1.13 * tilt + 0.14 * swap,
      'YXZ',
    )
    const model = held.children[0]
    if (knife) model.rotation.set(0.42, 0.28, 0.63)
    const clip = model.getObjectByName('mag'),
      slide = model.getObjectByName('slide')
    if (clip) {
      clip.position.set(-0.041 * out, kind === 5 ? 0 : -0.146 * out, kind === 5 ? out * 0.1 : out * 0.036)
      clip.rotation.z = -out * 0.23
    }
    if (slide) slide.position.z = (bolt + recoil) * 0.031
    muzzle.position.set(0, 0.032, -length / 1000)
    eject.position.set(0.032, 0.032, -0.06)
    right.root.position.set(0.007, gun ? -0.049 : 0, 0.013)
    right.root.rotation.set(knife ? 1.43 : 0.08, 0, knife ? pi / 2 : 0.09)
    left.root.position.set(
      pistol ? -0.026 : knife ? -0.24 : throwable ? -0.21 : -0.024,
      pistol ? -0.061 : gun ? -0.026 : -0.132,
      gun ? -support / 1000 : 0,
    )
    left.root.position.lerp(
      reach.set(
        -0.016 - 0.04 * out,
        pistol ? -0.113 - out * 0.146 : kind === 5 ? -0.04 : -0.075 - out * 0.146,
        -mag * 0.001 + out * (kind === 5 ? 0.1 : 0.036),
      ),
      grasp,
    )
    left.root.rotation.set(0.16, gun ? -0.29 : -0.7, pistol ? -0.19 : gun ? 0.57 - grasp * 0.46 : 0.75)
    for (const hand of [left, right]) {
      const k = hand === left ? -1 : 1
      hand.wrist.rotation.z = k * (0.08 * tilt + 0.025 * Math.sin(time * 0.004))
      hand.fingers.forEach((bone, i) => {
        bone.rotation.y = k * ((i === 0 ? -0.34 * recoil : 0) + (k < 0 ? 0.28 * Math.sin(grasp * pi) : 0))
      })
      hand.arm.position
        .set(k * 0.019, -0.008, 0.064)
        .applyQuaternion(hand.root.quaternion)
        .add(hand.root.position)
        .applyQuaternion(rig.quaternion)
        .add(rig.position)
      hand.arm.lookAt(k * (gun ? 0.285 : 0.37), -0.382, 0.027)
      hand.arm.rotateZ(k < 0 ? -0.19 : 0)
      hand.arm.scale.z = hand.arm.position.distanceTo(reach.set(k * 0.285, -0.382, 0.027)) / 0.31
    }
  }
  return { update, muzzle, eject }
}
// Weld UV seams for classification only. Below the armpits a connected
// region separates gloves from adjacent belt pouches better than a plane.
const armMasks = new WeakMap<Library, Uint8Array>()
function armMask(lib: Library, g: T.BufferGeometry) {
  const cached = armMasks.get(lib)
  if (cached) return cached
  const pos = g.attributes.position,
    index = g.index
  if (!index) throw Error('Indexed operator mesh required')
  const parent = Array.from({ length: pos.count }, (_, i) => i)
  const find = (i: number): number => {
    if (parent[i] !== i) parent[i] = find(parent[i])
    return parent[i]
  }
  const seen = new Map<string, number>()
  for (let i = 0; i < pos.count; i++) {
    const key = [pos.getX(i), pos.getY(i), pos.getZ(i)].map((x) => Math.round(x * 1000)).join()
    parent[i] = seen.get(key) ?? i
    seen.set(key, parent[i])
  }
  for (let j = 0; j < index.count; j += 3)
    for (let k = 0; k < 3; k++) {
      const a = index.getX(j + k),
        b = index.getX(j + ((k + 1) % 3))
      if (pos.getY(a) <= 1.15 && pos.getY(b) <= 1.15) parent[find(a)] = find(b)
    }
  const mask = new Uint8Array(pos.count)
  for (let i = 0; i < pos.count; i++)
    if (Math.abs(pos.getX(i)) > 0.285 && pos.getY(i) < 1.15) mask[find(i)] = 1
  for (let i = 0; i < pos.count; i++) mask[i] = mask[find(i)]
  armMasks.set(lib, mask)
  return mask
}
export function operator(lib: Library, armory: Armory, team: number) {
  const root = new T.Group(),
    pivot = group(root)
  const src = lib.models.get('operator')?.children[0] as T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>
  const geo = src.geometry.clone().translate(0, 0.952306, 0).scale(0.933, 0.933, 0.933).rotateY(pi)
  const mat = src.material.clone()
  mat.vertexColors = true
  mat.roughness = 0.86
  const mask = armMask(lib, geo),
    colors: number[] = []
  const pelvis = joint(pivot, 0, 0.89, 0),
    spine = joint(pelvis, 0, 0.14, 0),
    head = joint(spine, 0, 0.465, 0)
  const limbs = [-1, 1].map((k) => {
    const upper = joint(spine, k * 0.199, 0.359, 0.066),
      fore = joint(upper, k * 0.105, -0.303, -0.014)
    const thigh = joint(pelvis, k * 0.118, -0.026, 0),
      calf = joint(thigh, k * 0.031, -0.384, 0)
    return { upper, fore, thigh, calf, k }
  })
  const bones = [pelvis, spine, head, ...limbs.flatMap((l) => [l.upper, l.fore, l.thigh, l.calf])]
  skin(geo, (x, y, z) => {
    const w = Math.abs(x),
      i = x < 0 ? 3 : 7
    const arm = y <= 1.15 ? !!mask[colors.length / 3] : w > 0.174 && y < 1.47
    const accent = team ? new T.Color(0xf4784b) : new T.Color(0x65b7ec)
    const tint = team ? new T.Color(0xffdfbe) : new T.Color(0xc9e0f2)
    const patch = (arm && y > 1.22 && y < 1.308) || (y > 1.52 && y < 1.55 && z > 0.05)
    colors.push(
      ...(patch ? accent.multiplyScalar(7) : tint.multiplyScalar(y < 0.235 ? 0.43 : 1.58)).toArray(),
    )
    if (arm)
      return y > 1.15
        ? [i, 1, 1 - smooth(w, 0.174, 0.255) * (1 - smooth(y, 1.29, 1.463))]
        : [i + 1, i, smooth(y, 1.02, 1.165)]
    if (y > 1.3) return [1, 2, smooth(y, 1.43, 1.545)]
    if (y > 0.82) return [0, 1, smooth(y, 0.86, 1.08)]
    if (y > 0.59) return [i + 2, 0, smooth(y, 0.713, 0.866)]
    return [i + 3, i + 2, smooth(y, 0.405, 0.56)]
  })
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const mesh = new T.SkinnedMesh(geo, mat)
  const contact = new T.Mesh(new T.PlaneGeometry(0.87, 0.59), lib.mat('contact'))
  contact.rotation.x = -pi / 2
  contact.position.y = 0.018
  root.add(contact)
  mesh.castShadow = mesh.receiveShadow = true
  pivot.add(mesh)
  pivot.updateMatrixWorld(true)
  mesh.bind(new T.Skeleton(bones))
  const visor = new Forge(lib)
  for (const k of [-1, 1]) {
    visor.panel('rubber', 0x212423, k * 0.046, 0.123, -0.102, 0.108, 0.067, 0.045, 0.011, [0, -k * 0.22, 0])
    visor.panel('window', 0x4c3d2b, k * 0.046, 0.124, -0.12, 0.092, 0.047, 0.023, 0.008, [0, -k * 0.22, 0])
  }
  visor.bake(head)
  const webbing = new Forge(lib)
  for (const x of [-0.092, 0, 0.092]) {
    webbing.panel('cloth', 0x363830, x, 0.1, -0.168, 0.087, 0.166, 0.082, 0.011)
    webbing.panel('rubber', 0x29302c, x, 0.132, -0.208, 0.08, 0.048, 0.018, 0.004)
    webbing.panel('poly', 0x686152, x, 0.119, -0.219, 0.031, 0.019, 0.01, 0.002)
  }
  webbing.bake(spine)
  for (const { calf } of limbs) {
    const pad = new Forge(lib)
    pad.panel('rubber', 0x343932, 0, -0.015, -0.023, 0.125, 0.155, 0.076, 0.021)
    pad.panel('poly', 0x454942, 0, -0.019, -0.05, 0.107, 0.118, 0.049, 0.015)
    pad.bake(calf)
  }
  const gun = group(spine, 0.077, 0.308, -0.285)
  const tip = group(spine)
  let equipped = -1,
    phase = 0,
    crouch = 0,
    stance = 0
  const temp = new V(),
    q = new T.Quaternion()
  const update = (p: Player, dt: number) => {
    const id = p.bag[p.hand]?.gun ?? 0
    const { pistol, length, support, kind } = dimensions(id)
    if (id !== equipped) {
      gun.clear()
      gun.add(armory.get(id))
      equipped = id
      stance = 1
    }
    stance = Math.max(0, stance - dt * 4)
    const speed = Math.hypot(p.vx, p.vz)
    phase += dt * (2 + speed * 1.7)
    crouch += (Number(p.crouch) - crouch) * (1 - Math.exp(-dt * 20))
    const fall = p.hp ? 0 : smooth(2.5 - p.dead, 0, 0.55)
    contact.visible = p.ground
    pivot.rotation.x = fall * 1.53
    pivot.position.y = 0.185 * fall ** 3
    pivot.rotation.z = fall * 0.19
    const step = p.ground ? Math.min(1, speed / 5) : 0
    pelvis.position.y = 0.89 - 0.588 * crouch + 0.031 * step * Math.abs(Math.sin(phase))
    spine.rotation.x =
      T.MathUtils.clamp(p.pitch * 0.48, -0.53, 0.49) - 0.14 * crouch - 0.32 * Math.sin(pi * fall)
    head.rotation.x = p.pitch * 0.32 - 0.38 * fall
    const reload = p.hp && p.load ? Math.sin((pi * p.load) / guns[id].reload) : 0
    gun.rotation.set(
      p.pitch * 0.49 + p.kick * 0.14 - 0.64 * reload - 0.91 * stance - 0.5 * fall,
      0.41 * fall,
      -0.7 * reload - 0.76 * fall,
    )
    gun.position.set(0.077, 0.31 + (p.aim ? 0.076 : 0), pistol ? -0.47 : -0.297)
    tip.position
      .set(0, 0.032, -length / 1000)
      .applyQuaternion(gun.quaternion)
      .add(gun.position)
    for (const { upper, fore, thigh, calf, k } of limbs) {
      const walk = k * Math.sin(phase) * step * (1 - 0.75 * crouch)
      thigh.rotation.x =
        1.47 * crouch + walk * 0.58 + fall * (k < 0 ? 0.54 : 0.22) + (p.ground ? 0 : k > 0 ? 0.71 : 0.2)
      calf.rotation.x =
        -2.52 * crouch - fall * (k < 0 ? 0.89 : 0.39) - Math.max(0, -walk) * 0.67 - (p.ground ? 0 : 0.8)
      // Solve each elbow in spine space with a side-dependent pole.
      const target = temp
        .set(
          k * 0.024,
          -0.015 - (k < 0 ? reload * 0.105 : 0),
          k > 0 || !id || kind === 6 ? 0 : -support * 0.00091 * (1 - 0.7 * reload),
        )
        .applyQuaternion(gun.quaternion)
        .add(gun.position)
      const dir = target.clone().sub(upper.position)
      const span = Math.min(0.657, dir.length())
      dir.normalize()
      const pole = new V(k * 0.53, -1, 0.1)
      pole.addScaledVector(dir, -dir.dot(pole)).normalize()
      const along = (0.321 ** 2 - 0.35 ** 2 + span ** 2) / (2 * Math.max(0.1, span))
      const elbow = dir
        .multiplyScalar(along)
        .addScaledVector(pole, Math.sqrt(Math.max(0, 0.321 ** 2 - along ** 2)))
      upper.quaternion.setFromUnitVectors(fore.position.clone().normalize(), elbow.clone().normalize())
      fore.quaternion
        .setFromUnitVectors(
          new V(k * 0.009, -0.292, -0.15).normalize(),
          target.sub(upper.position).sub(elbow).normalize(),
        )
        .premultiply(q.copy(upper.quaternion).invert())
    }
  }
  return {
    root,
    update,
    tip,
    dispose() {
      gun.clear()
      root.traverse((o) => {
        if (o instanceof T.Mesh) o.geometry.dispose()
      })
      mat.dispose()
      mesh.skeleton.dispose()
      root.removeFromParent()
    },
  }
}
