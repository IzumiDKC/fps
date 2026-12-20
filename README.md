# WebFPS · 0.1.0-alpha.1
Game FPS chiến thuật WebGL2 cho máy tính. Phiên bản phát triển nội bộ, chơi được trên máy này. [Báo cáo](docs/releases/0.1.0-alpha.1.md) • [Hạn chế](KNOWN_ISSUES.md) • [Ảnh menu](docs/testing/evidence/menu.jpg) • [Ảnh trận](docs/testing/evidence/game.jpg).

## Chạy ngay
Mở PowerShell trong thư mục dự án. Chạy `pnpm start` rồi vào [http://127.0.0.1:3100](http://127.0.0.1:3100). Máy này đã cài dependency, build và tạo schema. Sau khi đổi source, dùng `pnpm dev` hoặc build lại với `pnpm build`. Dừng bằng Ctrl+C hoặc `.\stop-server.ps1` từ cửa sổ khác.

**Chơi một mình** bằng nút Tập luyện. Nhấp giữa màn hình để khóa chuột. **Chơi cùng bạn** bằng Tạo phòng, chọn chế độ, bản đồ, số bot và giới hạn điểm. Chia sẻ mã 6 ký tự. Người khác chọn Tìm phòng, nhập mã và mật khẩu nếu có, bấm Sẵn sàng. Chủ phòng bấm Bắt đầu. Dùng hai hồ sơ trình duyệt riêng khi thử cùng máy. Mỗi hồ sơ khách có một phiên hoạt động.

| Điều khiển mặc định | Tác dụng |
|---|---|
|WASD, Shift, C hoặc Ctrl, Space|Đi, đi chậm, ngồi, nhảy|
|Chuột trái / phải|Bắn / ngắm|
|1, 2, 3, 4|Súng chính, súng ngắn, dao, lựu đạn|
|R, B, G, F|Nạp, chọn hoặc mua, thả, nhặt|
|Giữ E|Đặt ở A/B trong 3 giây hoặc gỡ trong 5 giây|
|Tab / Esc|Xem bảng điểm / nhả chuột và mở menu, trận vẫn chạy|

## Máy Windows mới
1. Cài Git, Node 24.12+, pnpm 12.23.0, Windows PowerShell 5.1, SQL Server Express và trình duyệt WebGL2. Máy người chơi chỉ cần trình duyệt.
2. Chạy `.\setup.ps1`. Script tạo cấu hình backend nếu thiếu, cài theo lockfile và build. Nếu chính sách PowerShell chặn script, dùng `powershell.exe -NoProfile -ExecutionPolicy Bypass -File setup.ps1` cho lần chạy đó.
3. Làm theo [SQL](docs/database/SETUP.md). Khi thiếu SQL, kết quả nằm trong hàng đợi đĩa cho tới khi ghi thành công. Không xóa `.runtime/store`.
4. Dùng `pnpm start`. Để dùng LAN riêng xem [triển khai](docs/DEPLOYMENT.md). Không dùng cấu hình này trên Internet.
5. Máy kiểm thử cần Chrome, Edge và `pnpm exec playwright install firefox`. Chạy `pnpm verify` và `pnpm cleanup:test`. Soak chạy riêng theo [chiến lược kiểm thử](docs/TEST_STRATEGY.md).
