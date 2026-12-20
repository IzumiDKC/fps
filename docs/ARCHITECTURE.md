# Kiến trúc
Một tiến trình Node phục vụ HTTP và upgrade /game. `apps/server/server.ts` mở và đóng listener, giới hạn vòng bù tick và chuyển việc ghi SQL sang tiến trình PowerShell ngoài mô phỏng. `lobby.ts` ghép session vào phòng và lọc hành động phía host. Không giữ trạng thái phòng toàn cục phía client.

`packages/game-config` chứa vũ khí, map, spawn và quy tắc. `shared` định nghĩa kiểu và vector. `protocol` kiểm tra dữ liệu đầu vào bằng Zod. `simulation` tách controller Rapier, chiến đấu, điều hướng và vòng đời trận. Mỗi phòng sở hữu World riêng. Thu hồi khi rời hết hoặc hết hạn kết nối lại. Tọa độ tính bằng mét, y hướng lên, yaw 0 nhìn về -z.

`apps/client/main.tsx` chuyển màn hình, `menus.tsx` và `Hud.tsx` hiển thị snapshot, `session.ts` sở hữu socket. Engine chạy requestAnimationFrame, tích lũy bước cố định, dự đoán lại từ ack, nội suy người khác. `art.ts` tạo renderer và nạp thư viện. Thư mục visual/ sinh môi trường, bộ xương và vũ khí theo [quy trình dựng hình](visual-overhaul/RENDERING_PIPELINE.md). `audio.ts` quản lý AudioContext. AbortSignal hủy input, frame, WebGL và WASM.

`packages/database` ghi JSON ra file trung gian, flush và rename, quét các bản ghi chưa có dấu .sent. `database/scripts` bảo vệ transaction theo GUID. Ghi đĩa và đọc lịch sử còn đồng bộ trong tiến trình server, cần đo khi lịch sử lớn. Không có query SQL mỗi tick. Để chạy nhiều process cần kho session, matchmaking và hàng đợi thống nhất. Không khởi động hai writer cùng thư mục.
