# Kết xuất WebFPS

## Ranh giới
- Đơn vị thế giới là mét. Nguồn vật cản là level(map). Mọi mặt trang trí được dựng từ dữ liệu chỉ đọc. Khung hình giữ camera ở eye(body), giữ quy tắc cũ về FOV, bước input và dự đoán. Không dùng tam giác mỹ thuật để quyết định trúng đạn.
- Va chạm và vùng nhận sát thương do simulation quyết định. Chiều cao đứng 1,78 m, ngồi 1,18 m. Đầu và chi tiết ngoài thân di chuyển độc lập nên biên lưới không trùng tuyệt đối hộp sát thương. Mắt ngắm là tâm màn hình. Nòng súng chỉ dùng cho hiệu ứng.
- Chỉ thêm MIME của JPEG, GLB và HDR vào danh sách tệp tĩnh. Model tải từ cùng origin. Không có tải ngoài khi vào trận.

## Bề mặt và ánh sáng
1. art.ts nạp tài sản theo bản đồ sau khi khởi tạo Rapier, tạo WebGL2 riêng cho trận. Bộ nạp nhận GLB và HDR qua Three. Chờ các tác vụ song song kết thúc kể cả khi một tệp lỗi để giải phóng được cả phần nạp dở.
2. kit.ts dùng MeshStandardMaterial và MeshPhysicalMaterial. Màu gốc sRGB và normal OpenGL, ARM tuyến tính gồm AO, roughness, metalness. Kim loại dùng kênh B khi phù hợp. Vải, gỗ và bê tông dùng độ kim loại cố định. Màu đỉnh làm giảm độ sáng sát chân tường và nhấn mép vát. Bề mặt thép được giảm bão hòa trước khi nhuộm sơn. UV theo kích thước, mipmap và lọc dị hướng. Chữ được vẽ vào atlas cục bộ.
3. HDR equirectangular áp dụng qua Scene.environment và PMREM tự động của Three. Ánh sáng trực tiếp dùng đèn định hướng và ánh môi trường hai bán cầu. Bóng PCF cập nhật tối đa khoảng 15 lần mỗi giây. Sương theo khoảng cách và ACES Filmic với exposure 1,04. Mái xưởng, kính phố và sơn ở cảng dùng các tham số riêng. Giữ độ sắc của mục tiêu, không bật bloom, motion blur hay DOF.
4. Tách cảnh thế giới và cảnh tay. Xóa depth giữa hai lượt, tránh việc súng xuyên mặt tường trước camera. Ống ngắm phóng đại dùng camera thế giới, lưới tâm ngắm CSS. Khi theo dõi đồng đội, dùng trạng thái ngắm và trang bị của người đang được xem.

## Mô hình và chuyển động
- armory.ts tạo lưới theo mặt cắt vát, hình tiện tròn, đường bao, khoang ống ngắm và chi tiết cơ khí. Hai mức lưới tách theo ngữ cảnh hiển thị. Thân, cụm nạp và khóa nòng dùng hệ tọa độ riêng. Dùng lại lưới đã tạo trong trận.
- pose.ts gắn xương lên GLB, nối đỉnh theo đường may UV để tách tay khỏi túi đeo, áp trọng số ở khớp. Tính khớp khuỷu theo điểm nắm. Cử động thân dưới, đầu, lưng, ngồi, rơi và tử trận là thủ tục. Đường quét tiết diện elip cho găng, ngón và tay áo. Đồng bộ tư thế nạp bằng tỷ lệ thời gian tải còn lại. Đây là hoạt ảnh thời gian thực, chưa có motion capture.
- world.ts ghép bề mặt theo vật liệu và khu vực, culling của Three và InstancedMesh cho thanh thoát nước. Bóng tiếp xúc dùng mặt nạ dựng sẵn tại lúc nạp, UV và AO vật liệu. Không có bake GI ngoại tuyến hoặc SSAO toàn màn hình.
- effects.ts giữ vòng tái sử dụng 28 dấu tác động, 9 vỏ đạn, tối đa 8 khối khói và 8, 22 hoặc 42 sprite mỗi cảnh. smoke.ts tích phân mật độ theo tia với 13 mẫu và nhiễu nhiều tỷ lệ. Không thay đổi vòng đời grenade phía server.

## Tài nguyên
JPEG dùng cho truyền tải, không phải định dạng nén VRAM. GLB chứa JPEG 2K, bề mặt lặp chủ yếu 1K, atlas 2K. Chưa dùng KTX2, Draco hoặc bộ giải mã ngoài. Shader được chuẩn bị trước cho phần tĩnh, shader biến thể động có thể phát sinh khi đổi súng lần đầu. Bộ nhớ hình học trong báo cáo tính các ArrayBuffer không trùng của scene đang gắn, không bao gồm toàn bộ cache hoặc driver.

Khi rời trận, AbortSignal hủy input và RAF, giải phóng audio, Rapier, material, geometry, skeleton, bóng, texture, ảnh giải mã, context và khóa chuột. Người chơi rời riêng được gỡ khỏi scene và hủy tài nguyên riêng. Vũ khí dùng chung thuộc thư viện của trận. Khi luồng nạp bị hủy, giải phóng dữ liệu khi tác vụ cuối kết thúc. Trình duyệt quản lý HTTP cache.

## Cấu hình mặc định

| Mức | Tỷ lệ | Texture | Bóng | MSAA | AO vật liệu | Lọc | Tầm nhìn |
|---|---:|---|---:|---|---|---:|---:|
| Low | 85% | Màu, ARM chọn lọc | Tắt | Tắt | Tắt | 2× | 65 m |
| Medium | 100% | Thêm normal | 1024 | Tắt | Bật | 4× | 78 m |
| High | 100% | Đầy đủ | 2048 | Bật | Bật | 8× | 95 m |
| Ultra | 100% | Đầy đủ | 4096 | Bật | Bật | 16× | 125 m |

High mặc định cho hồ sơ mới, giới hạn 120 FPS, 24 FPS khi không khóa chuột. Giữ lựa chọn đã lưu của hồ sơ hiện hữu. Mọi mức giữ nguyên người chơi, hitbox, vật cản, thời gian khói và mục tiêu.
