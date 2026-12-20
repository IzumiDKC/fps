# Schema 1
Migration 001_core.sql bất biến. SchemaVersions lưu số thứ tự, SHA-256 và UTC. Runner kiểm tra thứ tự và digest trước replay từng migration. Không auto-sync, không hạ schema tự động. Thêm file mới dạng 002_ten.sql, một batch không GO.

Players định danh UUID, nickname Unicode, settings JSON tùy chọn, rating và counters. Identities có khóa provider/subjectId. Matches dùng UUID kết quả và datetimeoffset(3), đội đỏ/xanh và bên thắng. Results khóa ghép trận/người, FK hai phía, chỉ mục người chơi. WeaponStats khóa ghép người/súng. Bans và AdminAudit giữ identity số. Schema hỗ trợ identity, settings, ban, audit, việc tích hợp quản trị chưa xong.

result.sql đọc JSON qua tham số nvarchar, XACT_ABORT và transaction. UPDLOCK, HOLDLOCK bảo vệ idempotency theo matchId. Lần replay bỏ qua kết quả đã có. Thống kê chỉ cho người thật, rating alpha cộng kills trừ deaths. Không ghi vị trí. Không đổi thứ tự ID vũ khí khi nâng cấp.
