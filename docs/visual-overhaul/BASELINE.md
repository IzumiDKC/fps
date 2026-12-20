# Mốc đối chiếu
develop, 0fa911b, 0.1.0-alpha.1. Cây làm việc sạch khi bắt đầu. Nhánh feature/realistic-3d-visual-overhaul. Không có ảnh riêng trong tệp đính kèm. Mốc là ảnh từ chính bản dựng trước thay đổi ở [before](before), gồm video clip.webm và High.json.

- apps/client/art.ts, part, weapon, soldier, environment dùng khối cơ bản, không có rig. batch đổi sang Lambert, mất phản xạ và độ nhám. Tay ghép vào camera trong engine.ts. Crouch co trục Y. Đồ nhặt chỉ là dấu vàng.
- Sàn có màu tự tạo. Vách tôn phẳng. Thiếu chi tiết dẫn hướng, đường chân trời, tiếp xúc mặt đất, chuyển động thay băng và độ tương phản giữa vải với thép.
- engine.ts bật BasicShadowMap. HUD bật bộ đếm mặc định. Không thay toán học bắn, vật lý, mạng, SQL hoặc tiến trình máy chủ chính.
- Chrome 159, GTX 1650, 1366×768 để chụp. Tại cảng 1080p, 118,8 FPS và 59,5 FPS 1% low trong mẫu 2,5 s, 26 draw calls, 21.380 tam giác theo bộ đếm cũ, 5.245.260 byte Resource Timing. Không có số VRAM tin cậy.
