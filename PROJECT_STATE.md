# WebFPS · trạng thái 20/12/2026
- Nhánh develop. Checkpoint mã và test `9198c0d`. Commit hiện tại bao gồm tài liệu xem `git rev-parse HEAD` và `git log -1 --oneline`. Không remote.
- Phiên bản ứng dụng, client, server và assets 0.1.0-alpha.1. Protocol 1, SQL dbo.SchemaVersions 1. Milestone Foundation đã kiểm chứng nội bộ, chưa phát hành. Phần làm trước của các mốc sau giữ trạng thái riêng.
- **VERIFIED trong phạm vi bài thử**. pnpm frozen install trên máy hiện tại, strict TS, lint, build, /health, start/stop, controller cơ bản, WebSocket phòng và host, E2E hai browser/profile mỗi engine, transaction SQL, ghi lặp đồng thời, rollback, clone backup/restore, dọn sau test. Xem docs/releases/0.1.0-alpha.1.md.
- **IMPLEMENTED / TESTING**. Năm chế độ, ba map, 18 trang bị, grenade, bot, âm thanh, radar, cài đặt, guest profile và lịch sử. 15 trận mô phỏng đến kết quả, chưa nghiệm thu từng ca trong TASKS.md. Màn hình và model đang phát triển.
- **Chưa kiểm tra hết**. Thiết bị LAN khác, 10 người thật, latency transport, 2h soak, GPU timing, fullscreen/Alt+Tab, phục hồi trên máy khác, các luồng quản trị và mọi trường hợp biên trong mục 16–18.
- **Blocker Stable**. Xem KNOWN_ISSUES.md. Tài khoản SQL quyền cao, bảo vệ phiên, khôi phục khi restart, độ ổn định Firefox và nội dung game chưa qua cổng Stable.
- SQL Server Express trên máy này đã tạo WebFPS, schema 1. Không có dữ liệu test trong DB ứng dụng. Không có tiến trình dự án chạy sau xác minh. apps/server/.env.local và DPAPI thuộc máy, không commit.
- Tiếp theo tập trung xác minh controller v0.2.0, va chạm và cân bằng spawn, quyền DB, khôi phục và kiểm thử nhiều máy. Không tự coi các mốc trung gian đã phát hành.
