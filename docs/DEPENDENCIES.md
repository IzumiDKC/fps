# Đánh giá dependency
Nguồn trực tiếp và bắc cầu của máy Windows x64, phiên bản, giấy phép và URL npm ở [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md). Dùng lockfile v9, cài pnpm 12.23.0 với --frozen-lockfile. Cấm tự nâng major. Tạo lại notices bằng node scripts/maintenance/notices.mjs sau cài sạch. Đã kiểm tra metadata registry, engine, peer dependency và pnpm audit ở checkpoint. Không có cảnh báo đã biết trong lần quét, vẫn cần cập nhật đánh giá trước phát hành.

| Chọn | Mục đích và vị trí | Chi phí, rủi ro, khả năng thay |
|---|---|---|
|[Three.js](https://github.com/mrdoob/three.js) 0.187.0 MIT|art.ts, engine.ts, WebGL2|Có thể thay renderer độc lập. Rủi ro chi phí shader và GPU. Dispose khi thoát, batch tĩnh|
|[Rapier](https://rapier.rs/docs/user_guides/javascript/character_controller/) compat 0.21.0 Apache-2.0|simulation/physics.ts|WASM tải trễ, dùng cùng mã hai đầu. Kiểm thử lại collision khi thay. Bản 0.12 chỉ là phụ thuộc kiểu|
|React và React DOM 19.3.1 MIT|client/main, menus, Hud|Tương thích cùng major. Không dùng state per-frame. Thay lớp UI theo UI_CONTRACT|
|[ws](https://github.com/websockets/ws) 8.23.4 MIT và Zod 4.6.7 MIT|server/server, lobby, protocol|Chỉ chạy backend. Kiểm tra kích thước trước parse, giới hạn kết nối cần củng cố. Có thể thay transport nhưng giữ giao thức|
|Fontsource 5.3.1 OFL và Lucide 1.94.0 ISC|Giao diện, font nội bộ|Chỉ import trọng lượng cần và icon cụ thể, không phụ thuộc CDN|
|TypeScript 7.1.2 Apache-2.0, Vite 8.4.4 MIT, Biome 2.6.11 MIT hoặc Apache-2.0|typecheck, dev, build, lint|Node 24.12 thỏa engines, build trên Windows x64, khóa native binding. Không mở dev public|
|Vitest 5.1.2 MIT, Playwright 1.66.1 Apache-2.0, pngjs 7 MIT|tests|Cần browser tương thích. Chỉ máy kiểm thử, không vào client. Trình duyệt cài riêng theo giấy phép của nhà cung cấp|

Đã xem [Colyseus](https://github.com/colyseus/colyseus) và so với ws, xem DECISIONS.md. Chưa cần thêm animation engine, audio engine, Blender hoặc thư viện asset. Một số gói dev như pngjs có chu kỳ phát hành dài. Tách khỏi runtime. Các dependency chính có bản phát hành trong năm 2026 theo registry, không dự đoán duy trì tương lai.

Giữ giấy phép và ghi công của các gói runtime, gồm nội dung đi kèm biểu tượng và font. MIT, ISC, Apache-2.0 và OFL cho phép tích hợp thương mại với điều kiện tương ứng. Không phân phối riêng font để bán. Lightning CSS MPL-2.0 là công cụ build bắc cầu không chỉnh sửa, không kèm trong game đã đóng gói. Nếu phân phối lại toolchain phải xem xét nghĩa vụ về mã nguồn file thuộc MPL. Bản này không phân phối node_modules hay trình duyệt.

Bundle đo tại build xấp xỉ 2,57 MB ảnh, 248 kB JS giao diện và 4,90 MB JS engine tải trễ gồm Three và WASM, 1,81 MB gzip theo Vite. Server hiện gửi bản chưa nén. Cảnh báo chunk lớn và directive use client của Lucide được ghi ở KNOWN_ISSUES.md.
