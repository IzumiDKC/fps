import R from '@dimforge/rapier3d-compat'
import type { Body, Input } from '../shared/types.ts'
import { DT } from '../game-config/index.ts'
import { blocked, type Block } from '../game-config/maps.ts'
export const initialized = R.init()
export class Physics {
  world = new R.World({ x: 0, y: -24, z: 0 })
  ctrl = this.world.createCharacterController(0.012)
  shape = this.world.createCollider(R.ColliderDesc.capsule(0.58, 0.31))
  blocks: Block[]
  constructor(blocks: Block[]) {
    this.blocks = blocks
    this.world.timestep = DT
    this.world.createCollider(R.ColliderDesc.cuboid(21, 0.5, 21).setTranslation(0, -0.5, 0))
    for (const b of blocks)
      this.world.createCollider(
        R.ColliderDesc.cuboid(b.w / 2, b.h / 2, b.d / 2).setTranslation(b.x, b.y, b.z),
      )
    this.ctrl.enableAutostep(0.32, 0.18, false)
    this.ctrl.enableSnapToGround(0.24)
    this.ctrl.setMaxSlopeClimbAngle(0.78)
    this.ctrl.setMinSlopeSlideAngle(0.82)
    this.world.step()
  }
  move(p: Body, i: Input, speed: number) {
    p.yaw = i.yaw
    p.pitch = i.pitch
    p.crouch =
      i.crouch ||
      (p.crouch &&
        this.blocks.some(
          (b) => blocked(p, b, 0.32) && b.y - b.h / 2 < p.y + 1.8 && b.y + b.h / 2 > p.y + 0.1,
        ))
    const scale =
      (5.6 * speed * (p.crouch ? 0.41 : i.walk || i.aim ? 0.57 : 1)) / Math.max(1, Math.hypot(i.x, i.z))
    const a = p.ground ? 0.28 : 0.047
    const sin = Math.sin(i.yaw),
      cos = Math.cos(i.yaw)
    p.vx += ((cos * i.x - sin * i.z) * scale - p.vx) * a
    p.vz += ((-sin * i.x - cos * i.z) * scale - p.vz) * a
    if (p.ground && i.jump && !p.crouch) p.vy = 7
    p.vy = Math.max(-45, p.vy - 23 * DT)
    const half = p.crouch ? 0.59 : 0.89
    this.shape.setShape(new R.Capsule(half - 0.31, 0.31))
    this.shape.setTranslation({ x: p.x, y: p.y + half, z: p.z })
    this.ctrl.computeColliderMovement(this.shape, { x: p.vx * DT, y: p.vy * DT, z: p.vz * DT })
    const v = this.ctrl.computedMovement()
    p.x += v.x
    p.y += v.y
    p.z += v.z
    p.ground = this.ctrl.computedGrounded()
    const fall = p.ground && p.vy < -12 ? Math.ceil((-12 - p.vy) * 6) : 0
    if (p.ground || (p.vy > 0 && v.y < p.vy * DT - 0.002)) p.vy = 0
    return fall
  }
  dispose() {
    this.world.free()
  }
}
