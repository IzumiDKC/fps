# Backlog theo tính năng
Các ô trống chưa đạt toàn bộ Definition of Done, kể cả chức năng đã có trong alpha. Xem PROJECT_STATE.md, báo cáo release và ROADMAP.md cho trạng thái triển khai, bằng chứng và phiên bản đích.
## 7. DATABASE VÀ BẢO TOÀN DỮ LIỆU



### 7.1. Database hiện tại

Dùng SQL Authentication đúng instance. Kiểm tra từng vị trí dưới đây không chứa secret. Chỉ DPAPI hoặc biến môi trường ở backend được chứa thông tin đăng nhập.

- [ ] Source code.
- [ ] Git.
- [ ] AGENTS.md.
- [ ] README.
- [ ] Documentation.
- [ ] Log.
- [ ] Screenshot.
- [ ] Test report.
- [ ] Client bundle.
- [ ] Command history.
- [ ] Handoff file.
### 7.2. Thiết kế lưu trữ

Với mỗi loại dữ liệu, ghi Unicode, đọc lại sau restart, kiểm tra ràng buộc và replay GUID hai lần không thay tổng. Nghiệm thu cần cả ứng dụng và SQL, không chỉ DDL.

- [ ] Player profiles.
- [ ] Account identities.
- [ ] Player settings.
- [ ] Player statistics.
- [ ] Match history.
- [ ] Match results.
- [ ] Team results.
- [ ] Kill statistics.
- [ ] Death statistics.
- [ ] Assist statistics.
- [ ] Headshot statistics.
- [ ] Weapon statistics.
- [ ] Ranking.
- [ ] Ban records.
- [ ] Administrative audit logs.
- [ ] Schema version.
### 7.3. Database migration

Mỗi đích SQL tương thích phải qua clone, đối chiếu schema, khóa và dữ liệu, một writer khi cắt chuyển. Đổi DBMS phải có adapter riêng.

- [ ] SQL Server Express sang SQL Server khác.
- [ ] Máy local sang server nội bộ.
- [ ] Server nội bộ sang VPS.
- [ ] SQL Server sang môi trường cloud tương thích.
- [ ] Sang hệ quản trị khác nếu phát sinh nhu cầu sau này.
### 7.4. Backup, restore và di chuyển

Mỗi lệnh phải chạy đúng trên clone, báo lỗi khi tham số hoặc quyền sai, không ghi đè nguồn. Tài liệu phải dùng được khi dựng từ bản sạch.

- [ ] db:check
- [ ] db:status
- [ ] db:migrate
- [ ] db:backup
- [ ] db:restore
- [ ] db:verify
- [ ] db:export
- [ ] db:import
- [ ] db:compare
- [ ] db:migration-test
- [ ] docs/database/SETUP.md
- [ ] docs/database/SCHEMA.md
- [ ] docs/database/MIGRATION.md
- [ ] docs/database/BACKUP_RESTORE.md
- [ ] docs/database/DISASTER_RECOVERY.md
## 8. GAMEPLAY REQUIREMENTS



### 8.1. FPS Character Controller

Chạy cùng chuỗi input tại 30/60/120 FPS, đối chiếu server trong sai số 0,05 m, không xuyên tường hoặc đứng dưới trần thấp.

- [ ] WASD movement.
- [ ] Mouse look.
- [ ] Pointer Lock.
- [ ] Jump.
- [ ] Crouch.
- [ ] Walk.
- [ ] Ground friction.
- [ ] Acceleration.
- [ ] Air movement.
- [ ] Gravity.
- [ ] Collision detection.
- [ ] Sliding along walls.
- [ ] Stair stepping.
- [ ] Slope handling.
- [ ] Ceiling collision.
- [ ] Fall damage.
- [ ] Movement speed theo trạng thái.
- [ ] Movement speed theo vũ khí khi phù hợp.
### 8.2. Combat System

Kiểm tra từng món ở băng đầy, cạn, đang nạp, đổi và thả. Xác nhận sát thương bằng snapshot hai trình duyệt, đối chiếu giáp, khoảng cách và vật cản.

- [ ] First-person weapon viewmodel.
- [ ] Third-person weapon representation.
- [ ] Hitscan.
- [ ] Projectile khi cần.
- [ ] Recoil.
- [ ] Spread.
- [ ] Recoil recovery.
- [ ] Fire rate.
- [ ] Semi automatic.
- [ ] Automatic.
- [ ] Reload.
- [ ] Magazine.
- [ ] Reserve ammunition.
- [ ] Weapon switching.
- [ ] Weapon pickup.
- [ ] Weapon drop.
- [ ] Weapon inspect nếu phù hợp.
- [ ] Scope.
- [ ] Headshot.
- [ ] Body damage.
- [ ] Limb damage.
- [ ] Armor.
- [ ] Damage falloff.
- [ ] Surface-based bullet penetration theo thiết kế.
- [ ] Friendly fire configuration.
- [ ] Death.
- [ ] Respawn.
- [ ] Kill feed.
- [ ] Hit feedback.
- [ ] Damage direction indicator.
- [ ] 1 melee weapon.
- [ ] 3 pistols.
- [ ] 3 SMGs.
- [ ] 4 rifles.
- [ ] 2 sniper rifles.
- [ ] 2 shotguns.
- [ ] 3 grenade types.
### 8.3. Animation

Ghi ảnh góc nhìn người chơi và đối thủ trong mỗi trạng thái. Không xuyên camera, chuyển trạng thái khớp sự kiện server.

- [ ] Idle.
- [ ] Equip.
- [ ] Fire.
- [ ] Reload.
- [ ] Walk.
- [ ] Run.
- [ ] Jump.
- [ ] Crouch.
- [ ] Death.
- [ ] Weapon sway.
- [ ] Weapon bob.
- [ ] Recoil animation.
- [ ] Camera feedback.
### 8.4. Grenade System

Đối chiếu hai client về quỹ đạo, thời điểm và bán kính. Mỗi loại phải có ca gần, xa và khuất.

- [ ] Explosive grenade.
- [ ] Smoke grenade.
- [ ] Flash grenade.
### 8.5. Game Modes

Mỗi mode chạy trên ba map tới kết quả và restart. Từng điều kiện thắng tactical phải cho một kết quả, đổi bên và ghi điểm đúng.

- [ ] Free For All Deathmatch.
- [ ] Team Deathmatch.
- [ ] Tactical Demolition.
- [ ] 1v1 Arena.
- [ ] Practice With Bots.
- [ ] Hai đội đối đầu.
- [ ] Phân chia vai trò tấn công và phòng thủ.
- [ ] Round system.
- [ ] Freeze time.
- [ ] Buy time.
- [ ] Buy zone.
- [ ] Money system.
- [ ] Objective sites.
- [ ] Plant objective.
- [ ] Defuse objective.
- [ ] Objective timer.
- [ ] Round win conditions.
- [ ] Team elimination.
- [ ] Side switching.
- [ ] Match result.
- [ ] Spectator.
- [ ] Configurable match rules.
### 8.6. Bot AI

Bot phải đến đích từ cả hai spawn, dừng bắn khi mất tầm nhìn, chọn mục tiêu hợp lệ theo đội và hoàn thành nhiệm vụ trong trận có người thật.

- [ ] Navigation mesh.
- [ ] Pathfinding.
- [ ] Target detection.
- [ ] Field of view.
- [ ] Line of sight.
- [ ] Reaction time.
- [ ] Difficulty.
- [ ] Patrol.
- [ ] Chase.
- [ ] Cover.
- [ ] Attack.
- [ ] Reload.
- [ ] Weapon selection.
- [ ] Team awareness.
- [ ] Objective awareness.
### 8.7. Maps

Đo đường đi, sightline, vị trí sinh, tần suất thắng mỗi bên. Map chỉ được nghiệm thu sau kiểm tra người thật và thay toàn bộ graybox.

- [ ] Industrial Warehouse.
- [ ] Urban District.
- [ ] Cargo Terminal.
- [ ] Spawn points.
- [ ] Collision geometry.
- [ ] Cover.
- [ ] Multiple routes.
- [ ] Tactical choke points.
- [ ] Navigation mesh.
- [ ] Lighting.
- [ ] Materials.
- [ ] Textures.
- [ ] Environmental details.
- [ ] Ambient audio.
- [ ] Minimap.
- [ ] Map boundaries.
## 9. MULTIPLAYER ARCHITECTURE

Dùng ma trận mục 17 của chỉ thị. Mỗi kịch bản yêu cầu đúng một nhân vật và kết quả mỗi ID, state tách biệt và kết nối được thu hồi.

- [ ] Player position.
- [ ] Player velocity.
- [ ] Health.
- [ ] Armor.
- [ ] Ammunition.
- [ ] Inventory.
- [ ] Weapon state.
- [ ] Damage.
- [ ] Match state.
- [ ] Objective state.
- [ ] Player money.
- [ ] Score.
- [ ] Round timer.
- [ ] Win conditions.
- [ ] Fixed server tick.
- [ ] Input sequence number.
- [ ] Snapshot synchronization.
- [ ] Client-side prediction.
- [ ] Server reconciliation.
- [ ] Entity interpolation.
- [ ] Lag compensation có giới hạn.
- [ ] Time synchronization.
- [ ] Reconnection.
- [ ] Disconnect handling.
- [ ] Room isolation.
- [ ] Protocol versioning.
- [ ] Rate limiting.
- [ ] Message validation.
- [ ] State recovery.
- [ ] Mất kết nối.
- [ ] Tab bị ẩn.
- [ ] Refresh trình duyệt.
- [ ] Người chơi thoát giữa trận.
- [ ] Chủ phòng thoát.
- [ ] Người chơi vào giữa trận.
- [ ] Kết nối lại.
- [ ] Phòng đầy.
- [ ] Phòng trống lâu.
- [ ] Duplicate session.
- [ ] Server restart.
- [ ] Database unavailable.
## 10. LOBBY VÀ ROOM MANAGEMENT

Thử với host, khách và phiên bị rớt. Thao tác hợp lệ phải cập nhật đúng phòng, sai quyền bị server từ chối, không lộ tin đội khác.

- [ ] Nickname.
- [ ] Guest mode.
- [ ] Persistent player profile.
- [ ] Create room.
- [ ] Join room.
- [ ] Join by code.
- [ ] Private room.
- [ ] Room password.
- [ ] Room browser.
- [ ] Team selection.
- [ ] Team balancing.
- [ ] Ready state.
- [ ] Host management.
- [ ] Host migration.
- [ ] Kick.
- [ ] Map selection.
- [ ] Game mode selection.
- [ ] Bot configuration.
- [ ] Match configuration.
- [ ] Start match.
- [ ] Restart match.
- [ ] Return to lobby.
- [ ] Chat.
- [ ] Team chat.
- [ ] Scoreboard.
- [ ] Match history.
## 11. UI/UX VÀ ĐỒ HỌA

Thao tác bằng chuột, bàn phím và resize trên ba trình duyệt. Kiểm chứng từng màn hình và setting khi tải lại. Kiểm tra ảnh và console.

- [ ] Loading screen.
- [ ] Main menu.
- [ ] Profile.
- [ ] Room browser.
- [ ] Create room.
- [ ] Room lobby.
- [ ] Team selection.
- [ ] Map loading.
- [ ] In-game HUD.
- [ ] Buy menu.
- [ ] Pause menu.
- [ ] Settings.
- [ ] Scoreboard.
- [ ] Spectator.
- [ ] Match results.
- [ ] Match history.
- [ ] Connection error.
- [ ] Reconnection state.
- [ ] Crosshair.
- [ ] Health.
- [ ] Armor.
- [ ] Ammo.
- [ ] Weapon information.
- [ ] Money.
- [ ] Radar.
- [ ] Team score.
- [ ] Round timer.
- [ ] Kill feed.
- [ ] Damage indicator.
- [ ] Ping.
- [ ] FPS.
- [ ] Objective information.
- [ ] Mouse sensitivity.
- [ ] FOV.
- [ ] Crosshair customization.
- [ ] Key bindings.
- [ ] Master volume.
- [ ] Effects volume.
- [ ] Music volume.
- [ ] Graphics quality.
- [ ] Resolution scale.
- [ ] Fullscreen.
- [ ] FPS limit.
- [ ] Show FPS.
- [ ] Show ping.
## 12. AUDIO VÀ VISUAL EFFECTS

Xác minh từng hiệu ứng tại nguồn và phía người nghe, thay đổi theo vị trí và âm lượng, giải phóng node sau khi thoát.

- [ ] Spatial audio.
- [ ] Footstep sounds.
- [ ] Surface-based footsteps.
- [ ] Gunfire sounds.
- [ ] Reload sounds.
- [ ] Weapon switching sounds.
- [ ] Impact sounds.
- [ ] Explosion sounds.
- [ ] Ambient sounds.
- [ ] Round notifications.
- [ ] Muzzle flash.
- [ ] Bullet impact.
- [ ] Decals.
- [ ] Particle effects.
- [ ] Smoke effects.
- [ ] Dynamic feedback.
## 13. PERFORMANCE TARGETS

Ghi cấu hình và điều kiện đo, lấy chỉ số theo PERFORMANCE_BUDGET, test 10/16 người, so ngưỡng và ghi lại mọi lần thấp hơn mục tiêu.

- [ ] Desktop first.
- [ ] 1080p và 1440p.
- [ ] Tối thiểu 60 FPS trên cấu hình mục tiêu được xác định.
- [ ] Hướng tới 120–144 FPS trên máy đủ khả năng.
- [ ] Server simulation 30–64 tick/s tùy benchmark.
- [ ] 10 người chơi/phòng.
- [ ] Hướng tới 16 người/phòng.
- [ ] Initial download mục tiêu dưới 30 MB.
- [ ] Lazy loading cho map và asset.
- [ ] Không memory leak kéo dài.
- [ ] Không tăng listener sau mỗi lần vào phòng.
- [ ] Không tạo connection mới không cần thiết.
- [ ] Không để dependency nặng chạy trong render loop.
- [ ] Object pooling.
- [ ] Instancing.
- [ ] Frustum culling.
- [ ] Occlusion optimization.
- [ ] LOD.
- [ ] Texture compression.
- [ ] Mesh compression.
- [ ] Baked lighting.
- [ ] Asset caching.
- [ ] Lazy loading.
- [ ] Spatial partitioning.
- [ ] Efficient network snapshots.
- [ ] Disposal of GPU resources.
- [ ] Average FPS.
- [ ] 1% low FPS.
- [ ] Frame time p95/p99.
- [ ] CPU time.
- [ ] GPU frame time nếu hỗ trợ.
- [ ] Draw calls.
- [ ] Triangle count.
- [ ] Memory usage.
- [ ] Network bandwidth.
- [ ] Server tick duration.
- [ ] Event loop delay.
- [ ] Latency.
- [ ] Snapshot size.
- [ ] Initial loading time.
