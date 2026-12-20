import * as T from 'three'
import { Library } from './visual/kit.ts'
import { prefs } from './session.ts'

// Each match owns an isolated WebGL context. Release decoded images even
// when a player leaves during a map load or WebGL creation fails.
export async function loadRenderer(canvas: HTMLCanvasElement, map: number, signal: AbortSignal) {
  const lib = new Library()
  try {
    await lib.load(map)
    if (signal.aborted) {
      lib.dispose()
      return
    }
    const renderer = new T.WebGLRenderer({
      canvas,
      antialias: prefs.quality,
      powerPreference: 'high-performance',
    })
    renderer.autoClear = false
    renderer.shadowMap.enabled = prefs.shadows > 0
    renderer.shadowMap.type = T.PCFShadowMap
    renderer.shadowMap.autoUpdate = false
    renderer.toneMapping = T.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.04
    return { lib, renderer }
  } catch (error) {
    lib.dispose()
    throw error
  }
}
export function geometryBytes(roots: T.Object3D[]) {
  const buffers = new Set<ArrayBufferLike>()
  for (const root of roots)
    root.traverse((o) => {
      if (!(o instanceof T.Mesh)) return
      const g = o.geometry as T.BufferGeometry
      if (g.index) buffers.add(g.index.array.buffer)
      for (const a of Object.values(g.attributes)) buffers.add(a.array.buffer)
    })
  let size = 0
  for (const b of buffers) size += b.byteLength
  return size
}
