# Bàn giao Codex
Đọc AGENTS.md, PROJECT_STATE.md, docs/PRODUCT_REQUIREMENTS.md, ROADMAP.md, TASKS.md, KNOWN_ISSUES.md, docs/releases/0.1.0-alpha.1.md và docs/testing/REVIEW.md. Xem git status --short --branch và git log -5. Nhánh feature/realistic-3d-visual-overhaul dựa trên 0fa911b. Đọc docs/visual-overhaul/FINAL_REVIEW.md và VISUAL_QA.md trong cùng thư mục. Chỉ Codex.

## Chạy
Theo yêu cầu hiện hành, chỉ chạy máy chủ tạm trong kiểm thử rồi đóng. Không bật máy chủ thường hay tự khởi động. Máy này đã có node_modules, dist và SQL schema 1. `pnpm start` ở 127.0.0.1:3100 hoặc `pnpm dev`. Xem README. Không có server thử đang chạy. Tách UI, mô phỏng dùng Rapier chung, transport ws, SQL native Windows, xem DECISIONS.md. Chỉ chạy một writer. Không đặt secret trong tài liệu hoặc tham số CLI.

`pnpm test` chạy Vitest. `pnpm verify` chạy cả build, test SQL clone, Playwright, hiệu năng và đánh giá 15 tổ hợp. `pnpm cleanup:test` sau khi kết thúc mọi fixture. Soak riêng `pnpm test:soak` mặc định 7.200 giây. Ghi lại evidence trước dọn và kiểm tra trạng thái process/port/DB.

## Ưu tiên
1. Tách quyền ghi SQL khỏi quyền quản trị sau khi người dùng cấp login phù hợp. Bảo vệ khi đầy đĩa, phục hồi lịch sử, identity và settings.
2. Hoàn thiện controller, map dốc thật, hitbox, chống xuyên nhân vật, thử nhân vật ở FPS khác nhau. Cân bằng sightline khi sinh. Đo Firefox 1440p nhiều lượt. Xác minh từng mục còn mở.
3. Chạy client trên mạng LAN được phép, kịch bản ngắt/reload, bắn cùng tick, soak 2 giờ khi đã đủ điều kiện. Mở rộng DB matrix, so sánh metadata, thử chuyển sang máy độc lập.
4. Hoàn thiện asset nguyên bản và kiểm định theo roadmap. Không push, merge main, mở Internet, sửa migration đã áp dụng, xóa DB hay tự đổi quyền, mật khẩu và firewall. Không sửa baseline để che lỗi.
