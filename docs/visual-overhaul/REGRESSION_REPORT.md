# Hồi quy bản đồ họa

Mốc mã trò chơi e4ba8e8 trên feature/realistic-3d-visual-overhaul. Dựng production bằng Vite. Chạy pnpm verify trên Windows, kiểm tra thêm bằng các lệnh riêng dưới đây. [Đầu ra chọn lọc](verification.txt). Trạng thái và phạm vi dưới đây dành cho kiểm thử tại máy phát triển ngày 20/12/2026.

## Tính đúng đắn

| Phạm vi | Cách kiểm tra và kết quả |
|---|---|
| Luật và dữ liệu | git diff 0fa911b trên packages và database rỗng. Bên apps/server chỉ thêm ba MIME. Phiên bản, protocol, SQL schema, mô phỏng và dữ liệu nghiệp vụ được giữ nguyên. |
| Di chuyển và va chạm | Vitest kiểm giới hạn vận tốc, hướng chéo, biên, ngã, đứng dậy dưới trần và bậc 21 cm. Các ảnh sát tường, ngồi và nhảy bổ sung kiểm tra hiển thị. |
| Đạn và vùng trúng | Kiểm tra bắn đúng thời gian, không bắn khô, sát thương, giáp, phe, nạp, đổi, thả và nhặt. presentation.test.ts dùng Orion bắn thật trong mô phỏng ở hai tư thế, xác nhận headshot, tử trận và hồi sinh. Kiểm tra cắt nạp do đổi súng và mất mạng sống. |
| Bản đồ và bot | Navigation kiểm đường từ hai vùng xuất phát đến cả hai điểm trên từng map. [Mô phỏng cân bằng](../testing/evidence/balance.json) gồm ba bản đồ nhân năm chế độ. Tầm nhìn trực tiếp từ spawn vẫn là vấn đề cũ. |
| Kết thúc và vòng | Kiểm tra đóng băng đầu vòng, mua, đặt, gỡ, hẹn giờ, đảo vai và hiệp. E2E đi qua bảng kết quả, lịch sử, rời phòng, vào trận bot và mua Orion. |
| Mạng | WebSocket với 2, 4, 10 và 16 kết nối, quay lại bằng token, RTT mô phỏng 50, 100 và 150 ms. Thử hai hồ sơ mỗi engine. [Tải máy chủ](../testing/evidence/server.json) có 2.400 tick ở từng mức 10 và 16. |
| Kết xuất | [Ba engine](../testing/evidence/browsers.json), đo màu, lỗi WebGL, HTTP, console, khóa chuột và thay đổi độ phân giải. Cập nhật chữ ký menu và game sau khi xem bản mới. Không nới ngưỡng sai lệch. Ảnh gốc vẫn ở before và lịch sử Git. |
| SQL | Chạy migration-test riêng với Test và Clone có GUID độc lập. Đã kiểm tra lặp, rollback, Unicode, offset, backup COPY_ONLY và VERIFYONLY, khôi phục, CHECKDB, tám bảng và thử ghi lại khi kết nối lỗi. Lỗi SQL được tạo chủ đích trong bài thử retry. Không dùng dữ liệu chơi thật. |

## Kiểm tra bổ sung

- node tests/visual.ts states Medium kiểm thao tác đổi đội qua lại trong sảnh, FOV 100°, di chuyển khi băng rỗng, cắt nạp bằng phím 2, ngắm sát tường, choáng và theo dõi đúng đồng đội. [Kết quả](states/Medium.json).
- node tests/visual.ts after tạo ảnh và đo ở ba map qua Chrome với hai khách WebSocket. Đặt tọa độ đồng bộ qua fixture, đặt vật phẩm bằng trade và kích hoạt một số sự kiện như sát thương hoặc vụ nổ ngay trên bản thử. Đây là kiểm tra trình bày, không dùng thay bài thử bắn và mạng. Đo bổ sung bằng node tests/visual.ts bench Medium firefox và node tests/visual.ts bench High firefox. Bản trước và sau có khác biệt về nhịp nhấn phím và khung bắt hiệu ứng.
- node tests/visual-lifecycle.ts giữ một yêu cầu GLB trong lúc rời phòng, trả chủ động HTTP 404 cho lần sau rồi vào và ra ba trận. Xác nhận phòng được thu hồi, canvas biến mất, ba sự kiện mất context và không có exception chưa xử lý. [Dữ liệu](lifecycle.json).
- node tests/gallery.ts mở HTML từ ổ đĩa, kiểm 44 lựa chọn so sánh, giải mã ảnh, di chuyển thanh bằng phím và mở metadata hai video WebM. Một số lựa chọn cùng ảnh vì vừa thuộc nhóm so sánh vừa thuộc danh mục vũ khí.
- node scripts/maintenance/visual-inventory.mjs kiểm băm, định dạng ảnh và lưới hai mức của đủ 18 trang bị. Không cần tải lại qua mạng.

## Giới hạn

Không khẳng định mọi khung hình ở mọi góc đều hết giao cắt, hay độ trùng tuyệt đối giữa lưới và hitbox. Không diễn tập WAN, nhiều thiết bị vật lý, bộ nhớ GPU qua phiên hai giờ, duyệt mỹ thuật bên ngoài hoặc xác minh khả năng phát hành công khai. Bằng chứng ở đây chỉ cho các ca đã chạy.
