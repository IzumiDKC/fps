export const VERSION = '0.1.0-alpha.1'
export const PROTOCOL = 1
export const DT = 1 / 40
export const modes = ['Tập luyện', 'Tự do', 'Đấu đội', 'Đặt thiết bị', 'Đấu tay đôi'] as const
export const maps = ['Bến cảng 07', 'Xưởng đúc', 'Phố cao tầng'] as const
export const classes = ['Cận chiến', 'Súng ngắn', 'Tiểu liên', 'Súng trường', 'Bắn tỉa', 'Shotgun', 'Lựu đạn']
function gun(
  name: string,
  kind: number,
  price: number,
  power: number,
  mag: number,
  delay: number,
  spread: number,
  reload: number,
  auto = false,
  pellets = 1,
) {
  return {
    name,
    kind,
    price,
    power,
    mag,
    delay,
    spread,
    reload,
    auto,
    pellets,
    speed: [1.15, 1.07, 1, 0.92, 0.78, 0.9, 1.09][kind],
  }
}
export const guns = [
  gun('Kestrel', 0, 0, 62, 1, 0.46, 0, 0),
  gun('Lynx 9', 1, 0, 32, 15, 0.2, 0.009, 1.3),
  gun('Fennec', 1, 350, 25, 22, 0.13, 0.015, 1.4),
  gun('Anvil', 1, 650, 56, 7, 0.36, 0.008, 1.7),
  gun('Swift', 2, 950, 22, 30, 0.072, 0.025, 1.8, true),
  gun('Vectora', 2, 1200, 19, 36, 0.06, 0.022, 1.9, true),
  gun('Wasp', 2, 1500, 27, 25, 0.095, 0.017, 1.65, true),
  gun('Raptor 4', 3, 2100, 34, 30, 0.1, 0.009, 2.1, true),
  gun('Bison 7', 3, 2400, 39, 25, 0.12, 0.012, 2.35, true),
  gun('Saber', 3, 2800, 32, 32, 0.088, 0.007, 2.3, true),
  gun('Aster', 3, 1950, 49, 20, 0.19, 0.005, 1.95),
  gun('Orion', 4, 3600, 120, 5, 1.4, 0.001, 2.9),
  gun('Harrier', 4, 3000, 75, 10, 0.63, 0.002, 2.45),
  gun('Forge', 5, 1400, 17, 8, 0.73, 0.078, 2.5, false, 8),
  gun('Twin', 5, 1150, 20, 2, 0.24, 0.095, 1.7, false, 10),
  gun('Phá mảnh', 6, 300, 125, 1, 0.7, 0, 0),
  gun('Khói', 6, 250, 0, 1, 0.7, 0, 0),
  gun('Choáng', 6, 200, 0, 1, 0.7, 0, 0),
]
export const slots = guns.map((g) => (g.kind === 0 ? 0 : g.kind === 1 ? 1 : g.kind === 6 ? 3 : 2))
export const isTeams = (mode: number) => mode === 2 || mode === 3
export const isShop = (mode: number, time: number, x: number, z: number) =>
  mode !== 3 || (time > 74 && Math.abs(z) > 13 && Math.abs(x) < 10)
