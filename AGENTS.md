# WebFPS
Đọc PROJECT_STATE.md, NEXT_SESSION.md và docs/PRODUCT_REQUIREMENTS.md (chỉ thị gốc, gồm quy trình bắt buộc và biểu mẫu). Chỉ Codex. Giữ nguyên công việc người dùng. Git local develop, Conventional Commits. Không publish, push, merge main hay mở Internet. Không sao chép tài sản thương mại. Giữ UI tách khỏi luật, server quyết định kết quả.

## Hình ảnh
Khi chỉnh phần kết xuất, đọc docs/visual-overhaul/RENDERING_PIPELINE.md. Đối chiếu docs/visual-overhaul/BEFORE_AFTER.html với ảnh gốc 0fa911b. Tệp nhập có nguồn, giấy phép và băm trong assets/visual-sources.json. Dùng fixture tách biệt cho ảnh và đo hiệu năng. Không để máy chủ tự chạy sau kiểm thử.

## Test Resource Lifecycle & Cleanup
Chỉ test trong phạm vi được phép. Dùng mã hiện tại, môi trường độc lập, mã phiên và sổ tài nguyên gồm đường dẫn/PID, chủ sở hữu, mục đích, trạng thái. Review cả teardown khi khởi tạo dở, lỗi, hủy và thoát sớm. Ghi thiếu sót của agent khác, chỉ sửa khi được phép.
Dùng finally. Lưu bằng chứng cần thiết, dừng đúng tiến trình, đóng kết nối và xóa đúng tài nguyên của phiên đã xác thực. Không xóa source, cấu hình, Git, cache chung, bộ nhớ agent, DB nghiệp vụ hay tài nguyên phiên khác. Không wildcard Temp. Tồn dư cũ chỉ xử lý sau khi xác minh chủ sở hữu, đã kết thúc, không hoạt động/phụ thuộc và được phép. Khi lỗi chỉ giữ dữ liệu gỡ lỗi cần thiết, ghi lý do và hạn tối đa 7 ngày, kiểm tra lại an toàn trước xóa.
Xác minh lại tài nguyên và bằng chứng. Nếu chưa rõ hoặc còn tồn đọng báo PARTIAL. Báo cáo đúng một lần Test Status (PASS/FAIL/NOT RUN), Cleanup Status (COMPLETED/PARTIAL/NOT APPLICABLE), Temporary Resources Removed, Retained Artifacts, Cleanup Issues. Không tuyên bố hoàn tất chỉ vì test PASS.
Không tiết lộ bí mật, không đổi SQL Server/firewall. Test phá hủy chỉ trên bản sao do test tạo với định danh được kiểm tra độc lập. Không tự chuyển phiên bản khi còn blocker.
