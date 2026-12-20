# Backup và restore
Chạy ở thư mục gốc. Tệp do SQL Server ghi trên máy SQL. Chọn một đường dẫn mới, tuyệt đối, có quyền và dung lượng đã kiểm tra. Bản sao chứa dữ liệu thật phải ở ngoài Git và được bảo vệ.

```powershell
pnpm db:check
pnpm db:backup -File D:\SQLDATA\Backup\WebFPS-copy01.bak
pnpm db:restore -File D:\SQLDATA\Backup\WebFPS-copy01.bak -Target WebFPS_Clone_check01
pnpm db:compare -Target WebFPS_Clone_check01
```

Backup dùng [COPY_ONLY](https://learn.microsoft.com/en-us/sql/relational-databases/backup-restore/copy-only-backups-sql-server), CHECKSUM và [VERIFYONLY](https://learn.microsoft.com/en-us/sql/t-sql/statements/restore-statements-verifyonly-transact-sql). Restore đích mới, đúng một data file và một log file, MOVE sang đường dẫn mặc định, không REPLACE. Kiểm tra CHECKDB và so dữ liệu theo bảng. Không chỉ dựa vào VERIFYONLY. db:export và db:import tương đương backup và restore native, không chuyển DBMS. Đối chiếu cần hai database trên cùng instance hoặc so hai đầu ra db:verify khi khác instance.

Thử tự động bằng db:migration-test. Ví dụ clone thủ công được giữ cho quản trị viên đối chiếu. Không tự xóa clone hay nguồn. Sao lưu cả .runtime/store sau khi dừng ghi. Không commit backup. Lịch backup tự động và mã hóa lưu trữ cần do đơn vị vận hành cấu hình.
