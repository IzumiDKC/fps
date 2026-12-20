import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import * as T from 'three'
import { guns } from '../../packages/game-config/index.ts'
// Geometry accounting only. The markings canvas contributes two triangles
// irrespective of the rasterized text, which is checked in Chrome.
Object.defineProperty(globalThis, 'localStorage', { value: { getItem: () => null }, configurable: true })
globalThis.document = { createElement: () => ({ getContext: () => ({ fillText() {}, fillRect() {} }) }) }
const { Library } = await import('../../apps/client/visual/kit.ts')
const { Armory } = await import('../../apps/client/visual/armory.ts')
const records = JSON.parse(readFileSync('assets/visual-sources.json', 'utf8'))
function jpeg(bytes) {
  let i = 2
  while (i < bytes.length - 8) {
    if (bytes[i] !== 255) break
    const type = bytes[i + 1]
    if ([192, 193, 194].includes(type)) return bytes.readUInt16BE(i + 7) + '×' + bytes.readUInt16BE(i + 5)
    i += bytes.readUInt16BE(i + 2) + 2
  }
  throw Error('Unknown JPEG')
}
function size(bytes, name) {
  if (name.endsWith('.jpg')) return jpeg(bytes)
  if (name.endsWith('.hdr')) {
    const spec = bytes.toString('ascii', 0, 512).match(/-Y (\d+) \+X (\d+)/)
    return spec[2] + '×' + spec[1]
  }
  const length = bytes.readUInt32LE(12)
  const doc = JSON.parse(bytes.toString('utf8', 20, 20 + length))
  return doc.images
    .map((im) => jpeg(bytes.subarray(28 + length + (doc.bufferViews[im.bufferView].byteOffset || 0))))
    .join(', ')
}
const rows = [],
  models = [],
  notices = new Set()
let total = 0
for (const [name, r] of Object.entries(records)) {
  const bytes = readFileSync(r.path)
  assert.equal(createHash('sha256').update(bytes).digest('hex'), r.sha256)
  assert.equal(r.license, 'CC0-1.0')
  assert.equal(r.bytes, bytes.length)
  const change =
    name === 'operator.glb'
      ? 'Gắn xương, màu đội, phụ kiện'
      : name.endsWith('.glb')
        ? 'Tỷ lệ, hướng'
        : name.endsWith('.hdr')
          ? 'IBL / PMREM'
          : 'UV, phối màu PBR'
  rows.push([
    '[' + r.id + '](' + r.source + ')',
    r.author,
    r.license,
    name,
    r.bytes,
    r.triangles ?? '—',
    size(bytes, name),
    change,
  ])
  notices.add(r.id + ' / ' + r.author + ' / ' + r.source)
  total += r.bytes
}
const lib = new Library()
try {
  for (const key of ['cloth', 'poly', 'alloy', 'metal', 'rubber', 'window', 'light', 'paint', 'wood'])
    lib.mats.set(key, new T.MeshStandardMaterial())
  const armory = new Armory(lib)
  function count(model) {
    let triangles = 0
    model.traverse((o) => {
      if (!o.isMesh) return
      const geo = o.geometry
      triangles += (geo.index?.count ?? geo.attributes.position.count) / 3
      assert(Object.values(geo.attributes).every((a) => a.array.every(Number.isFinite)))
    })
    return triangles
  }
  for (const [id, gun] of guns.entries()) {
    const first = count(armory.get(id, true)),
      third = count(armory.get(id))
    assert(first >= third && third > 0)
    models.push([id, gun.name, first, third])
  }
} finally {
  lib.dispose()
}
const table = (rows) => rows.map((r) => '| ' + r.join(' | ') + ' |').join('\n')
writeFileSync(
  'docs/visual-overhaul/ASSET_MANIFEST.md',
  [
    '# Kiểm kê tài sản đồ họa',
    '',
    'Nguồn gốc, băm SHA-256 và URL tải từng tệp lưu trong [visual-sources.json](../../assets/visual-sources.json). Cột tệp tính từ apps/client/public/assets/. Tổng ' +
      total +
      ' byte, ' +
      rows.length +
      ' tệp. Tất cả tệp bên ngoài ở đây giữ nguyên byte. Các biến đổi trong bảng diễn ra tại runtime.',
    '',
    'Theo [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) được sửa, sử dụng thương mại và phân phối lại, không bắt buộc ghi công. Tác giả được ghi tự nguyện. Không kèm quyền nhãn hiệu hay cam kết của tác giả. Xem [điều khoản Poly Haven](https://polyhaven.com/license) và từng trang Mint. Không phụ thuộc mạng khi chơi.',
    '',
    '| Tên và nguồn | Tác giả | Giấy phép | Tệp | Byte | Tam giác | Kích thước ảnh | Thay đổi khi dùng |',
    '|---|---|---|---|---:|---:|---|---|',
    table(rows),
    '',
    '## Trang bị nguyên bản',
    '',
    'Mã nguồn tại [armory.ts](../../apps/client/visual/armory.ts) và [kit.ts](../../apps/client/visual/kit.ts). WebFPS tạo hình theo biên dạng và kích thước, dùng chung vật liệu trong bảng trên. Không có tệp nhị phân riêng cho từng súng. Phân phối mã theo quyền của chủ dự án. Không cấp lại giấy phép CC0 cho mã. Số tam giác gồm chi tiết chuyển động và mặt kính, không tính cánh tay. Dựng lại bằng node scripts/maintenance/visual-inventory.mjs.',
    '',
    '| ID | Trang bị | Góc nhìn thứ nhất | Người khác và vật rơi |',
    '|---:|---|---:|---:|',
    table(models),
    '',
    'Tay và bộ xương, thiết bị, bề mặt kiến trúc, nhãn hiệu hư cấu, vệt sàn, hiệu ứng và biểu tượng trang bị do dự án dựng trong visual/ và Hud.tsx. Nhãn 2048×2048, lớp bụi 2048×2048, chữ trên thân súng 512×128, vệt sáng 256×256, bụi 128×128. Tranh menu, phông và Lucide tiếp tục theo [thông báo dự án](../../THIRD_PARTY_NOTICES.md).',
    '',
  ].join('\n'),
)
const marker = 'WebFPS CC0 assets (CC0 1.0)'
const file = 'apps/client/public/notices.txt'
writeFileSync(
  file,
  readFileSync(file, 'utf8').split(marker)[0].trimEnd() +
    '\n\n' +
    marker +
    '\nhttps://creativecommons.org/publicdomain/zero/1.0/\n' +
    [...notices].join('\n') +
    '\n',
)
console.log(rows.length, total, models.length)
