import { readFileSync, writeFileSync } from 'node:fs'
import { maps } from '../../packages/game-config/index.ts'
const dir = 'docs/visual-overhaul/'
const rows = [],
  costs = []
const dataFor = (phase) => JSON.parse(readFileSync(dir + phase + '.json')).metrics
const high = dataFor('after/High'),
  old = dataFor('before/High'),
  med = dataFor('bench/Medium')
function range(data, height) {
  const values = data.filter((r) => r.height === height).map((r) => r.avg)
  const lo = num(Math.min(...values)),
    hi = num(Math.max(...values))
  return lo === hi ? lo : lo + '–' + hi
}
const decimal = (n) => (n / 1e6).toFixed(2).replace('.', ',')
const num = (n) => n.toFixed(1).replace('.', ',')
const mb = (n) => (n ? num(n / 1e6) : '—')
for (const label of ['before/High', 'bench/Low', 'bench/Medium', 'after/High', 'bench/Ultra']) {
  const data = JSON.parse(readFileSync(dir + label + '.json'))
  if (data.errors.length || data.metrics.length !== 9) throw Error(label)
  const preset = label.startsWith('before') ? 'Gốc' : data.preset
  for (const e of data.metrics) {
    if (!e.width) continue
    if (e.glError || !e.frames) throw Error('No WebGL samples')
    rows.push([
      preset,
      maps[e.map],
      e.height,
      num(e.avg),
      num(e.low),
      num(1000 / e.avg),
      num(e.p95),
      num(e.p99),
      e.draw,
      e.triangles,
    ])
    if (e.height === 1080)
      costs.push([
        preset,
        maps[e.map],
        data.metrics.find((v) => v.map === e.map && v.playableMs).playableMs,
        mb(e.bytes),
        mb(e.heap),
        mb(e.bufferBytes),
        e.textures ?? '—',
        e.geometries ?? '—',
      ])
  }
}
const table = (r) => r.map((row) => '| ' + row.join(' | ') + ' |').join('\n')
const browserRuns = JSON.parse(readFileSync('docs/testing/evidence/browsers.json')).reports
const dual = browserRuns.map((b) => [
  b.name + ' ' + b.version,
  num(b.metrics.average),
  num(b.metrics.low),
  num(b.qhd.average),
  num(b.qhd.low),
])
const fx = []
for (const name of ['Medium', 'High']) {
  const samples = dataFor('bench/firefox-' + name)
  if (samples.length !== 9) throw Error('Incomplete Firefox data')
  for (let i = 0; i < 3; i++) {
    const [a, b] = samples.filter((r) => r.map === i && r.width)
    fx.push([name, maps[i], num(a.avg), num(a.low), num(b.avg), num(b.low)])
  }
}
writeFileSync(
  dir + 'PERFORMANCE_REPORT.md',
  [
    '# Hiệu năng trình duyệt',
    '',
    'Chrome 159 headless, WebGL2 ANGLE D3D11 trên GeForce GTX 1650, Core i5-11400H, RAM hệ thống 25,52 GB, Windows. Máy chủ vòng lặp cục bộ không SQL. Một trình duyệt và hai người chơi WebSocket có vị trí đặt trước. Cảnh đứng yên, FOV 76°, khóa chuột, giới hạn 120 FPS. Mỗi mẫu 2,5 giây sau 0,7 giây ổn định. Thứ tự cảng, xưởng, phố, mỗi map 1080p rồi 1440p. Low có tỷ lệ nội bộ 85%, các mức còn lại 100%.',
    '',
    '## Kết quả',
    '',
    '- 1080p Medium đạt trung bình ' +
      range(med, 1080) +
      ' FPS. High đạt ' +
      range(high, 1080) +
      ' FPS. 1440p High đạt ' +
      range(high, 1440) +
      ' FPS trong các mẫu ngắn. Ở cảng 1080p High, 1% low thay đổi từ ' +
      num(old[1].low) +
      ' thành ' +
      num(high[1].low) +
      '. Không suy diễn tốc độ khi bỏ giới hạn, khi chơi đông người hay khi nổ nhiều hiệu ứng.',
    '- Ở cảng High, từ nút bắt đầu qua tải tài sản và thao tác khóa chuột cần ' +
      high[0].playableMs +
      ' ms, trước đây ' +
      old[0].playableMs +
      ' ms. Tăng ' +
      (high[0].playableMs - old[0].playableMs) +
      ' ms. Có chờ cố định của kịch bản trong cả hai. Resource Timing lần đầu tăng từ ' +
      decimal(old[1].bytes) +
      ' lên ' +
      decimal(high[1].bytes) +
      ' MB. Có chi phí tải và giải mã thật.',
    '- Máy đếm thời gian RAF của các lượt thực sự được vẽ. 1% low là nghịch đảo trung bình thời lượng nhóm 1% khung chậm nhất, làm tròn số khung lên. p95 và p99 lấy theo thời lượng khung. Đếm lượt vẽ và tam giác là một lần đọc renderer.info của hai cảnh, có thể trùng lượt cập nhật bóng. Không dùng chúng làm số trung bình hay GPU timer.',
    '',
    '| Mức | Bản đồ | p | FPS | 1% low | ms TB | p95 ms | p99 ms | Lượt vẽ | Tam giác |',
    '|---|---|---:|---:|---:|---:|---:|---:|---:|---:|',
    table(rows),
    '',
    '## Hai hồ sơ trình duyệt cùng chạy',
    '',
    'Phòng E2E riêng, mỗi engine có hai hồ sơ, mức High. Thời lượng lấy mẫu khoảng 2 giây. Tải cảnh và số nhân vật khác bài so sánh tĩnh. Firefox trả tên GPU đã làm mờ. Không dùng chuỗi đó để suy ra máy khác.',
    '',
    '| Trình duyệt | FPS 1080p | 1% low | FPS 1440p | 1% low |',
    '|---|---:|---:|---:|---:|',
    table(dual),
    '',
    '## Firefox theo mức đồ họa',
    '',
    'Cùng kịch bản một trình duyệt và hai WebSocket như Chrome. Chạy node tests/visual.ts bench Medium firefox và node tests/visual.ts bench High firefox. [Dữ liệu Medium](bench/firefox-Medium.json) và [dữ liệu High](bench/firefox-High.json).',
    '',
    '| Mức | Bản đồ | FPS 1080p | 1% low | FPS 1440p | 1% low |',
    '|---|---|---:|---:|---:|---:|',
    table(fx),
    '',
    '## Tải và bộ nhớ tại 1080p',
    '',
    'Số byte nội dung tải cộng dồn theo Resource Timing trong một tab. Có thể đếm lại tài nguyên qua các lần chuyển bản đồ. Heap là ảnh chụp JS, chịu ảnh hưởng của GC. Buffer là kích thước các mảng lưới đang gắn duy nhất. Texture và geometry là số đối tượng do Three thống kê. Trình duyệt không cho biết chính xác tổng VRAM. Dấu gạch biểu thị mốc cũ thiếu bộ đếm. Không có phép đo bộ nhớ GPU thật, soak nhiều giờ hay tải mạng WAN.',
    '',
    '| Mức | Bản đồ | Vào trận ms | Nội dung MB | JS MB | Buffer MB | Texture | Geometry |',
    '|---|---|---:|---:|---:|---:|---:|---:|',
    table(costs),
    '',
    '[Bản gốc](before/High.json) · [Low](bench/Low.json) · [Medium](bench/Medium.json) · [High](after/High.json) · [Ultra](bench/Ultra.json) · [Các engine ở bộ E2E](../testing/evidence/browsers.json)',
    '',
    'Chạy pnpm build, node tests/visual.ts after và node tests/visual.ts bench Medium, Low hoặc Ultra trong các lệnh riêng. Dùng node scripts/maintenance/visual-report.mjs để lập bảng. Các ghi chú phân tích trên là của lần đo ngày 20/12/2026. Dùng node tests/gallery.ts để xác minh ảnh và video đã lưu.',
    '',
  ].join('\n'),
)
