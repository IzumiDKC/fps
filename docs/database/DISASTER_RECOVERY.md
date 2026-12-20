# Sự cố dữ liệu
- Khi SQL mất kết nối, giữ server và .runtime/store an toàn. Kiểm tra db:check, dung lượng và quyền. Worker thử lại mỗi 5 giây, không đánh dấu .sent khi lệnh thất bại. Tồn đọng lâu thì dừng nhận trận, sao lưu kho và điều tra.
- Khi hết dung lượng hoặc không ghi được file, ngừng nhận trận ngay, giữ tiến trình, giải phóng dung lượng được phép. Nếu server dừng trước khi ghi bền có thể mất kết quả. Chưa có đảm bảo phục hồi trận đang chơi.
- Khi mất DB, đóng writer, xác minh backup mới nhất, restore clone, đối chiếu, rà xem trận nào có trong kho nhưng thiếu ở DB. Đối chiếu theo matchId và nickname, timestamps, team, weapon stats. Replay qua DAL trên clone, xác minh rồi mới cắt chuyển. Không xóa dấu .sent hàng loạt.
- Khi đích đã nhận ghi, đóng cả hai writer, giữ backup của cả hai, đối chiếu GUID phát sinh và xung đột, replay phần thiếu vào một đích đã chọn. Đừng rollback mù. Chỉ chuyển sau khi đối chiếu lại. Chưa cam kết RTO hay RPO.
