import { useEffect, useRef, useState } from 'react'
import { Skull, Heart, Shield, MousePointer2 } from 'lucide-react'
import { guns, isShop, isTeams, classes, maps, modes } from '../../packages/game-config/index.ts'
import { level, sites } from '../../packages/game-config/maps.ts'
import { distance, type State, type Player } from '../../packages/shared/types.ts'
import { session, prefs, action } from './session.ts'

export function Score({ s }: { s: State }) {
  return (
    <table>
      <thead>
        <tr>
          <th>Biệt danh</th>
          <th>Hạ</th>
          <th>Chết</th>
          <th>Hỗ trợ</th>
          <th>Headshot</th>
        </tr>
      </thead>
      <tbody>
        {[...s.players]
          .sort((a, b) => b.kills - a.kills)
          .map((p) => (
            <tr key={p.id} className={p.id === session.id ? 'accent' : ''}>
              <td>
                {p.bot ? 'BOT · ' : ''}
                {p.name}
              </td>
              <td>{p.kills}</td>
              <td>{p.deaths}</td>
              <td>{p.assists}</td>
              <td>{p.headshots}</td>
            </tr>
          ))}
      </tbody>
    </table>
  )
}
function Icon({ kind }: { kind: number }) {
  const paths = [
    'M2 15L33 13 35 9 38 9 38 14 90 14 100 18 88 23 38 21 38 26 35 26 33 21 2 22Z',
    'M24 7H72V15H50L47 22H39L36 32H23L28 16H24ZM39 17H46L45 20H39Z',
    'M6 9H33V7H60V10H76V13H94V16H74V19H54L56 33H47L45 19H39L35 29H26L30 17H18L6 24Z',
    'M1 10H28L31 7H40V4H47V8H76L77 5H79V11H98V14H77V17H56L60 29 50 32 45 19H39L36 27H28L32 17H19L1 24Z',
    'M0 12H31V10H41V7H32V2L41 4H52L60 1V8H49V11H76V13H100V16H69V19H54V26H43V19H32L27 26H20L22 18 0 26Z',
    'M1 12H31V10H98V14H77V20H50V17H36L33 22H28L27 17 1 26Z',
    'M42 3H56L64 17 60 19 54 8H51V10Q64 15 55 30H41Q32 14 45 10V7H42Z',
  ]
  return (
    <svg className="weapon" aria-hidden="true" viewBox="0 0 100 35">
      <path fillRule="evenodd" fill="currentColor" d={paths[kind]} />
    </svg>
  )
}
function Radar({ s, p }: { s: State; p: Player }) {
  const theta = (p.yaw * 180) / Math.PI,
    rotation = prefs.rotate ? theta : 0,
    scale = prefs.zoom / 105,
    follow = 1 - Math.min(0.68, 14 / Math.max(1, Math.hypot(p.x, p.z) * scale)),
    cx = p.x * follow,
    cz = p.z * follow
  const point = (x: number, z: number, limit: number) => {
    const a = (x - cx) * scale,
      b = (z - cz) * scale
    const r = Math.min(1, limit / Math.max(0.01, Math.hypot(a, b)))
    return 'rotate(' + rotation + ') translate(' + a * r + ' ' + b * r + ') rotate(' + -rotation + ')'
  }
  return (
    <svg
      className="radar"
      viewBox="-25 -25 50 50"
      role="img"
      aria-label="Radar"
      style={{ opacity: prefs.opacity / 100 }}
    >
      <defs>
        <clipPath id="rim">
          <circle r="23.4" />
        </clipPath>
        <linearGradient id="cone" x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#fff" stopOpacity=".46" />
        </linearGradient>
      </defs>
      <circle r="24" fill="#0c191eef" stroke="#fbf8e0" strokeWidth=".18" />
      <g clipPath="url(#rim)">
        <g transform={'rotate(' + rotation + ') scale(' + scale + ') translate(' + -cx + ' ' + -cz + ')'}>
          <rect x="-20" y="-20" width="40" height="40" fill="#536368" />
          {level(s.map).map((b) => (
            <rect
              fill={b.mat === 'steel' ? '#23393e' : '#1c292d'}
              stroke="#92a4a8"
              strokeWidth=".16"
              x={b.x - b.w / 2}
              y={b.z - b.d / 2}
              width={b.w}
              height={b.d}
              key={b.x + ',' + b.z}
            />
          ))}
          {s.players
            .filter((t) => t !== p && t.hp && isTeams(s.mode) && p.team === t.team)
            .map((t) => (
              <path
                key={t.id}
                transform={'translate(' + t.x + ' ' + t.z + ') rotate(' + (-t.yaw * 180) / Math.PI + ')'}
                d="M0 -1.6L1.2 1L0 .6L-1.2 1Z"
                fill="#75e6ff"
                stroke="#0b2129"
                strokeWidth=".32"
              />
            ))}
        </g>
        {s.mode === 3 &&
          sites.map((v, i) => (
            <g key={v.x} transform={point(v.x, v.z, 18.5)}>
              <circle
                r="2.65"
                fill={s.planted && distance(s.planted, v) < 3 ? '#fa4d29' : '#ba5821'}
                stroke="#ffd697"
                strokeWidth=".16"
              />
              <text y="1.28" textAnchor="middle" fill="white" fontSize="3.7">
                {i ? 'B' : 'A'}
              </text>
            </g>
          ))}
        <g transform={point(p.x, p.z, 16) + ' rotate(' + (rotation - theta) + ')'}>
          <path d="M0 0L-9 -11Q0 -18 9 -11Z" fill="url(#cone)" />
          <path d="M0 -2.1L1.65 1.6L0 .92L-1.65 1.6Z" fill="#ffd566" stroke="#302710" strokeWidth=".26" />
        </g>
      </g>
      <g transform={'rotate(' + rotation + ')'}>
        <circle cy="-21" r="2.38" fill="#111d22" />
        <text
          textAnchor="middle"
          y="-19.8"
          fontSize="3.5"
          transform={'rotate(' + -rotation + ' 0 -21)'}
          fill="#f9f5e9"
        >
          N
        </text>
      </g>
    </svg>
  )
}
function Feed({ s }: { s: State }) {
  const color = (name: string) => (s.players.find((t) => t.name === name)?.team ? '#94d9ff' : '#ffac82')
  return (
    <div className="feed">
      {s.feed.map((str, i) => {
        const [actor, weapon = '', target] = str.split('   ')
        const gun = guns.find((g) => weapon.startsWith(g.name))
        return (
          <div key={str + s.feed.slice(i).filter((v) => v === str).length}>
            <b style={{ color: color(actor) }}>{actor}</b>
            {gun ? <Icon kind={gun.kind} /> : weapon}
            {weapon.includes('✦') && <Skull size={15} />}
            <b style={{ color: color(target) }}>{target}</b>
          </div>
        )
      })}
    </div>
  )
}
export function Game({ s, p }: { s: State; p: Player }) {
  const [page, set] = useState('loading'),
    ref = useRef<HTMLCanvasElement>(null)
  const initial = useRef(s)
  useEffect(() => {
    const ctrl = new AbortController()
    const canvas = ref.current
    if (canvas)
      import('./engine.ts')
        .then(async ({ play }) => {
          await play(canvas, initial.current, ctrl.signal, (next) =>
            set((old) => (old === 'shop' && next === 'pause' ? old : next)),
          )
          if (!ctrl.signal.aborted) set('enter')
        })
        .catch((e) => {
          if (ctrl.signal.aborted) return
          ctrl.abort()
          console.error(e)
          set('failed')
        })
    return () => ctrl.abort()
  }, [])
  const view = p.hp ? p : (s.players.find((v) => v.hp && (s.mode !== 3 || v.team === p.team)) ?? p)
  const t = Math.max(0, Math.ceil(s.time)),
    item = view.bag[view.hand],
    g = item ? guns[item.gun] : undefined
  const scope = g?.kind === 4 && view.aim
  const resume = () => {
    set('enter')
    ref.current?.click()
  }
  const free = isShop(s.mode, s.time, p.x, p.z)
  const tactical = s.mode === 3
  const top = isTeams(s.mode)
    ? [s.red, s.blue]
    : [p.kills, Math.max(0, ...s.players.filter((t) => t !== p).map((t) => t.kills))]
  return (
    <div className="game">
      <canvas ref={ref} aria-label="Trận đấu 3D" />
      <div className="hud">
        <Radar s={s} p={view} />
        <div className="stats">
          {prefs.showFPS && `${ref.current?.dataset.fps ?? '–'} FPS  `}
          {prefs.showPing && `${session.ping} MS`}
        </div>
        <div className="timer">
          <b>{top[0]}</b> {Math.floor(t / 60)}∶{String(t % 60).padStart(2, '0')} <b>{top[1]}</b>
        </div>
        <div className="objective">
          {tactical
            ? s.time > 90
              ? 'CHUẨN BỊ • B ĐỂ MUA'
              : s.planted
                ? 'ĐÃ ĐẶT THIẾT BỊ'
                : p.team === s.attack
                  ? 'TẤN CÔNG • GIỮ E ĐỂ ĐẶT'
                  : 'PHÒNG THỦ • GIỮ E ĐỂ GỠ'
            : 'MỤC TIÊU ' + s.limit}
        </div>
        {s.progress > 0 && <progress value={s.progress} max="1" />}
        <Feed s={s} />
        <div className="life">
          <Heart />
          {view.hp}
          <Shield />
          {view.armor}
        </div>
        <div className="money" hidden={!p.hp}>
          {tactical && '$' + p.money + ' · '}
          {s.drops.some((d) => distance(p, d) < 2) ? 'F NHẶT VŨ KHÍ' : free ? 'B  /  TRANG BỊ' : ''}
        </div>
        <div className="ammo">
          {g && <Icon kind={g.kind} />}
          <small>{view.load ? 'ĐANG NẠP' : g?.name}</small>
          {item?.gun ? item.ammo : '∞'} {!!item?.gun && <span>/ {item?.reserve}</span>}
        </div>
        {scope && (
          <div className="scope">
            <i />
            <i />
          </div>
        )}
        <div className="reticle" style={{ color: prefs.cross }}>
          {p.hit > 0 && s.tick - p.hit < 7 ? '×' : '+'}
        </div>
        {p.hurt > 0 && s.tick - p.hurt < 18 && (
          <div className="hurt" style={{ transform: `translate(-50%,-50%) rotate(${p.yaw - p.from}rad)` }} />
        )}
        {!p.hp && (
          <div className="dead">
            {tactical ? 'ĐANG XEM · ' + view.name : `HỒI SINH SAU ${Math.ceil(p.dead)}`}
          </div>
        )}
        {view.flash > 0 && <div className="flash" style={{ opacity: Math.min(1, view.flash * 1.4) }} />}
      </div>
      {(page === 'loading' || page === 'failed') && (
        <div className="veil">
          <section>
            <div className="eyebrow">
              {maps[s.map]} / {modes[s.mode]}
            </div>
            {page === 'loading' && <div className="loading" />}
            <h2>{page === 'failed' ? 'Không tải được cảnh 3D' : 'Đang tải bản đồ…'}</h2>
            {page === 'failed' && (
              <p>
                Hãy kiểm tra kết nối tới máy chủ và khả năng hỗ trợ WebGL2 của trình duyệt trước khi vào lại
                phòng.
              </p>
            )}
            <button type="button" onClick={() => action('leave')}>
              Rời phòng
            </button>
          </section>
        </div>
      )}
      {page === 'enter' && (
        <div className="hint">
          <MousePointer2 /> Nhấp vào màn hình để điều khiển
        </div>
      )}
      {page === 'pause' && (
        <div className="veil">
          <section>
            <div className="eyebrow">
              {maps[s.map]} / {modes[s.mode]}
            </div>
            <h2>Menu trận đấu</h2>
            <p>
              Trận vẫn tiếp diễn. WASD di chuyển, Shift đi bộ, C ngồi, Space nhảy. Chuột trái bắn, chuột phải
              ngắm. R nạp, B chọn súng, 1–4 đổi, G thả, F nhặt, E tương tác. Tab xem điểm.
            </p>
            <button type="button" className="primary" onClick={resume}>
              Tiếp tục
            </button>
            <button type="button" onClick={() => action('leave')}>
              Rời phòng
            </button>
          </section>
        </div>
      )}
      {page === 'shop' && (
        <div className="veil">
          <section className="wide">
            <h2>Trang bị {tactical && '$' + p.money}</h2>
            {!free && <p>Chỉ mua ở khu xuất phát trong 21 giây đầu.</p>}
            <div className="grid">
              {guns.map((gun, i) => (
                <button
                  type="button"
                  key={gun.name}
                  disabled={!free || !p.hp || (tactical && gun.price > p.money)}
                  onClick={() => {
                    session.send({ type: 'buy', gun: i })
                    resume()
                  }}
                >
                  <Icon kind={gun.kind} />
                  {gun.name}
                  <small>{tactical ? '$' + gun.price : classes[gun.kind]}</small>
                </button>
              ))}
            </div>
            <button type="button" onClick={resume}>
              Quay lại
            </button>
          </section>
        </div>
      )}
      {page === 'score' && (
        <div className="veil">
          <section>
            <div className="eyebrow">{maps[s.map]}</div>
            <h2>{modes[s.mode]}</h2>
            <Score s={s} />
          </section>
        </div>
      )}
    </div>
  )
}
