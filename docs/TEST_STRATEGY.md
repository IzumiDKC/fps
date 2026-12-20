# Chiến lược kiểm thử
Chạy từ gốc bằng tài khoản Windows đã thiết lập secret. Mỗi fixture tạo mã phiên, marker owner.json, cổng loopback tự cấp và thư mục .test-runs/fps-*. Tắt SQL writer trong fixture thông thường. Trình duyệt dùng profile riêng dưới thư mục đó. SQL rehearsal kiểm tra local, SQL Authentication, tên duy nhất, database_id và create_date. Không mock kết quả chạy.

| Lệnh pnpm | Phạm vi |
|---|---|
|lint, typecheck, build|Biome, TS strict, Vite|
|test:unit|Physics, vũ khí, nav, luật 5 mode|
|test:integration|Health, tệp riêng, kho lưu kết quả|
|test:multiplayer|2/4/10/16 WebSocket, tách phòng, quyền, ready, reconnect, host, vào giữa trận, phòng đầy và disposal. Thêm độ trễ ứng dụng 50, 100, 150 ms với jitter ±5 ms, bỏ seq và gửi lặp. Không giả lập mất gói TCP ở đường truyền|
|test:regression|Gói sai, cạn đạn, che chắn, trần thấp, đặt/gỡ và ghi trùng|
|test:database|Tạo và dọn cặp database mang GUID, kiểm tra migration, retry, backup và restore|
|test:e2e|Build trước. Hai phiên browser mỗi engine, kiểm tra menu, lobby, bắn, lịch sử, bot, mua, pointer lock, resize, console, WebGL, baseline Chrome|
|test:performance|10/16 vị trí với bot, 2.400 tick mỗi cấu hình và luồng socket thật khoảng 5 giây|
|test:balance|15 tổ hợp mode và map, 1 người đứng yên với bot, đường đi lý thuyết và 64 cặp spawn mỗi map|
|test:soak|Mặc định 7.200 giây với 1 WebSocket và 9 bot. Có thể chạy ngắn bằng node tests/soak.ts 90. Không coi chạy ngắn là đủ Stable|
|test:all, verify|Vitest, SQL, E2E, performance. verify thêm lint và build, soak chạy riêng|
|cleanup:test|Xác nhận không còn run. Luồng đóng tự dọn trong finally, xóa gốc rỗng sau khi xác minh, không tự xóa dữ liệu mồ côi chưa xác minh|

E2E lưu bằng chứng chọn lọc ở docs/testing/evidence. Bốn JPEG Chrome và JSON tổng hợp thay thế bản trước. So RGB trung bình 12×8 vùng, ngưỡng sai khác trung bình dưới 6. Chỉ tạo lại chuẩn bằng WEBFPS_UPDATE_VISUAL=1 sau khi duyệt thay đổi giao diện. Kiểm tra màu trung tâm riêng để phát hiện canvas đen. Không lưu trace chứa token. Không ghi màn hình tùy tiện. Chỉ giữ dữ liệu lỗi cần thiết tối đa 7 ngày, xác minh quyền sở hữu trước khi xóa. Browser engine cài bằng Playwright là dependency dùng lại.

Kiểm tra thủ công còn cần Alt+Tab hệ điều hành, toàn màn hình trên màn hình thật, cảm giác chuột, âm thanh định hướng, map balance, LAN máy thứ hai, kiểm tra load dài, diễn tập cắt chuyển và các hàng còn thiếu của ma trận mục 16–18. Một lần đo trên localhost không chứng minh độ trễ Internet.
