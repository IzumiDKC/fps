# Biên an toàn
Bản nội bộ. Không công khai Internet. /game kiểm tra origin trên trình duyệt, schema strict, giới hạn kích thước/tần suất và host theo socket. Thư mục tĩnh chỉ cho index, notices và asset build. Tên file dữ liệu do server sinh. SQL dùng tham số cho payload. Kiểm thử cô lập không ghi database nghiệp vụ.

Đã xác nhận login được chỉ định có quyền [sysadmin](https://learn.microsoft.com/en-us/sql/relational-databases/security/authentication-access/server-level-roles). Cần tách quyền quản trị và ghi kết quả trước vận hành rộng. Không tự sửa account. Đổi bí mật đã lộ qua kênh trao đổi rồi chạy lại pnpm db:secret tại máy. Không đưa mật khẩu vào tham số shell, báo cáo hay frontend. Không chuyển file DPAPI sang máy khác.

Trước Internet cần HTTPS/WSS, xác thực, chính sách khôi phục và thu hồi guest token, bảo vệ chống tạo phiên ồ ạt, quyền tối thiểu, lọc snapshot, bảo vệ mạng và đánh giá dữ liệu cá nhân. Cấu hình/mật khẩu phòng chỉ dùng nội bộ. Không dùng lại mật khẩu tài khoản. Không có bằng chứng kiểm toán độc lập từ bên ngoài.
