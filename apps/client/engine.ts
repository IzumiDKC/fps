import * as T from 'three'
import { level } from '../../packages/game-config/maps.ts'
import { DT, guns } from '../../packages/game-config/index.ts'
import { Physics, initialized } from '../../packages/simulation/physics.ts'
import { neutral, eye, distance, type State, type Input, type Body } from '../../packages/shared/types.ts'
import { part, dispose, soldier, weapon, environment } from './art.ts'
import { prefs, session, action } from './session.ts'
import { Sound } from './audio.ts'

export async function play(
  canvas: HTMLCanvasElement,
  initial: State,
  signal: AbortSignal,
  menu: (page: string) => void,
) {
  await initialized
  if (signal.aborted) return
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: prefs.quality,
    powerPreference: 'high-performance',
  })
  const world = new T.Scene(),
    cam = new T.PerspectiveCamera(prefs.fov, 1, 0.045, 125)
  const hands = new T.Scene(),
    view = new T.PerspectiveCamera(64, 1, 0.015, 4)
  const rig = new T.Group(),
    held = new T.Group()
  hands.add(new T.HemisphereLight(0xfff9ee, 0x8697aa, 1.8), rig)
  const sun = new T.DirectionalLight(0xfff1cf, 2.5)
  sun.position.set(-3, 5, 0)
  hands.add(sun)
  rig.add(held)
  const sound = new Sound()
  const phys = new Physics(level(initial.map))
  const people = new Map<string, ReturnType<typeof soldier>>()
  const effects: T.Mesh[] = []
  let frame = 0
  signal.addEventListener(
    'abort',
    () => {
      cancelAnimationFrame(frame)
      sound.dispose()
      phys.dispose()
      dispose(world)
      dispose(hands)
      renderer.dispose()
      renderer.forceContextLoss()
      if (document.pointerLockElement === canvas) document.exitPointerLock()
    },
    { once: true },
  )
  renderer.autoClear = false
  renderer.shadowMap.enabled = prefs.quality
  renderer.shadowMap.type = T.BasicShadowMap
  renderer.shadowMap.autoUpdate = false
  let shadowAt = -100
  environment(world, initial.map, initial.mode === 3, prefs.quality)
  for (const side of [-1, 1]) {
    const x = side * 0.12,
      z = side === 1 ? 0.08 : -0.24
    part(rig, '#354347', x, -0.213, z + 0.115, 0.116, 0.13, 0.37, 2).rotation.x = 1.07
    part(rig, '#182125', side * 0.067, -0.108, z, 0.134, 0.146, 0.189, 1)
  }
  const flash = part(rig, '#ffb439', 0, 0.018, -0.625, 0.18, 0.16, 0.24, 1)
  flash.material.emissive.set('#ff8418')
  const keys = new Set<string>()
  let yaw = 0,
    pitch = 0,
    shoot = false,
    aim = false,
    slot = -1,
    locked = false,
    clicked = false
  let previous: State | undefined,
    body: Body | undefined,
    queue: Input[] = [],
    lastRound = -1
  const reset = () => {
    keys.clear()
    aim = false
    shoot = false
    clicked = false
    slot = -1
  }
  const listen = { signal }
  const lock = () => {
    sound.start()
    canvas.requestPointerLock()?.catch(() => session.warn('Cho phép trình duyệt khóa chuột rồi thử lại'))
  }
  canvas.addEventListener(
    'click',
    () => {
      if (!locked) lock()
    },
    listen,
  )
  document.addEventListener(
    'pointerlockchange',
    () => {
      locked = document.pointerLockElement === canvas
      reset()
      if (!locked) menu('pause')
      else menu('')
    },
    listen,
  )
  window.addEventListener('blur', reset, listen)
  document.addEventListener('visibilitychange', reset, listen)
  window.addEventListener(
    'keydown',
    (e) => {
      if (!locked || e.repeat) return
      keys.add(e.code)
      if (e.code === 'KeyG') action('drop')
      if (e.code === 'KeyF') action('pickup')
      if (e.code === prefs.shop) {
        menu('shop')
        document.exitPointerLock()
      }
      if (e.code === 'Tab') {
        e.preventDefault()
        menu('score')
      }
      if (e.code.startsWith('Digit')) slot = [-1, 2, 1, 0, 3][Number(e.code.slice(-1))] ?? -1
    },
    listen,
  )
  window.addEventListener(
    'keyup',
    (e) => {
      keys.delete(e.code)
      if (e.code === 'Tab' && locked) menu('')
    },
    listen,
  )
  document.addEventListener(
    'mousemove',
    (e) => {
      if (!locked) return
      const speed = prefs.sensitivity * (aim ? 0.00085 : 0.002)
      yaw -= e.movementX * speed
      pitch = T.MathUtils.clamp(pitch - e.movementY * speed, -1.55, 1.55)
    },
    listen,
  )
  document.addEventListener(
    'mousedown',
    (e) => {
      if (locked) {
        if (e.button === 0) clicked = shoot = true
        if (e.button === 2) aim = true
      }
    },
    listen,
  )
  document.addEventListener(
    'mouseup',
    (e) => {
      if (!e.button) shoot = false
      if (e.button === 2) aim = false
    },
    listen,
  )
  canvas.addEventListener('contextmenu', (e) => e.preventDefault(), listen)
  function resize() {
    renderer.setPixelRatio((Math.min(2, devicePixelRatio) * prefs.scale) / 100)
    renderer.setSize(innerWidth, innerHeight, false)
    view.aspect = cam.aspect = innerWidth / innerHeight
    view.updateProjectionMatrix()
  }
  resize()
  window.addEventListener('resize', resize, listen)
  let last = performance.now(),
    acc = 0,
    lastDraw = 0,
    count = 0,
    start = last,
    gun = -1,
    swap = 0
  function run(now: number) {
    if (signal.aborted) return
    frame = requestAnimationFrame(run)
    const s = session.state,
      me = s?.players.find((p) => p.id === session.id)
    if (!s || !me || s.phase !== 'play') return
    const dt = Math.min(0.15, (now - last) / 1000)
    last = now
    acc += dt
    const watching = me.hp ? me : (s.players.find((p) => p.hp && (s.mode !== 3 || p.team === me.team)) ?? me)
    const current = watching.bag[watching.hand]?.gun ?? 0
    const speed = guns[current].speed
    const frozen = s.mode === 3 && s.time > 90
    if (previous !== s) {
      const old = previous?.players.find((p) => p.id === me.id)
      if (lastRound !== s.round || (!old?.hp && me.hp)) {
        yaw = me.yaw
        pitch = me.pitch
        queue = []
        lastRound = s.round
        if (old) sound.play(me, me, 770, 0.25, 0.13, true)
      }
      body = { ...me }
      queue = queue.filter((i) => i.seq > me.ack)
      if (me.hp && !frozen) for (const i of queue) phys.move(body, i, speed)
      for (const p of s.players) {
        const before = previous?.players.find((t) => t.id === p.id)
        if (p.shot > 0 && p.shot !== before?.shot)
          sound.play(me, p, 1340 + 120 * (p.bag[p.hand]?.gun ?? 0), 0.35, 1.55)
        if (p.load && !before?.load) sound.play(me, p, 3950, 0.37, 0.42)
        if (
          p.hp &&
          p.ground &&
          Math.hypot(p.vx, p.vz) > 1.7 &&
          Math.floor(s.tick / 13) !== Math.floor((previous?.tick ?? 0) / 13)
        )
          sound.play(me, p, s.map === 1 ? 1800 : 580, 0.15, 0.45)
      }
      if (me.hit > 0 && me.hit !== old?.hit) sound.play(me, me, 1100, 0.083, 0.13, true)
      for (const o of s.objects) if (o.life > 0.35 && o.kind === 15) sound.play(me, o, 500, 0.9, 3)
      previous = s
    }
    while (acc >= DT) {
      acc -= DT
      const down = (code: string) => Number(keys.has(code))
      const i = {
        ...neutral(),
        seq: ++session.seq,
        yaw,
        pitch,
        walk: keys.has('ShiftLeft'),
        jump: keys.has(prefs.jump),
        crouch: keys.has('ControlLeft') || keys.has('KeyC'),
        use: keys.has(prefs.use),
        reload: keys.has(prefs.reload),
        shoot: shoot || clicked,
        aim,
        x: down('KeyD') - down('KeyA'),
        z: down('KeyW') - down('KeyS'),
        slot,
      }
      clicked = false
      slot = -1
      session.send({ type: 'input', ...i })
      if (me.hp && body && !frozen) {
        phys.move(body, i, speed)
        queue.push(i)
        if (queue.length > 12) queue.shift()
      }
    }
    // Leave fixed input cadence intact while menus or unfocused views are idle.
    const renderLimit = locked ? prefs.fps : Math.min(24, prefs.fps)
    if (!body || now - lastDraw < 1000 / renderLimit - 0.8) return
    if (lastDraw > 0 && canvas.hasAttribute('data-measure'))
      canvas.dispatchEvent(new CustomEvent('render-time', { detail: now - lastDraw }))
    const elapsed = now - lastDraw
    lastDraw = now
    const a = 1 - Math.exp(-elapsed * 0.024)
    const at = me.hp ? body : watching
    cam.position.set(at.x, eye(at), at.z)
    cam.rotation.set(
      (me.hp ? pitch : watching.pitch) + watching.kick * 0.022,
      me.hp ? yaw : watching.yaw,
      0,
      'YXZ',
    )
    cam.fov = aim ? (guns[current].kind === 4 ? 23 : prefs.fov * 0.76) : prefs.fov
    cam.updateProjectionMatrix()
    for (const [id, m] of people)
      if (!s.players.some((p) => p.id === id)) {
        dispose(m.root)
        people.delete(id)
      }
    for (const p of s.players) {
      if (p === watching) {
        const m = people.get(p.id)
        if (m) m.root.visible = false
        continue
      }
      let m = people.get(p.id)
      if (!m) {
        m = soldier(p.team)
        people.set(p.id, m)
        world.add(m.root)
        m.root.position.set(p.x, p.y, p.z)
      }
      m.root.visible = !!p.hp || p.dead > 1.5
      m.root.position.lerp(new T.Vector3(p.x, p.y, p.z), distance(p, m.root.position) > 3 ? 1 : a)
      m.root.rotation.set(0, p.yaw, p.hp ? 0 : Math.min(1.54, (2.5 - p.dead) * 4), 'YXZ')
      m.root.scale.y = p.crouch ? 0.68 : 1
      m.legs.forEach((leg, k) => {
        leg.rotation.x =
          (k ? 1 : -1) * (p.ground ? Math.sin(now * 0.014) * Math.hypot(p.vx, p.vz) * 0.093 : 0.51)
      })
      const g = p.bag[p.hand]?.gun ?? 0
      if (m.gun !== g) {
        for (const o of [...m.hand.children]) dispose(o)
        m.hand.add(weapon(g))
        m.gun = g
      }
      m.hand.rotation.x = p.pitch + (p.load ? -0.63 : 0) + p.kick * 0.15
    }
    const items = [...s.objects, ...s.drops.map((d) => ({ ...d, kind: -3, life: 1 }))]
    if (s.planted) items.push({ ...s.planted, y: 0.18, kind: -4, life: 1 })
    for (let j = 0; j < Math.max(effects.length, items.length); j++) {
      const o = items[j]
      const mesh = effects[j] ?? part(world, 'white', 0, 0, 0, 1, 1, 1, 1)
      effects[j] = mesh
      mesh.visible = !!o
      if (!o) continue
      const size =
        o.kind === 16
          ? 7
          : o.kind === 15
            ? o.life * 7
            : o.kind === -1
              ? 0.084
              : o.kind === -3 || o.kind === -4
                ? 0.44
                : 0.18
      mesh.scale.setScalar(size)
      mesh.position.set(o.x, o.y, o.z)
      const mat = mesh.material as T.MeshStandardMaterial
      mat.side = T.DoubleSide
      mat.color.set(
        o.kind === 16
          ? '#8b908c'
          : o.kind === -1
            ? '#282b2c'
            : o.kind === -2
              ? '#465535'
              : o.kind === -3
                ? '#ffe82d'
                : '#ff4c17',
      )
    }
    if (current !== gun) {
      for (const mesh of [...held.children]) dispose(mesh)
      held.add(weapon(current))
      gun = current
      swap = 1
      sound.play(me, me, 2980, 0.16, 0.43)
    }
    swap = Math.max(0, swap - elapsed * 0.005)
    const bob = Math.sin(now * 0.012) * Math.hypot(at.vx, at.vz) * 0.0025
    rig.position.set(
      (aim ? 0.013 : 0.207) + bob,
      -0.203 - Math.abs(bob) - swap * 0.21 - Math.sin(watching.load * 3) * 0.068,
      -0.44 + watching.kick * 0.047,
    )
    rig.rotation.set(
      0.04 + watching.kick * 0.22 - swap * 0.5,
      0.087 + at.vx * 0.003,
      watching.load ? -0.69 : 0,
    )
    flash.visible = s.tick - watching.shot < 3 && gun > 0 && gun < 15
    renderer.clear()
    if (now - shadowAt >= 65) {
      renderer.shadowMap.needsUpdate = true
      shadowAt = now
    }
    renderer.render(world, cam)
    const { calls, triangles } = renderer.info.render
    renderer.clearDepth()
    const hasHands = !aim || guns[current].kind !== 4
    if (hasHands) renderer.render(hands, view)
    count++
    if (now - start > 500) {
      canvas.dataset.fps = String(Math.round((count * 1000) / (now - start)))
      canvas.dataset.draw = String(calls + (hasHands ? renderer.info.render.calls : 0))
      canvas.dataset.triangles = String(triangles + (hasHands ? renderer.info.render.triangles : 0))
      count = 0
      start = now
    }
    canvas.dataset.tick = String(s.tick)
    canvas.dataset.pos = at.z.toFixed(3)
  }
  frame = requestAnimationFrame(run)
}
