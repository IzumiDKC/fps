# Đánh giá hình ảnh

## Vòng 1 · kỹ thuật

Tách kiểm tra kỹ thuật khỏi chấm điểm thẩm mỹ. Cả hai lượt do Codex thực hiện. Không có người duyệt bên ngoài. Trình duyệt dùng hồ sơ riêng, 1366×768 cho ảnh chính, 1920×1080 và 2560×1440 cho đo tốc độ. Bài E2E thêm 3440×1440. Không dùng tranh menu để đại diện ảnh chơi. Ảnh trung gian ở iterations là bằng chứng của vòng sửa.

| Mức | Phát hiện và cách xử lý | Trước | Sau |
|---|---|---|---|
| P1 đã sửa | Chốt ngang chắn kính đỏ khi ngắm. Tách thành hai trục ngắn bên hông | [Kính bị che](iterations/reference-ads.jpg) | [Tâm thông](after/ads.jpg) |
| P1 đã sửa | A và B ra khỏi khung radar ở vị trí sinh. Lùi tâm bản đồ theo khoảng cách và ghim điểm ở rìa. Chế độ theo dõi từng hiện HP của người chết. Dùng HP, giáp và vật phẩm của người đang xem | [Theo dõi ở FOV 100](iterations/states-team-spectator.jpg) | [Hai mục tiêu và thông tin Rio](states/team-spectator.jpg) |
| P2 đã sửa | Mặt nạ scope che trạng thái người chơi. Đưa thông tin lên trên viền | [Scope cũ](iterations/after-scope.jpg) | [Scope sau chỉnh](after/scope.jpg) |
| P2 đã sửa | Khớp gối nhô khỏi quần. Điều chỉnh điểm neo. Đường nối từ găng qua túi đeo từng kéo giãn khi giương súng. Tách các vùng theo liên thông dưới nách. Ảnh đầu tiên có lỗi kéo giãn đã bị ghi đè khi chạy lại reference | [Đệm gối cũ](iterations/review-character.jpg) | [Đứng](after/character.jpg) và [ngồi](after/crouched-target.jpg) |
| P2 đã sửa | Lõi khói lộ mặt đa giác. Thay bằng shader lấy mẫu mật độ trên tia nhìn | [Khói cũ](iterations/review-smoke.jpg) | [Khói mới](after/smoke.jpg) |
| P2 đã giảm | Dáng ngã cứng. Nội suy thêm cột sống, đầu, chân và góc súng. Chưa có ragdoll | [Ngã cũ](iterations/after-death.jpg) | [Ngã mới](after/death.jpg) |
| P3 đã sửa | Khung hình nạp thiếu băng đạn, thao tác R ngắn nên đôi lúc bị bỏ qua giữa hai frame. Giữ phím qua nhiều tick và chỉnh vị trí xoay thân súng | [Lượt đầu](iterations/reference-reload.jpg) | [Đang thay băng](after/reload.jpg) |
| P3 đã giảm | Forge thiếu đặc điểm thị giác, mái xưởng tối, mặt đứng lặp. Thêm giá đạn, dải sáng, dầm, cửa, dây và đèn | [Forge](iterations/review-gun13.jpg), [xưởng](iterations/after-map1.jpg), [phố](iterations/after-map2.jpg) | [Forge](after/gun13.jpg), [xưởng](after/map1.jpg), [phố](after/map2.jpg) |

Không phát hiện P0 trong phạm vi kiểm thử. Theo dõi P2 về tải lần đầu, khung chậm và Firefox 1440p. Có thể còn P3 ở giao tiếp cổ tay, ngón cái và hộp tiếp đạn khi nhìn nghiêng, cạnh khói sát sàn và độ lặp của cửa kính. Các cổng bảo mật và vận hành của phiên bản Alpha vẫn theo KNOWN_ISSUES.md.

### Phạm vi xác minh

- Đối chiếu [mốc cũ](before/map0.jpg), [cảng](after/map0.jpg), [góc ngang xưởng](after/side1.jpg), [phố](after/side2.jpg), [góc cao](after/sky2.jpg), [sát vách](states/wall.jpg) và 18 ô trang bị trong [trang ảnh](BEFORE_AFTER.html). Đã mở ảnh cận cảnh qua trình duyệt và xem toàn bộ theo lưới. Kiểm tra bộ lọc radar đồng đội, tỷ lệ, màu đội, vị trí tâm và khả năng đọc chữ. Ở 768p bảng thiết lập cần cuộn, giữ hàng lưu ở đáy.
- [Đi bộ](after/walk.jpg), [chạy](after/move.jpg), [nhảy](after/jump.jpg), [ngồi](after/crouch.jpg), [nạp rỗng khi chạy](states/empty-moving.jpg), [thả súng](after/drop.jpg), [chết](after/death.jpg), [hồi sinh](after/respawn.jpg), [khói](after/smoke.jpg), [choáng](states/flash.jpg) và [vụ nổ](after/explosion.jpg). Kiểm tra theo khung, có [video thao tác](after/clip.webm). Trạng thái được tạo có kiểm soát trong fixture, một số hiệu ứng từ sự kiện chèn ở test server.
- Soát quản lý bộ đệm, bản đồ màu sRGB, bản đồ dữ liệu, giải phóng tài nguyên và khởi tạo dở. Kiểm tra trình duyệt, SQL, mạng và tải bằng [hồi quy](REGRESSION_REPORT.md). Đọc [kết quả hiệu năng](PERFORMANCE_REPORT.md) cùng với mã đo. Chưa kiểm chứng rò rỉ trong phiên liên tục nhiều giờ.

## Vòng 2 · góc nhìn người chơi mới

Đánh giá lại qua ảnh toàn màn hình và góc nghiêng, không dùng số tam giác để chấm mỹ thuật. Cảng có nhận diện tốt nhất nhờ cần cẩu và vỏ tôn. Xưởng có chiều sâu theo nhịp kèo. Phố còn đều ở các mặt đứng xa. Tâm ngắm rõ, bố cục HUD để trống vùng giao tranh. Tay và chuyển động là hai phần còn cần người chơi góp ý trực tiếp.

| Hạng mục | Trọng số | Điểm / 10 | Quan sát |
|---|---:|---:|---|
| Vũ khí | 16% | 8,6 | [Raptor](after/gun7.jpg) có ray, rãnh, kính và khắc. [Forge](after/gun13.jpg) có giá đạn, [Orion](after/gun11.jpg) có kính lớn và cần khóa. Một số thân dùng chung đường bao. |
| Tay | 10% | 7,5 | [Dao](after/gun0.jpg) và [nạp đạn](after/reload.jpg) thấy ngón, găng, vân dệt, vòng cổ tay. Đầu ngón và khớp ngón còn tròn đều. |
| Nhân vật | 10% | 7,6 | [Cận cảnh](after/character.jpg) có mũ, kính, áo giáp, túi và giày phân biệt. Hai đội còn chung dáng người. Tư thế quỳ có lúc giống quỳ cả hai gối. |
| Môi trường | 15% | 8,0 | [Cửa container](after/container.jpg), [xưởng](after/map1.jpg) và [phố](after/map2.jpg) có điểm nhận diện. Bề mặt phẳng và nhịp cửa lặp còn thấy ở xa. |
| Vật liệu | 10% | 8,3 | [Bison](after/gun8.jpg) tách gỗ khỏi thép. [Nền](after/ground.jpg) có dấu lốp và mảng bẩn. Vân 1K lặp khi xem rộng. |
| Ánh sáng và bóng | 10% | 8,1 | [Nắng và kính](after/side2.jpg) có phản xạ và hướng bóng. [Mái xưởng](after/sky1.jpg) sáng rõ. Tiếp xúc ở giày còn nhẹ. |
| Chuyển động | 10% | 7,4 | [Nạp rỗng](states/empty-moving.jpg) có chuyển động tách riêng. [Ngã](after/death.jpg) vẫn mang tính dựng sẵn, tay đỡ không luôn khít ở mọi góc. |
| HUD và UI | 8% | 8,6 | [Mua đồ](after/shop.jpg), [điểm](after/score.jpg), [radar](states/team-spectator.jpg) dễ phân cấp. [Thiết lập](after/settings.jpg) nhiều điều khiển ở độ phân giải thấp. |
| Hiệu ứng | 5% | 7,9 | [Khai hỏa](after/fire.jpg), [nổ](after/explosion.jpg), [khói](after/smoke.jpg) có hình thái khác nhau. Bụi và vỏ đạn còn đơn giản. |
| Đồng bộ | 6% | 8,0 | [Menu](after/menu.jpg), [phòng](after/lobby.jpg) và [trong trận](after/map0.jpg) nhất quán về sắc cam, chữ và tương phản. Độ chi tiết của tranh nền vẫn cao hơn khung hình thực. |

Tổng theo trọng số là **8,029/10**, làm tròn **8,03/10**. Mức thấp nhất 7,4. Đây là tự đánh giá trong phạm vi nội bộ. Mức độ tự nhiên khi điều khiển, độ trễ cảm nhận và thẩm mỹ cần người chơi duyệt.
