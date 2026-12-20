# Hiệu năng trình duyệt

Chrome 159 headless, WebGL2 ANGLE D3D11 trên GeForce GTX 1650, Core i5-11400H, RAM hệ thống 25,52 GB, Windows. Máy chủ vòng lặp cục bộ không SQL. Một trình duyệt và hai người chơi WebSocket có vị trí đặt trước. Cảnh đứng yên, FOV 76°, khóa chuột, giới hạn 120 FPS. Mỗi mẫu 2,5 giây sau 0,7 giây ổn định. Thứ tự cảng, xưởng, phố, mỗi map 1080p rồi 1440p. Low có tỷ lệ nội bộ 85%, các mức còn lại 100%.

## Kết quả

- 1080p Medium đạt trung bình 118,4–120,0 FPS. High đạt 118,4–120,0 FPS. 1440p High đạt 120,0 FPS trong các mẫu ngắn. Ở cảng 1080p High, 1% low thay đổi từ 59,5 thành 51,2. Không suy diễn tốc độ khi bỏ giới hạn, khi chơi đông người hay khi nổ nhiều hiệu ứng.
- Ở cảng High, từ nút bắt đầu qua tải tài sản và thao tác khóa chuột cần 3983 ms, trước đây 2066 ms. Tăng 1917 ms. Có chờ cố định của kịch bản trong cả hai. Resource Timing lần đầu tăng từ 5,25 lên 27,88 MB. Có chi phí tải và giải mã thật.
- Máy đếm thời gian RAF của các lượt thực sự được vẽ. 1% low là nghịch đảo trung bình thời lượng nhóm 1% khung chậm nhất, làm tròn số khung lên. p95 và p99 lấy theo thời lượng khung. Đếm lượt vẽ và tam giác là một lần đọc renderer.info của hai cảnh, có thể trùng lượt cập nhật bóng. Không dùng chúng làm số trung bình hay GPU timer.

| Mức | Bản đồ | p | FPS | 1% low | ms TB | p95 ms | p99 ms | Lượt vẽ | Tam giác |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Gốc | Bến cảng 07 | 1080 | 118,8 | 59,5 | 8,4 | 8,4 | 8,5 | 26 | 21380 |
| Gốc | Bến cảng 07 | 1440 | 120,0 | 117,6 | 8,3 | 8,4 | 8,5 | 26 | 21380 |
| Gốc | Xưởng đúc | 1080 | 120,0 | 114,9 | 8,3 | 8,5 | 8,5 | 32 | 33240 |
| Gốc | Xưởng đúc | 1440 | 120,0 | 117,6 | 8,3 | 8,5 | 8,5 | 22 | 18300 |
| Gốc | Phố cao tầng | 1080 | 120,0 | 117,3 | 8,3 | 8,5 | 8,5 | 20 | 16928 |
| Gốc | Phố cao tầng | 1440 | 120,0 | 117,2 | 8,3 | 8,5 | 8,5 | 20 | 16928 |
| Low | Bến cảng 07 | 1080 | 118,8 | 59,3 | 8,4 | 8,5 | 8,6 | 100 | 199546 |
| Low | Bến cảng 07 | 1440 | 120,0 | 117,3 | 8,3 | 8,5 | 8,5 | 100 | 199546 |
| Low | Xưởng đúc | 1080 | 120,0 | 117,6 | 8,3 | 8,5 | 8,5 | 96 | 141398 |
| Low | Xưởng đúc | 1440 | 120,0 | 116,7 | 8,3 | 8,5 | 8,5 | 96 | 141398 |
| Low | Phố cao tầng | 1080 | 120,0 | 117,3 | 8,3 | 8,5 | 8,5 | 98 | 169682 |
| Low | Phố cao tầng | 1440 | 120,0 | 116,3 | 8,3 | 8,5 | 8,6 | 98 | 169682 |
| Medium | Bến cảng 07 | 1080 | 118,4 | 50,9 | 8,4 | 8,5 | 8,6 | 100 | 199546 |
| Medium | Bến cảng 07 | 1440 | 120,0 | 116,3 | 8,3 | 8,5 | 8,6 | 100 | 199546 |
| Medium | Xưởng đúc | 1080 | 120,0 | 117,3 | 8,3 | 8,5 | 8,5 | 96 | 141398 |
| Medium | Xưởng đúc | 1440 | 120,0 | 117,3 | 8,3 | 8,4 | 8,5 | 96 | 141398 |
| Medium | Phố cao tầng | 1080 | 120,0 | 117,3 | 8,3 | 8,5 | 8,5 | 98 | 169682 |
| Medium | Phố cao tầng | 1440 | 120,0 | 117,2 | 8,3 | 8,5 | 8,5 | 162 | 281906 |
| High | Bến cảng 07 | 1080 | 118,4 | 51,2 | 8,4 | 8,4 | 8,5 | 169 | 393474 |
| High | Bến cảng 07 | 1440 | 120,0 | 116,6 | 8,3 | 8,5 | 8,5 | 100 | 199546 |
| High | Xưởng đúc | 1080 | 120,0 | 117,6 | 8,3 | 8,4 | 8,5 | 162 | 244254 |
| High | Xưởng đúc | 1440 | 120,0 | 117,6 | 8,3 | 8,5 | 8,5 | 96 | 141398 |
| High | Phố cao tầng | 1080 | 120,0 | 117,3 | 8,3 | 8,4 | 8,5 | 98 | 169682 |
| High | Phố cao tầng | 1440 | 120,0 | 117,6 | 8,3 | 8,5 | 8,5 | 98 | 169682 |
| Ultra | Bến cảng 07 | 1080 | 118,8 | 59,5 | 8,4 | 8,5 | 8,5 | 100 | 199546 |
| Ultra | Bến cảng 07 | 1440 | 120,0 | 117,3 | 8,3 | 8,5 | 8,5 | 100 | 199546 |
| Ultra | Xưởng đúc | 1080 | 120,0 | 116,6 | 8,3 | 8,5 | 8,5 | 96 | 141398 |
| Ultra | Xưởng đúc | 1440 | 120,0 | 117,6 | 8,3 | 8,5 | 8,5 | 96 | 141398 |
| Ultra | Phố cao tầng | 1080 | 120,0 | 116,7 | 8,3 | 8,5 | 8,5 | 98 | 169682 |
| Ultra | Phố cao tầng | 1440 | 120,0 | 117,6 | 8,3 | 8,5 | 8,5 | 98 | 169682 |

## Hai hồ sơ trình duyệt cùng chạy

Phòng E2E riêng, mỗi engine có hai hồ sơ, mức High. Thời lượng lấy mẫu khoảng 2 giây. Tải cảnh và số nhân vật khác bài so sánh tĩnh. Firefox trả tên GPU đã làm mờ. Không dùng chuỗi đó để suy ra máy khác.

| Trình duyệt | FPS 1080p | 1% low | FPS 1440p | 1% low |
|---|---:|---:|---:|---:|
| chrome 159.0.8154.108 | 120,0 | 116,7 | 120,0 | 117,2 |
| msedge 159.0.4402.72 | 120,0 | 117,6 | 120,0 | 117,6 |
| firefox 162.0.1 | 69,3 | 33,3 | 50,7 | 30,0 |

## Firefox theo mức đồ họa

Cùng kịch bản một trình duyệt và hai WebSocket như Chrome. Chạy node tests/visual.ts bench Medium firefox và node tests/visual.ts bench High firefox. [Dữ liệu Medium](bench/firefox-Medium.json) và [dữ liệu High](bench/firefox-High.json).

| Mức | Bản đồ | FPS 1080p | 1% low | FPS 1440p | 1% low |
|---|---|---:|---:|---:|---:|
| Medium | Bến cảng 07 | 83,0 | 27,7 | 59,8 | 40,0 |
| Medium | Xưởng đúc | 96,4 | 40,0 | 58,0 | 29,0 |
| Medium | Phố cao tầng | 92,0 | 45,0 | 57,0 | 25,1 |
| High | Bến cảng 07 | 78,9 | 30,0 | 59,8 | 40,0 |
| High | Xưởng đúc | 88,8 | 51,4 | 58,8 | 34,3 |
| High | Phố cao tầng | 93,6 | 45,0 | 58,8 | 34,3 |

## Tải và bộ nhớ tại 1080p

Số byte nội dung tải cộng dồn theo Resource Timing trong một tab. Có thể đếm lại tài nguyên qua các lần chuyển bản đồ. Heap là ảnh chụp JS, chịu ảnh hưởng của GC. Buffer là kích thước các mảng lưới đang gắn duy nhất. Texture và geometry là số đối tượng do Three thống kê. Trình duyệt không cho biết chính xác tổng VRAM. Dấu gạch biểu thị mốc cũ thiếu bộ đếm. Không có phép đo bộ nhớ GPU thật, soak nhiều giờ hay tải mạng WAN.

| Mức | Bản đồ | Vào trận ms | Nội dung MB | JS MB | Buffer MB | Texture | Geometry |
|---|---|---:|---:|---:|---:|---:|---:|
| Gốc | Bến cảng 07 | 2066 | 5,2 | 28,6 | — | — | — |
| Gốc | Xưởng đúc | 1147 | 5,2 | 50,5 | — | — | — |
| Gốc | Phố cao tầng | 1048 | 5,2 | 36,4 | — | — | — |
| Low | Bến cảng 07 | 3555 | 18,0 | 49,0 | 20,0 | 30 | 95 |
| Low | Xưởng đúc | 1931 | 21,5 | 56,0 | 15,5 | 24 | 91 |
| Low | Phố cao tầng | 2140 | 25,8 | 65,9 | 19,4 | 25 | 93 |
| Medium | Bến cảng 07 | 3853 | 21,8 | 56,8 | 20,0 | 38 | 96 |
| Medium | Xưởng đúc | 2058 | 25,3 | 59,1 | 15,5 | 32 | 91 |
| Medium | Phố cao tầng | 2164 | 32,1 | 68,8 | 19,4 | 34 | 95 |
| High | Bến cảng 07 | 3983 | 27,9 | 74,2 | 20,0 | 42 | 96 |
| High | Xưởng đúc | 2124 | 31,4 | 64,2 | 15,5 | 36 | 91 |
| High | Phố cao tầng | 2280 | 38,7 | 71,5 | 19,4 | 39 | 95 |
| Ultra | Bến cảng 07 | 3909 | 25,3 | 49,6 | 20,0 | 42 | 96 |
| Ultra | Xưởng đúc | 2097 | 28,8 | 59,1 | 15,5 | 36 | 91 |
| Ultra | Phố cao tầng | 2490 | 36,1 | 68,6 | 19,4 | 39 | 95 |

[Bản gốc](before/High.json) · [Low](bench/Low.json) · [Medium](bench/Medium.json) · [High](after/High.json) · [Ultra](bench/Ultra.json) · [Các engine ở bộ E2E](../testing/evidence/browsers.json)

Chạy pnpm build, node tests/visual.ts after và node tests/visual.ts bench Medium, Low hoặc Ultra trong các lệnh riêng. Dùng node scripts/maintenance/visual-report.mjs để lập bảng. Các ghi chú phân tích trên là của lần đo ngày 20/12/2026. Dùng node tests/gallery.ts để xác minh ảnh và video đã lưu.
