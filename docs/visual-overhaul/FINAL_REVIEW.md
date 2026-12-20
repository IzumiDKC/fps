# WebFPS — Visual Overhaul Report

## 1. Phiên bản trước và sau nâng cấp

Bản gốc 0.1.0-alpha.1, develop tại 0fa911b. Mã bàn giao e4ba8e8 trên nhánh cục bộ feature/realistic-3d-visual-overhaul. Giữ số phiên bản Alpha, protocol 1 và schema 1. Không phát hành, đẩy Git hay bật tự khởi động.

## 2. Phân tích nguyên nhân đồ họa cũ giống Roblox

[Khung hình gốc](before/map0.jpg) có người ghép khối, mặt súng phẳng và ống ngắm đặc. Vật liệu Lambert sau khi gom mesh làm mất phản xạ và độ nhám. Chân tay không có bộ xương, ngồi bằng thu chiều cao. [Kiểm kê ban đầu](BASELINE.md).

## 3. Những thay đổi thực tế đã triển khai

Thay bộ dựng hình bằng PBR, ánh sáng môi trường HDR, ACES, bóng PCF, gương kính, găng có xương, súng nhiều bộ phận, đặc nhiệm và khói thể tích. Làm lại radar, bảng mua, thông tin trận, quan sát và cài đặt. Giữ tranh nền chính, điều chỉnh cách trình bày menu. Có bốn mức đồ họa, mặc định High trên hồ sơ mới. [Kiến trúc và tham số](RENDERING_PIPELINE.md).

## 4. Danh sách model đã thay thế

- Dao Kestrel. Súng ngắn Lynx 9, Fennec và Anvil. Tiểu liên Swift, Vectora và Wasp.
- Súng trường Raptor 4, Bison 7, Saber và Aster. Súng bắn tỉa Orion và Harrier. Shotgun Forge và Twin. Ba lựu đạn phá mảnh, khói và choáng.
- Tay áo, găng, cổ tay, đồng hồ, đặc nhiệm hai đội, trang bị đeo, vật rơi, thiết bị đặt và xe trong nền. Nhân vật và phương tiện dùng GLB. Trang bị dùng lưới nguyên bản dựng từ mã theo thông số riêng và một số chi tiết theo họ, có bản giản lược cho người khác và vật rơi.

## 5. Danh sách map đã nâng cấp

| Bản đồ | Điểm thay đổi |
|---|---|
| [Bến cảng 07](after/map0.jpg) | Cửa, khóa và vỏ tôn có gân, nhãn, cần trục, xe nâng và xe tải ở bến phía ngoài, kho, đường và rãnh thoát nước |
| [Xưởng đúc](after/map1.jpg) | Khung kèo, mái lấy sáng, đèn, dầm, ống dọc, tủ điện và vạch an toàn |
| [Phố cao tầng](after/map2.jpg) | Gạch, kính, ban công, cửa ra vào, mái che, đèn, dây treo và nhựa đường |

Tất cả dùng cùng dữ liệu layout và vật cản như trước. Không thay khu xuất phát, tuyến bot và vị trí mục tiêu.

## 6. Danh sách asset và giấy phép

30 tệp CC0, 27.045.422 byte trên đĩa. Ba GLB của Mint, tám bộ vật liệu và ba HDRI của Poly Haven. [Danh sách, tác giả, liên kết và quyền sử dụng](ASSET_MANIFEST.md). Bản dựng dùng tệp cục bộ.

## 7. Screenshot Before/After

[Mở trang so sánh có thanh kéo](BEFORE_AFTER.html). [Ảnh trước](before/character.jpg), [ảnh sau](after/character.jpg), [video trước](before/clip.webm), [video sau](after/clip.webm). Ảnh chụp trực tiếp từ trình duyệt. Kịch bản có bước đặt nhân vật để lặp lại được góc máy.

## 8. Kết quả benchmark trước và sau

Trên Chrome 159, GTX 1650, 1080p High tại cảng, FPS trung bình từ 118,8 thành 118,4. 1% low từ 59,5 xuống 51,2. Thời gian vào cảng từ 2,07 lên 3,98 giây. Tài nguyên đo lần đầu tăng từ 5,25 lên 27,88 MB. Ở 1440p High mẫu Chrome đạt khoảng 120 FPS tại ba map. Giới hạn 120, mẫu đứng yên 2,5 giây. Trong bài hai hồ sơ chạy song song, Firefox High đạt 69,3 FPS ở 1080p và 50,7 FPS ở 1440p. Nếu dùng Firefox trên máy này, nên thử 1080p Medium. Phép đo một trình duyệt với hai kết nối bổ sung cho kết quả 83,0–96,4 FPS ở mức đó. [Bảng đầy đủ](PERFORMANCE_REPORT.md).

## 9. Kết quả kiểm thử gameplay

34 kiểm thử tự động của bảy tệp Vitest. Bao gồm trạng thái đạn, chuyển động, nhận sát thương, vùng trúng đầu, bot, thiết bị và hồi sinh. Có 15 trận mô phỏng và thử lỗi khi thiếu model. [Hồi quy](REGRESSION_REPORT.md).

## 10. Kết quả multiplayer regression

Thử hai hồ sơ đồng thời trên từng engine, tạo phòng, đổi đội, tái kết nối có token, xem đồng đội và hoàn tất trận. WebSocket thử đến 16 kết nối. SQL chỉ diễn tập trên dữ liệu thử riêng. Không thay đổi code simulation, protocol hay database.

## 11. Kết quả review vòng 1

Sửa đường nối lưới từ tay sang túi, gỡ chốt chắn kính ngắm, kiểm tra tải thất bại và giải phóng WebGL. Điểm A/B và trạng thái người đang xem đã hiển thị đúng trong [kịch bản đặt thiết bị](states/team-spectator.jpg).

## 12. Kết quả review vòng 2

Cảng có hướng nhìn rõ nhất. Phố còn lặp cửa kính. Đã chỉnh đệm gối, tư thế nạp và tử trận, thay lõi khói cứng bằng tích phân mật độ. [Ảnh và phân loại vấn đề](VISUAL_QA.md).

## 13. Visual Quality Score

**8,03/10** theo trọng số yêu cầu, thấp nhất 7,4 ở chuyển động. Đây là đánh giá nội bộ của Codex, hai vòng thực hiện riêng theo tiêu chí kỹ thuật và thẩm mỹ. Chưa có người duyệt độc lập.

## 14. Những hạn chế còn tồn tại

Tải ban đầu nặng hơn. Firefox có khung chậm. Hình dáng găng và tư thế thay hộp đạn dùng chung còn cứng ở vài góc. Tư thế ngã theo xương, chưa dùng ragdoll. Một số phụ kiện có thể chạm xuyên nhau. Cửa xa và cấu trúc nhà có lặp. Bề mặt lặp chủ yếu 1K, chưa có KTX2, GI bake, đo VRAM hay soak hai giờ. [Các cổng còn mở](../../KNOWN_ISSUES.md).

## 15. Hướng dẫn chạy và kiểm tra

Mở BEFORE_AFTER.html trực tiếp trên máy để xem kết quả, không cần máy chủ. Bản production nằm tại apps/client/dist. Để tái kiểm tra tạm thời trong thư mục dự án, dùng pnpm build rồi node tests/visual.ts states Medium. Fixture tự chọn cổng loopback và đóng khi kết thúc. Dùng pnpm cleanup:test sau khi mọi fixture đã xong. Chỉ khi muốn chơi thủ công, pnpm start mở [địa chỉ cục bộ](http://127.0.0.1:3100), Ctrl+C để dừng. Máy chủ chơi thử đang tắt theo yêu cầu. [Biên bản kiểm tra và dọn tài nguyên](verification.txt).

## 16. Kết luận bàn giao

**APPROVED FOR USER VISUAL REVIEW**. Bản Alpha sẵn sàng để người dùng xem và nhận xét. Các điều kiện phát hành chính thức vẫn được theo dõi riêng.
