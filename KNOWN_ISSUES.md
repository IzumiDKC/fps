# Giới hạn tại 0.1.0-alpha.1
Mục tiêu của bản này là chơi và đo trên máy phát triển. Còn thiếu điều kiện phát hành Stable. Chưa công bố Internet.

| Ưu tiên | Vấn đề | Kiểm tra hoặc hướng xử lý |
|---|---|---|
|P1 trước khi mở rộng|Login SQL được chỉ định có quyền sysadmin. Bí mật đã xuất hiện trong chat. HTTP/WS nội bộ, guest token chỉ trên thiết bị. Chưa có auth production và giới hạn tạo guest theo IP|Đổi bí mật cục bộ, tách login tối thiểu, HTTPS/WSS và phân quyền. Xem docs/SECURITY.md|
|P1 trước phát hành|Server restart làm mất trận đang chạy. Guest, settings, lịch sử và hàng đợi còn phụ thuộc file/browser. Chưa có phục hồi từ riêng DB, đồng bộ settings, quản trị ban/audit đầy đủ. Nếu mất quyền ghi đĩa, trận chưa ghi có thể mất khi người cuối rời phòng|Thêm phục hồi, giám sát hàng đợi, chính sách lưu và kiểm thử sự cố đĩa|
|P2|Firefox 1440p High với hai hồ sơ trung bình 50,7 FPS, 1% low 30,0. Mẫu một trình duyệt tại ba map đạt 58,8–59,8 FPS|Đo nhiều lượt dài, profiler GPU và thử các mức đồ họa|
|P2|Tầm nhìn trực tiếp giữa một số spawn. Bot trên mesh ô đơn tầng, hành vi và cân bằng chưa kiểm chứng đủ|15/64 cặp nhìn thẳng ở Bến cảng và Xưởng, 9/64 ở Phố. Nghiệm thu với người thật trước khi khóa bố cục|
|P2|Hitbox theo chiều cao, chuyển động thủ tục, một số mẫu dùng chung thân, tay có thể chạm xuyên báng và phần kiến trúc xa còn lặp|Xem [kiểm tra hình ảnh](docs/visual-overhaul/VISUAL_QA.md), duyệt trực tiếp và đo thêm trên thiết bị khác|
|P2|Thời gian vào cảng tăng sau khi dùng GLB và HDR. 1% low biến động khi mới vào trận. Chưa đo VRAM hoặc tải liên tục nhiều giờ|Xem [bảng đo](docs/visual-overhaul/PERFORMANCE_REPORT.md). Xem xét KTX2 và streaming ở đợt tối ưu kế tiếp|
|P2|Snapshot JSON toàn phòng, xử lý va chạm giữa người chơi và che giấu thông tin đối thủ còn hạn chế. Chưa kiểm chứng công bằng khi bắn cùng tick, clock sync tuyệt đối và burst input trên WAN|Test ma trận mục 17, giới hạn dữ liệu client, đo lệch dự đoán và tải nhiều phòng|
|P2|Chỉ chat trong phòng chờ, chỉ tùy chỉnh một số phím. Chưa kiểm tra đủ Alt+Tab, fullscreen, tải lại, pointer lock lặp lại và thiết bị thật|MANUAL_VERIFICATION_REQUIRED. Bài Firefox từng có timeout, lần cuối cả ba engine đạt|
|P2|Soak 90 giây, thiếu 2 giờ. Chưa diễn tập chuyển host DB, schema cũ, pool exhaustion, tải 10 máy thật và mạng LAN vật lý|Mục 16–18, 24 chưa đóng|
|P3|Vite báo chunk hơn 500 kB và directive use client của Lucide|Chunk game tải trễ 4,90 MB. Không có lỗi console từ ba lượt E2E cuối. Giữ cảnh báo để theo dõi|
