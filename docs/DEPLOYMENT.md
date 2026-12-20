# Vận hành
Dùng README để cài bản sạch. Chạy từ thư mục gốc bằng đúng tài khoản Windows giữ thông tin DPAPI. `pnpm dev` chỉ bind loopback. Có thể tách `pnpm dev:server` ở 3100 và `pnpm dev:client` ở 5173. `pnpm build` kiểm tra TypeScript, đóng gói client. Server chạy mã .ts trực tiếp bằng Node 24. Dùng `pnpm start` cho bản build. /health trả version và số phòng, không xác nhận SQL.

## LAN tin cậy
Sau khi build, chạy `.\start-server.ps1 -Bind 192.168.1.25 -Port 3100` với IPv4 riêng thực của máy chủ. Truy cập `http://192.168.1.25:3100` trên máy cùng mạng. Ví dụ này không tự mở firewall hay NAT. Nếu bị chặn, yêu cầu quản trị mạng cho phép theo chính sách. HTTP truyền phiên khách và mật khẩu phòng trên mạng, chỉ dùng mạng riêng tin cậy. Máy khách không cần cài SQL hoặc game. Dừng bằng `.\stop-server.ps1 -Port 3100`. Script kiểm tra PID, lệnh và socket rồi yêu cầu tiến trình tự đóng, không kill máy khác.

## Cập nhật và hoàn tác
Chặn tạo trận mới bằng thông báo bảo trì cho người dùng, chờ hết trận và hàng đợi, dừng server, backup DB, lưu riêng .runtime/store và xác minh clone. Dùng checkout mới ở thư mục riêng, cài frozen, test, kiểm tra schema tương thích và mở một writer. Khi lỗi có thể quay về bản build cũ nếu schema và dữ liệu tương thích. Nếu đích đã nhận ghi, đối soát GUID phát sinh trước khi chuyển. Xem database/DISASTER_RECOVERY.md.
