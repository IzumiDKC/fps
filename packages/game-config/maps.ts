import type { Point, Vec } from '../shared/types.ts'
export type Block = Vec & {
  w: number
  h: number
  d: number
  mat: 'steel' | 'crate' | 'wall' | 'brick' | 'step'
}
export const sites = [
  { x: -12, z: -7 },
  { x: 12, z: -7 },
]
export function level(map: number) {
  const blocks: Block[] = []
  function add(
    x: number,
    z: number,
    w: number,
    d: number,
    h: number,
    mat: Block['mat'] = 'wall',
    bottom = 0,
  ) {
    blocks.push({ x, z, w, d, h, y: h / 2 + bottom, mat })
  }
  for (const s of [-1, 1]) {
    add(s * 20.5, 0, 1, 42, 5)
    add(0, s * 20.5, 40, 1, 5)
    add(s * 5, s * 12, 6, 2, 2.8, map === 2 ? 'brick' : 'steel')
    add(-s * 11, s * 14, 2, 2, 1.5, 'crate')
    if (map === 0) {
      add(s * 12, s * 2, 3, 8, 3, 'steel')
      add(s * 16, -s * 10, 5, 2.5, 2.6, 'steel')
      add(s * 4, -s * 5, 5, 2, 1.5, 'crate')
      add(s * 8, s * 5, 2, 2, 1, 'crate')
      add(s * 2, 0, 2, 2, 2, 'crate')
    } else if (map === 1) {
      add(s * 7, 0, 2, 13, 4)
      add(s * 15, -s * 3, 6, 3, 1.6, 'crate')
      add(s * 12, s * 10, 5, 2, 2.6, 'steel')
      add(0, s * 6, 4, 2, 1.25, 'crate')
      add(s * 4, s * 3, 1, 1, 7)
      add(s * 10, -s * 4, 2, 3, 2, 'wall', 1.35)
    } else {
      add(s * 12, 0, 6, 8, 7, 'brick')
      add(s * 4, s * 5, 4, 6, 5, 'brick')
      add(s * 16, s * 10, 4, 2, 1.3, 'crate')
      add(-s * 4, s * 6, 3, 2, 1.7, 'steel')
      add(s * 6, -s, 2, 3, 1.2, 'crate')
    }
    for (let i = 0; i < 5; i++) add(s * 18.5, s * (16 - i * 0.55), 2, 0.55, 0.21 * (i + 1), 'step')
  }
  return blocks
}
export function spawn(team: number, n: number) {
  return { x: [0, -3, 3, -6, 6, -9, 9, 12][n % 8], z: team === 0 ? 17 : -17, y: 0.03 }
}
export function segment(a: Vec, b: Vec, o: Block) {
  let lo = 0,
    hi = 1
  for (const k of ['x', 'y', 'z'] as const) {
    const r = (k === 'x' ? o.w : k === 'y' ? o.h : o.d) * 0.5
    const v = b[k] - a[k]
    if (Math.abs(v) < 1e-7) {
      if (Math.abs(a[k] - o[k]) > r) return Infinity
      continue
    }
    const t = (o[k] - r - a[k]) / v,
      u = (o[k] + r - a[k]) / v
    lo = Math.max(lo, Math.min(t, u))
    hi = Math.min(hi, Math.max(t, u))
    if (lo > hi) return Infinity
  }
  return lo
}
export const blocked = (p: Point, b: Block, r = 0.38) =>
  Math.abs(p.x - b.x) < b.w / 2 + r && Math.abs(p.z - b.z) < b.d / 2 + r
