import { useEffect, useRef, useState } from 'react'
import { Crosshair, Heart, Shield, MousePointer2 } from 'lucide-react'
import { guns, isShop, isTeams, classes } from '../../packages/game-config/index.ts'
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
function Radar({ s, p }: { s: State; p: Player }) {
  return (
    <svg className="radar" viewBox="-21 -21 42 42" role="img" aria-label="Radar">
      {level(s.map).map((b) => (
        <rect
          fill="#818882"
          x={b.x - b.w / 2}
          y={b.z - b.d / 2}
          width={b.w}
          height={b.d}
          key={b.x + ',' + b.z}
        />
      ))}
      {s.mode === 3 &&
        sites.map((v, i) => (
          <text key={v.x} x={v.x} y={v.z} fill="orange" fontSize="4">
            {i ? 'B' : 'A'}
          </text>
        ))}
      {s.players
        .filter((t) => t !== p && t.hp && isTeams(s.mode) && p.team === t.team)
        .map((t) => (
          <circle key={t.id} cx={t.x} cy={t.z} r=".86" fill="#77e9ff" />
        ))}
      <path
        d="M0 -2L1.3 1.5L0 .8L-1.3 1.5Z"
        fill="yellow"
        transform={`translate(${p.x},${p.z}) rotate(${(-p.yaw * 180) / Math.PI})`}
      />
    </svg>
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
          console.error(e)
          set('failed')
        })
    return () => ctrl.abort()
  }, [])
  const t = Math.max(0, Math.ceil(s.time)),
    item = p.bag[p.hand],
    g = item ? guns[item.gun] : undefined
  const scope = g?.kind === 4 && p.aim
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
        <Radar s={s} p={p} />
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
        <div className="feed">
          {s.feed.map((str, i) => (
            <div key={str + (s.feed.length - i)}>{str}</div>
          ))}
        </div>
        <div className="life">
          <Heart />
          {p.hp}
          <Shield />
          {p.armor}
        </div>
        <div className="money">
          {tactical && '$' + p.money + ' · '}
          {s.drops.some((d) => distance(p, d) < 2) ? 'F NHẶT VŨ KHÍ' : free ? 'B  /  TRANG BỊ' : ''}
        </div>
        <div className="ammo">
          <small>{p.load ? 'ĐANG NẠP' : g?.name}</small>
          {item?.gun ? item.ammo : '∞'} <span>/ {item?.reserve}</span>
        </div>
        {scope && <div className="scope" />}
        <div className="reticle" style={{ color: prefs.cross }}>
          {s.tick - p.hit < 7 ? '×' : '+'}
        </div>
        {s.tick - p.hurt < 18 && (
          <div className="hurt" style={{ transform: `translate(-50%,-50%) rotate(${p.yaw - p.from}rad)` }} />
        )}
        {!p.hp && (
          <div className="dead">{tactical ? 'CHẾ ĐỘ QUAN SÁT' : `HỒI SINH SAU ${Math.ceil(p.dead)}`}</div>
        )}
        {p.flash > 0 && <div className="flash" style={{ opacity: Math.min(1, p.flash * 1.4) }} />}
      </div>
      {(page === 'loading' || page === 'failed') && (
        <div className="veil">
          <section>
            <h2>{page === 'failed' ? 'Không mở được WebGL2' : 'Đang tải bản đồ…'}</h2>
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
                  <Crosshair size={17} />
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
            <Score s={s} />
          </section>
        </div>
      )}
    </div>
  )
}
