# Protocol 1
Kết nối WebSocket cùng origin tại /game, JSON tối đa 2.048 byte cho một gói lên. Gói hello gồm v, name, token khách hoặc chuỗi rỗng. Server cấp UUID và token ngẫu nhiên, lưu digest định danh, gắn một phiên mỗi token. Phiên cũ bị đóng 4001. Token là bí mật, không log hoặc gửi vào chat. Sai version hoặc schema bị từ chối. Dùng packages/protocol/index.ts làm nguồn đúng cho miền giá trị.

Máy khách gửi create, join, action, kick, chat, buy, input, ping. Host lấy từ session, quyền start, restart, lobby, kick kiểm tra ở backend. Bucket 90 gói, nạp 65/s, giới hạn thêm lệnh ngoài input. Seq tăng cho mỗi kết nối. Không nhận tọa độ, trúng đích, HP, tiền, quyền hay kết quả từ client.

Server trả hello, rooms, state, leave, error, pong. Mô phỏng 40 Hz, state 20 Hz, refresh danh sách 2 Hz. Mất input quá 500 ms bỏ điều khiển. Ping transport đo RTT phía server, lấy nửa RTT làm số tick lùi, tối đa 6 bước (150 ms). Trình duyệt đo ping riêng. Không có đồng bộ đồng hồ tuyệt đối. Nội suy đối thủ, dự đoán mình bằng tối đa 12 lệnh chưa xác nhận. Khi đứt mạng giữ chỗ 12 giây, ưu tiên người online làm host, hết hạn thì gỡ. Khởi động lại server mất trận đang chơi, giữ kết quả đã kết thúc.

Snapshot hiện là JSON toàn phòng. Cần lọc thông tin ngoài tầm nhìn, thu nhỏ snapshot và kiểm tra mạng WAN trước triển khai ngoài LAN.
