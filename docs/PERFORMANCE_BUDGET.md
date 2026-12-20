# Ngân sách hiệu năng
Mục tiêu 60 FPS tương ứng 16,67 ms/frame tại 1080p và 1440p. Máy mạnh hướng tới 120–144 FPS. Tick 40 Hz tương ứng 25 ms. Room 10 vị trí, stress 16. Tải ban đầu dưới 30 MB.

Xem docs/testing/evidence/browsers.json và server.json. Máy i5-11400H, GTX 1650 và iGPU Intel, Node 24.12. Chrome/Edge báo ANGLE D3D11, Firefox có thể che thông tin card. Hai profile headless cùng máy, TDM Bến cảng, khóa chuột ở cửa sổ đo, bật bóng và khử răng cưa, scale 100%, giới hạn 120. Mỗi cửa sổ đo khoảng 2 giây sau resize. average lấy 1000 chia thời gian trung bình giữa lần gọi render, low dùng trung bình 1% thời gian dài nhất. p95 và p99 tính bằng ms. raf là nhịp callback riêng. Không xem đây là số đo GPU hay kết luận tải bền vững. load là thời gian điều hướng menu.

Benchmark server có 1 người đứng và 9/15 bot, chạy tăng tốc 2400 bước mỗi lượt. Mean, p95, p99 là thời gian simulation, không gồm serialize. CPU và heap ghi theo process. network dùng 1 socket và 9 bot, tính byte payload JSON và RTT ứng dụng. Không suy ra 10 máy thật từ số này. Cần GPU timer khi hỗ trợ, phân tích spike, bandwidth đa phòng, vùng 1% thấp và soak trước release.
