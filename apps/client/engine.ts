import * as T from 'three'
import { level } from '../../packages/game-config/maps.ts'
import { DT, guns } from '../../packages/game-config/index.ts'
import { Physics, initialized } from '../../packages/simulation/physics.ts'
import { neutral, eye, distance, type State, type Input, type Body } from '../../packages/shared/types.ts'
import { loadRenderer, geometryBytes } from './art.ts'
import { environment } from './visual/world.ts'
import { operator, viewRig } from './visual/pose.ts'
import { Armory } from './visual/armory.ts'
import { effects } from './visual/effects.ts'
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
  const graphics = await loadRenderer(canvas, initial.map, signal)
  if (!graphics) return
  const { lib, renderer } = graphics
  const world = new T.Scene(),
    cam = new T.PerspectiveCamera(prefs.fov, 1, 0.045, prefs.range)
  const hands = new T.Scene(),
    view = new T.PerspectiveCamera(64, 1, 0.015, 4)
  const sound = new Sound()
  const phys = new Physics(level(initial.map))
  const people = new Map<string, ReturnType<typeof operator>>()

  let frame = 0
  signal.addEventListener(
    'abort',
    () => {
      cancelAnimationFrame(frame)
      sound.dispose()
      phys.dispose()
      lib.dispose(world, hands)
      renderer.dispose()
      renderer.forceContextLoss()
      if (document.pointerLockElement === canvas) document.exitPointerLock()
    },
    { once: true },
  )
  let shadowAt = -100
  environment(world, hands, lib, initial.map, initial.mode === 3)
  const armory = new Armory(lib),
    rig = viewRig(hands, armory),
    fx = effects(world, hands, armory, initial.map)
  renderer.compile(world, cam)
  renderer.compile(hands, view)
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
    gun = -1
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
    const viewingAim = me.hp ? aim : watching.aim
    cam.fov = viewingAim ? (guns[current].kind === 4 ? 23 : prefs.fov * 0.76) : prefs.fov
    cam.updateProjectionMatrix()
    for (const [id, m] of people)
      if (!s.players.some((p) => p.id === id)) {
        m.dispose()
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
        m = operator(lib, armory, p.team)
        people.set(p.id, m)
        world.add(m.root)
        m.root.position.set(p.x, p.y, p.z)
      }
      m.root.visible = !!p.hp || p.dead > 1.5
      m.root.position.lerp(new T.Vector3(p.x, p.y, p.z), distance(p, m.root.position) > 3 ? 1 : a)
      m.root.rotation.y = p.yaw
      m.update(p, Math.min(0.08, elapsed / 1000))
    }
    if (current !== gun) {
      gun = current
      sound.play(me, me, 2980, 0.16, 0.43)
    }
    rig.update(current, watching, at, viewingAim, now, elapsed, s.tick, cam.rotation.y, cam.rotation.x)
    fx(s, watching, rig.muzzle, rig.eject, people, Math.min(0.05, elapsed / 1000))
    renderer.clear()
    if (now - shadowAt >= 65) {
      renderer.shadowMap.needsUpdate = true
      shadowAt = now
    }
    renderer.render(world, cam)
    const { calls, triangles } = renderer.info.render
    renderer.clearDepth()
    const hasHands = !viewingAim || guns[current].kind !== 4
    if (hasHands) renderer.render(hands, view)
    count++
    if (now - start > 500) {
      if (canvas.hasAttribute('data-measure'))
        canvas.dataset.bufferBytes = String(geometryBytes([world, hands]))
      canvas.dataset.textures = String(renderer.info.memory.textures)
      canvas.dataset.geometries = String(renderer.info.memory.geometries)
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
