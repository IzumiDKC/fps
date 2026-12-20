# Hợp đồng giao diện
Điểm vào main.tsx, menus.tsx và Hud.tsx. theme.css cung cấp --accent, --title, --bg, --line và --text. hud.css giới hạn trong màn hình chơi. Chỉ gọi session.send với Packet hoặc action, đọc trạng thái theo sự kiện update và leave. Không sửa trực tiếp state của server. Giữ canvas ổn định khi state đổi. Không đưa logic trận, SQL hoặc requestAnimationFrame vào React.

Luồng chính gồm hồ sơ khách, cài đặt, tìm/tạo, phòng chờ, tải bản đồ, khóa chuột, HUD, bảng điểm, mua, tạm rời điều khiển và kết quả. Luôn có đường rời phòng. Nút cần nhãn, trạng thái disabled, focus thấy rõ. Giữ phông hỗ trợ tiếng Việt và kiểm tra ảnh ở 1366, 1920, 2560, 3440. Handoff chỉ khi có chỉ thị mới.
