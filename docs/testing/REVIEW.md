# Review 0.1.0-alpha.1
Codex thực hiện hai lượt trong cùng phiên. Không có kiểm toán bên ngoài. Lượt một theo luồng implementation. Lượt hai đọc lại chỉ thị, mã và ảnh rồi chạy kiểm tra độc lập trên build mới, thư mục và database thử mới. Không dùng kết quả của agent khác.

| ID | Mức | File, cách tái hiện | Nguyên nhân và sửa | Kiểm tra |
|---|---|---|---|---|
|G01|P1|combat.ts, giữ chuột khi băng và dự trữ bằng 0|Thiếu điều kiện chặn bắn. Chặn trước cooldown và trừ đạn|edge.test.ts, đã sửa|
|G02|P2|match.ts, tạo bot Đặt thiết bị|Mua lúc add và khi bắt đầu vòng. Chỉ mua khi có round|edge.test.ts, đã sửa|
|G03|P2|match.ts, rời rồi vào lại|Spawn làm mới HP. Khôi phục player cũ|edge.test.ts, đã sửa|
|G04|P2|lobby.ts, nhấp giữa hai tick|Input sau đè nút vừa bấm. Gộp cạnh nhấn trước ack|Đã sửa, cần thêm kiểm tra jitter|
|U01|P3|theme.css và session.ts, lưu cài đặt rồi vào trận|Chữ phụ sáng trên cam và thông báo cũ. Sửa contrast và bỏ thông báo khi join|Ảnh Chrome, đã sửa|
|T01|P3|edge.test.ts, thử nhả crouch|Điểm kiểm tra 12,5 nằm trong thùng. Chuyển điểm ra khoảng trống z=0|Đã chạy lại|
|T02|P2|e2e.ts, Firefox sau đổi độ phân giải|Một timeout chờ điều kiện, chưa xác định chắc nguyên nhân. Bổ sung thông tin lỗi, chờ hint và unlock trước mua, cho bot luyện tập đợi 4 giây|Theo dõi lặp nhiều lần|
|T03|P2|e2e.ts, cửa sổ thứ hai Firefox|Dựa vào 300 ms sau click khi chưa focus. Chuyển focus, kích hoạt bằng Enter và đợi menu mỗi người|Đã chạy lại|
|G05|P2|match.ts, đổi bên sau vòng giữa trận|Spawn gắn với màu đội nên tấn công sinh ở phía phòng thủ. Tính vị trí và hướng theo vai trò|edge.test.ts, đã sửa|
|P01|P2|engine.ts, Firefox hai cửa sổ|Đo lần đầu thấp hơn 60 FPS. Giới hạn view chưa khóa chuột 24 FPS và cập nhật bóng tối đa mỗi 65 ms|Xem số đo lần cuối|

Rà teardown gồm fixture sau lỗi startup, finally dọn SQL, đóng persistent context, socket và server, AbortSignal hủy animation và listener. Khi crash cứng có thể còn owner.json, không tự xóa nếu chưa xác nhận. Không có bàn giao Antigravity. Đã rà Git ignore .env.local, kho SQL, backup và profile. Giới hạn bảo mật và khả năng triển khai vẫn ở KNOWN_ISSUES.md.
