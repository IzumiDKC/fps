import * as T from 'three'
import { level } from '../../../packages/game-config/maps.ts'
import type { State, Player, Vec } from '../../../packages/shared/types.ts'
import { smokeVolume } from './smoke.ts'
import { prefs } from '../session.ts'
import { V, pi, canvasMap, Forge, group } from './kit.ts'
import type { Armory } from './armory.ts'
export function effects(world: T.Scene, hands: T.Scene, armory: Armory, map: number) {
  const blocks = level(map)
  const haze = canvasMap(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 2, 64, 64, 63)
    g.addColorStop(0, '#fffffff0')
    g.addColorStop(0.45, '#ffffff72')
    g.addColorStop(1, '#ffffff00')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
    c.globalCompositeOperation = 'source-atop'
    for (let i = 0; i < 1200; i++) {
      c.fillStyle = 'rgba(108,97,82,.065)'
      c.beginPath()
      c.arc(Math.random() * 128, Math.random() * 128, Math.random() * 9, 0, 2 * pi)
      c.fill()
    }
  })
  const star = canvasMap(256, 256, (c) => {
    c.translate(128, 128)
    c.filter = 'blur(5px)'
    for (let i = 0; i < 23; i++) {
      c.rotate(2.399)
      const gradient = c.createLinearGradient(0, 0, 120, 0)
      gradient.addColorStop(0, '#fffed0')
      gradient.addColorStop(0.32, '#ffa52eae')
      gradient.addColorStop(1, '#ff731000')
      c.fillStyle = gradient
      c.beginPath()
      c.moveTo(0, -18)
      c.lineTo(i % 4 ? 26 + Math.random() * 19 : 109, 0)
      c.lineTo(0, 18)
      c.fill()
    }
  })
  const poolSize = [8, 22, 42][prefs.particles] ?? 22
  function particles(parent: T.Object3D) {
    let cursor = 0
    const list = Array.from({ length: poolSize }, () => {
      const o = new T.Sprite(new T.SpriteMaterial({ map: haze, transparent: true, depthWrite: false }))
      o.visible = false
      parent.add(o)
      return { o, v: new V(), life: 0, total: 0, size: 0, alpha: 1 }
    })
    const spawn = (
      position: Vec,
      flash: boolean,
      size: number,
      color: number,
      duration: number,
      velocity: T.Vector3,
      alpha = 0.65,
    ) => {
      const p = list[cursor++ % list.length]
      p.o.visible = true
      p.o.position.copy(position)
      p.v.copy(velocity)
      p.o.material.map = flash ? star : haze
      p.o.material.color.setHex(color)
      p.o.material.blending = flash ? T.AdditiveBlending : T.NormalBlending
      p.o.material.rotation = Math.random() * 2 * pi
      p.life = p.total = duration
      p.alpha = alpha
      p.size = size
    }
    const update = (dt: number) => {
      for (const p of list)
        if (p.o.visible) {
          p.life -= dt
          p.o.visible = p.life > 0
          const t = Math.max(0, p.life / p.total)
          p.o.position.addScaledVector(p.v, dt)
          p.o.scale.setScalar(p.size * (1.25 - 0.55 * t))
          p.o.material.opacity = p.alpha * Math.sqrt(t)
        }
    }
    return { spawn, update }
  }
  const local = particles(hands),
    distant = particles(world)
  const shell = new Forge(armory.lib)
  shell.rod('alloy', 0xdfa954, [0, 0, 0], [0, 0.032, 0], 0.005)
  shell.rod('alloy', 0x805331, [0, 0, 0], [0, 0.004, 0], 0.006)
  const brass = new T.Group()
  shell.bake(brass, false)
  const shells = Array.from({ length: 9 }, () => {
    const s = brass.clone()
    s.visible = false
    hands.add(s)
    return { s, v: new V() }
  })
  const light = new T.PointLight(0xff9c41, 0, 1.1)
  hands.add(light)
  let casings = 0,
    stamp = 0,
    smokeCount = 0
  const seen = new Map<string, number>(),
    shots = new Map<string, number>(),
    equipped = new Map<string, number>()
  const marks = Array.from({ length: 28 }, () => {
    const m = new T.Mesh(
      new T.PlaneGeometry(0.126, 0.126),
      new T.MeshStandardMaterial({
        map: haze,
        color: 0x14100c,
        transparent: true,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        depthWrite: false,
      }),
    )
    m.visible = false
    world.add(m)
    return m
  })
  const clouds = Array.from({ length: 8 }, () => {
    const o = smokeVolume()
    o.visible = false
    world.add(o)
    return o
  })
  const planted = group(world),
    pack = new Forge(armory.lib)
  pack.panel('poly', 0x65633d, 0, 0, 0, 0.39, 0.29, 0.26, 0.034)
  for (const k of [-1, 1]) pack.panel('rubber', 0x262920, 0.113 * k, 0, 0, 0.057, 0.298, 0.269, 0.01)
  pack.panel('light', 0xee431f, 0, 0.15, 0, 0.069, 0.023, 0.044, 0.007)
  pack.bake(planted)
  const pickups: { model: T.Group; id: number }[] = []
  function impact(pos: Vec) {
    const m = marks[stamp++ % marks.length]
    let axis = new V(0, 1, 0),
      min = Math.abs(pos.y),
      metal = false
    for (const b of blocks) {
      if (
        Math.abs(pos.x - b.x) > b.w / 2 + 0.1 ||
        Math.abs(pos.y - b.y) > b.h / 2 + 0.1 ||
        Math.abs(pos.z - b.z) > b.d / 2 + 0.1
      )
        continue
      for (const k of ['x', 'y', 'z'] as const) {
        const d = pos[k] - b[k],
          gap = Math.abs(Math.abs(d) - (k === 'x' ? b.w : k === 'y' ? b.h : b.d) / 2)
        if (gap < min) {
          axis = new V()
          axis[k] = Math.sign(d)
          min = gap
          metal = b.mat === 'steel'
        }
      }
    }
    m.visible = min < 0.07
    m.position.copy(pos).addScaledVector(axis, 0.006)
    m.quaternion.setFromUnitVectors(new V(0, 0, 1), axis)
    distant.spawn(pos, false, 0.57, 0xcac1a7, 0.36, axis.clone().multiplyScalar(0.61))
    if (metal && prefs.particles)
      for (let i = 0; i < 5; i++)
        distant.spawn(
          pos,
          true,
          0.13,
          0xffcf85,
          0.18,
          new V(Math.random() - 0.5, Math.random(), Math.random() - 0.5).multiplyScalar(2).add(axis),
        )
  }
  const point = new V()
  function update(
    s: State,
    p: Player,
    muzzle: T.Object3D,
    eject: T.Object3D,
    others: Map<string, { tip: T.Object3D }>,
    dt: number,
  ) {
    light.intensity *= Math.exp(-dt * 56)
    for (const a of s.players) {
      const id = a.bag[a.hand]?.gun ?? 0
      if (
        (equipped.get(a.id) ?? id) < 15 &&
        a.shot &&
        a.shot !== shots.get(a.id) &&
        s.tick - a.shot < 5 &&
        id > 0 &&
        id < 15
      ) {
        const mine = a === p,
          tip = mine ? muzzle : others.get(a.id)?.tip
        if (tip) {
          tip.getWorldPosition(point)
          const pool = mine ? local : distant
          pool.spawn(point, true, 0.29, 0xffcb79, 0.071, new V(), 1)
          if (prefs.particles) pool.spawn(point, false, 0.19, 0xe6dcce, 0.39, new V(0, 0.22, -0.16), 0.34)
          if (mine) {
            light.position.copy(point)
            light.intensity = 0.29
            if (prefs.particles) {
              const { s, v } = shells[casings++ % shells.length]
              s.visible = true
              eject.getWorldPosition(s.position)
              v.set(0.87, 1.15 + Math.random() * 0.22, 0.18)
            }
          }
        }
      }
      shots.set(a.id, a.shot)
      equipped.set(a.id, id)
    }
    for (const { s, v } of shells)
      if (s.visible) {
        v.y -= dt * 8
        s.position.addScaledVector(v, dt)
        s.rotation.z += dt * 23
        s.rotation.y += dt * 19
        if (s.position.y < -0.48) s.visible = false
      }
    smokeCount = 0
    let count = 0
    function pickup(id: number, at: Vec, toss: boolean) {
      let item = pickups[count]
      if (!item || item.id !== id) {
        item?.model.removeFromParent()
        item = { model: armory.get(id), id }
        world.add(item.model)
        pickups[count] = item
      }
      const m = item.model
      m.visible = true
      m.position.copy(at)
      if (!toss) m.position.y = Math.max(0.08, at.y - 0.12)
      if (toss) m.rotation.set(s.tick * 0.17, s.tick * 0.11, 0)
      else {
        m.rotation.set(0, 0.92, pi * 0.5)
      }
      count++
    }
    for (const d of s.drops) pickup(d.gun, d, false)
    for (const o of s.objects) {
      if (o.kind === -2) pickup(15, o, true)
      else if (o.kind === 16) {
        const cloud = clouds[smokeCount++]
        if (cloud) {
          cloud.visible = true
          cloud.position.copy(o)
          cloud.material.uniforms.age.value = 9 - o.life
          cloud.material.side =
            point.set(p.x, p.y + (p.crouch ? 1 : 1.62), p.z).distanceTo(cloud.position) < 4.34
              ? T.BackSide
              : T.FrontSide
        }
      } else {
        const key = [o.kind, o.x, o.y, o.z].join(',')
        if (!seen.has(key)) {
          if (o.kind === -1) impact(o)
          if (o.kind === 15 || o.kind === 17) {
            distant.spawn(o, true, 4.6, o.kind === 17 ? 0xffffff : 0xff9f38, 0.34, new V(), 1)
            if (o.kind === 15)
              for (let i = 0; i < 12; i++) {
                const v = new V(Math.random() - 0.5, Math.random(), Math.random() - 0.5).multiplyScalar(3.4)
                distant.spawn(o, false, 2.5, 0x534d46, 0.97, v, 0.39)
                distant.spawn(o, true, 1.59, 0xff832b, 0.35, v, 1)
              }
          }
        }
        seen.set(key, s.tick)
      }
    }
    for (let i = count; i < pickups.length; i++) pickups[i].model.visible = false
    for (let i = smokeCount; i < clouds.length; i++) clouds[i].visible = false
    for (const [k, t] of seen) if (t > s.tick || s.tick - t > 26) seen.delete(k)
    planted.visible = !!s.planted
    if (s.planted) planted.position.set(s.planted.x, 0.16, s.planted.z)
    local.update(dt)
    distant.update(dt)
  }
  return update
}
