import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs'
import { createHash } from 'node:crypto'
const dir = 'apps/client/public/assets/'
mkdirSync(dir, { recursive: true })
const file = 'assets/visual-sources.json'
const records = existsSync(file) ? JSON.parse(readFileSync(file)) : {}
async function get(url) {
  const r = await fetch(url, { headers: { 'User-Agent': 'WebFPS-LocalArt/0.1 (personal offline game)' } })
  if (!r.ok) throw Error(url + ' ' + r.status)
  return r
}
async function download(name, url, metadata, size) {
  const path = dir + name
  const b = existsSync(path) ? readFileSync(path) : Buffer.from(await (await get(url)).arrayBuffer())
  if (b.length < 4000 || (size && b.length !== size)) throw Error(name + ' invalid size')
  const sha256 = createHash('sha256').update(b).digest('hex')
  if (records[name] && records[name].sha256 !== sha256) throw Error(name + ' changed, review first')
  if (name.endsWith('glb')) {
    if (b.toString('ascii', 0, 4) !== 'glTF') throw Error('Invalid GLB')
    const gltf = JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12)))
    metadata.triangles = gltf.meshes
      .flatMap((m) => m.primitives)
      .reduce((n, p) => n + gltf.accessors[p.indices].count / 3, 0)
    const start = 28 + b.readUInt32LE(12)
    metadata.images = gltf.images?.map((i) => {
      const pos = start + gltf.bufferViews[i.bufferView].byteOffset
      return i.mimeType === 'image/png'
        ? b.readUInt32BE(pos + 16) + 'x' + b.readUInt32BE(pos + 20)
        : i.mimeType
    })
  }
  if (!existsSync(path)) writeFileSync(path, b, { flag: 'wx' })
  records[name] = { ...metadata, path, url, bytes: b.length, sha256, license: 'CC0-1.0' }
  writeFileSync(file, JSON.stringify(records, null, 2) + '\n')
  console.log(name, b.length)
}
for (const [key, id] of Object.entries({
  operator: 'special-forces-soldier',
  truck: 'military-cargo-truck',
  lift: 'forklift',
})) {
  const source = 'https://mint.gg/free-3d-models/' + id
  if (!(await (await get(source)).text()).includes('CC0')) throw Error('Review license for ' + id)
  await download(key + '.glb', 'https://mint.gg/free-3d-models/download/' + id + '.glb', {
    id,
    author: 'Mint',
    source,
  })
}
for (const [key, id] of Object.entries({
  ground: 'concrete_floor_damaged_01',
  wood: 'worn_planks',
  wall: 'concrete_wall_004',
  paint: 'rusty_painted_metal',
  metal: 'metal_plate_02',
  cloth: 'denim_fabric_03',
  brick: 'brick_wall_003',
  road: 'asphalt_02',
  sky: 'kloofendal_48d_partly_cloudy_puresky',
  dusk: 'industrial_sunset_02_puresky',
  hall: 'empty_warehouse_01',
})) {
  const maps = await (await get('https://api.polyhaven.com/files/' + id)).json()
  const info = await (await get('https://api.polyhaven.com/info/' + id)).json()
  const meta = {
    id,
    author: Object.keys(info.authors).join(', '),
    source: 'https://polyhaven.com/a/' + id,
    resolution: maps.hdri ? '1024x512' : '1024x1024',
  }
  for (const [suffix, type] of Object.entries(
    maps.hdri ? { '.hdr': 'hdri' } : { '.jpg': 'Diffuse', '-n.jpg': 'nor_gl', '-arm.jpg': 'arm' },
  )) {
    const data = maps[type]?.['1k']?.[maps.hdri ? 'hdr' : 'jpg']
    if (!data) {
      console.warn('Unavailable', key, type)
      continue
    }
    await download(key + suffix, data.url, meta, data.size)
  }
}
