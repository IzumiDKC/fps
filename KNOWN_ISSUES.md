# Giới hạn tại 0.1.0-alpha.1
Mục tiêu của bản này là chơi và đo trên máy phát triển. Còn thiếu điều kiện phát hành Stable. Chưa công bố Internet.

| Ưu tiên | Vấn đề | Kiểm tra hoặc hướng xử lý |
|---|---|---|
|P1 trước khi mở rộng|Login SQL được chỉ định có quyền sysadmin. Bí mật đã xuất hiện trong chat. HTTP/WS nội bộ, guest token chỉ trên thiết bị. Chưa có auth production và giới hạn tạo guest theo IP|Đổi bí mật cục bộ, tách login tối thiểu, HTTPS/WSS và phân quyền. Xem docs/SECURITY.md|
|P1 trước phát hành|Server restart làm mất trận đang chạy. Guest, settings, lịch sử và hàng đợi còn phụ thuộc file/browser. Chưa có phục hồi từ riêng DB, đồng bộ settings, quản trị ban/audit đầy đủ. Nếu mất quyền ghi đĩa, trận chưa ghi có thể mất khi người cuối rời phòng|Thêm phục hồi, giám sát hàng đợi, chính sách lưu và kiểm thử sự cố đĩa|
|P2|Firefox 1440p lần cuối trung bình 44,3 FPS, 1% low 23,3. Có lần vượt 60 nhưng chưa ổn định|Đo nhiều lượt dài, profiler GPU và thử các mức đồ họa|
|P2|Tầm nhìn trực tiếp giữa một số spawn. Bot trên mesh ô đơn tầng, hành vi và cân bằng chưa kiểm chứng đủ|15/64 cặp nhìn thẳng ở Bến cảng và Xưởng, 9/64 ở Phố. Nghiệm thu với người thật trước khi khóa bố cục|
|P2|Hitbox chia theo chiều cao, animation thủ tục và model dùng chung theo họ súng. Thiếu chi tiết ngón tay, decal bền, particle, audio và vật liệu cuối|Thay thế theo pipeline, so ảnh, đo chi phí. Chưa coi map hoặc asset là bản Stable|
|P2|Snapshot JSON toàn phòng, xử lý va chạm giữa người chơi và che giấu thông tin đối thủ còn hạn chế. Chưa kiểm chứng công bằng khi bắn cùng tick, clock sync tuyệt đối và burst input trên WAN|Test ma trận mục 17, giới hạn dữ liệu client, đo lệch dự đoán và tải nhiều phòng|
|P2|Chỉ chat trong phòng chờ, chỉ tùy chỉnh một số phím. Chưa kiểm tra đủ Alt+Tab, fullscreen, tải lại, pointer lock lặp lại và thiết bị thật|MANUAL_VERIFICATION_REQUIRED. Bài Firefox từng có timeout, lần cuối cả ba engine đạt|
|P2|Soak 90 giây, thiếu 2 giờ. Chưa diễn tập chuyển host DB, schema cũ, pool exhaustion, tải 10 máy thật và mạng LAN vật lý|Mục 16–18, 24 chưa đóng|
|P3|Vite báo chunk hơn 500 kB và directive use client của Lucide|Chunk game tải trễ 4,90 MB. Không có lỗi console từ ba lượt E2E cuối. Giữ cảnh báo để theo dõi|
