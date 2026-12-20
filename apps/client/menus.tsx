import { useState } from 'react'
import { ArrowLeft, Check, ChevronRight, Lock, Play, Users, X } from 'lucide-react'
import { maps, modes } from '../../packages/game-config/index.ts'
import type { State, Player } from '../../packages/shared/types.ts'
import { prefs, save, action, session, defaults, profiles } from './session.ts'
import { Score } from './Hud.tsx'

export function Panel({
  title,
  back,
  children,
}: {
  title: string
  back: () => void
  children: React.ReactNode
}) {
  return (
    <section className={title === 'Cài đặt' ? 'config' : ''}>
      <button type="button" className="back" onClick={back}>
        <ArrowLeft size={18} /> Quay lại
      </button>
      <h2>{title}</h2>
      {children}
    </section>
  )
}
export function Create() {
  const [mode, set] = useState(2)
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        const data = new FormData(e.currentTarget),
          num = (key: string) => Number(data.get(key))
        session.send({
          type: 'create',
          mode,
          map: num('map'),
          title: String(data.get('title')),
          limit: num('limit'),
          minutes: num('minutes'),
          bots: num('bots'),
          difficulty: num('difficulty'),
          friendly: data.has('friendly'),
          private: data.has('hidden'),
          password: String(data.get('password')),
        })
      }}
    >
      <label>
        Tên phòng
        <input name="title" maxLength={24} required defaultValue="Biệt đội 07" />
      </label>
      <label>
        Chế độ
        <select value={mode} onChange={(e) => set(+e.target.value)}>
          {modes.map((v, i) => (
            <option key={v} value={i}>
              {v}
            </option>
          ))}
        </select>
      </label>
      <label>
        Bản đồ
        <select name="map">
          {maps.map((v, i) => (
            <option key={v} value={i}>
              {v}
            </option>
          ))}
        </select>
      </label>
      <label>
        Bot
        <input
          key={mode}
          name="bots"
          type="number"
          min={mode === 0 ? 1 : 0}
          max={mode === 4 ? 1 : 15}
          defaultValue={mode === 4 ? 1 : 5}
          required
        />
      </label>
      <label>
        Độ khó
        <select name="difficulty">
          <option value="0">Dễ</option>
          <option value="1">Thường</option>
          <option value="2">Khó</option>
        </select>
      </label>
      <label>
        {mode === 3 ? 'Số vòng cần thắng' : 'Giới hạn điểm'}
        <input
          key={'limit' + mode}
          name="limit"
          type="number"
          min={1}
          max={50}
          defaultValue={mode === 3 ? 3 : 20}
          required
        />
      </label>
      {mode !== 3 ? (
        <label>
          Thời gian (phút)
          <input type="number" min={1} max={30} defaultValue={5} name="minutes" required />
        </label>
      ) : (
        <input type="hidden" name="minutes" value="5" />
      )}
      <label>
        Mật khẩu tùy chọn
        <input name="password" autoComplete="new-password" type="password" maxLength={48} />
      </label>
      <label>
        Ẩn phòng
        <input type="checkbox" name="hidden" />
      </label>
      {(mode === 2 || mode === 3) && (
        <label>
          Sát thương đồng đội
          <input type="checkbox" name="friendly" />
        </label>
      )}
      <button type="submit" className="primary">
        <Users /> Tạo phòng <ChevronRight />
      </button>
    </form>
  )
}
export function Browser() {
  const [code, set] = useState(''),
    [password, pass] = useState('')
  const join = (key: string) => session.send({ type: 'join', code: key, password })
  return (
    <>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          join(code)
        }}
      >
        <label>
          Mã phòng
          <input
            placeholder="A1B2C3"
            required
            value={code}
            minLength={6}
            maxLength={6}
            onChange={(e) => set(e.target.value.toUpperCase())}
          />
        </label>
        <label>
          Mật khẩu
          <input type="password" autoComplete="off" value={password} onChange={(e) => pass(e.target.value)} />
        </label>
        <button className="primary" type="submit">
          Vào bằng mã <ChevronRight />
        </button>
      </form>
      <h3 className="room-count">Phòng công khai · {session.rooms.length}</h3>
      {session.rooms.length === 0 && <p>Chưa có phòng công khai trên máy chủ này.</p>}
      {session.rooms.map((r) => (
        <button
          type="button"
          key={r.code}
          onClick={() => {
            if (r.locked && !password) {
              set(r.code)
              session.warn('Nhập mật khẩu phòng')
            } else join(r.code)
          }}
        >
          {r.locked ? <Lock /> : <Users />}
          {r.title}
          <small>
            {modes[r.mode]} · {maps[r.map]} · {r.count}/{r.mode === 4 ? 2 : 16}
          </small>
        </button>
      ))}
    </>
  )
}
export function Lobby({ s, p }: { s: State; p: Player }) {
  const host = p.id === s.host
  if (s.phase === 'end')
    return (
      <Panel title={'Kết quả • ' + s.winner} back={() => action('leave')}>
        <div className="match-count">
          {maps[s.map]}{' '}
          <b>
            {s.red} — {s.blue}
          </b>{' '}
          {modes[s.mode]}
        </div>
        <Score s={s} />
        {host && (
          <>
            <button type="button" className="primary" onClick={() => action('restart')}>
              Chơi lại
            </button>
            <button type="button" onClick={() => action('lobby')}>
              Về phòng chờ
            </button>
          </>
        )}
      </Panel>
    )
  return (
    <Panel title={s.title} back={() => action('leave')}>
      <h3 className="room-count">
        Mã phòng <strong>{s.code}</strong> · {modes[s.mode]} · {maps[s.map]}
      </h3>
      {s.players.map((t) => (
        <div key={t.id} className="roster">
          <i className={t.team ? 'blue' : ''} />
          {t.name} {s.host === t.id ? '• Chủ phòng' : ''}
          <small>{!t.online ? 'Ngoại tuyến' : t.ready || s.host === t.id ? 'Sẵn sàng' : 'Đang chờ'}</small>
          {host && t !== p && (
            <button
              type="button"
              aria-label={'Mời ' + t.name + ' ra'}
              onClick={() => session.send({ type: 'kick', id: t.id })}
            >
              <X size={17} />
            </button>
          )}
        </div>
      ))}
      <div className="row">
        <button type="button" onClick={() => action('swap')}>
          Đổi đội
        </button>
        <button type="button" className="primary" onClick={() => action(host ? 'start' : 'ready')}>
          {host ? <Play /> : <Check />}
          {host ? 'Bắt đầu' : p.ready ? 'Hủy sẵn sàng' : 'Sẵn sàng'}
        </button>
      </div>
      <p>
        {s.bots} bot · Mục tiêu {s.limit} {s.mode === 3 ? 'vòng' : 'điểm'}
      </p>
      <div className="chat">
        {s.chat.map((v, i) => (
          <div key={v + i}>{v}</div>
        ))}
      </div>
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault()
          const f = e.currentTarget
          const d = new FormData(f)
          session.send({ type: 'chat', team: d.has('team'), text: String(d.get('text')) })
          ;(f.elements.namedItem('text') as HTMLInputElement).value = ''
        }}
      >
        <input name="text" placeholder="Nhắn tin" required maxLength={160} />
        <label>
          Đội
          <input type="checkbox" name="team" />
        </label>
        <button type="submit">Gửi</button>
      </form>
    </Panel>
  )
}
export function Settings() {
  const [v, update] = useState({ ...prefs })
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        Object.assign(prefs, v)
        save()
        session.warn('Đã lưu cài đặt')
      }}
    >
      <div className="profiles">
        {Object.entries(profiles).map(([preset, style]) => (
          <button
            key={preset}
            type="button"
            aria-pressed={preset === v.preset}
            onClick={() => update({ ...v, ...style, preset })}
          >
            {preset}
          </button>
        ))}
      </div>
      {(
        [
          ['detail', 'Chất lượng bề mặt', ['Thấp', 'Vừa', 'Cao']],
          ['shadows', 'Bóng đổ', ['Tắt', '1024', '2048', '4096']],
          ['particles', 'Hiệu ứng hình ảnh', ['Thấp', 'Vừa', 'Cao']],
        ] as const
      ).map(([key, text, values]) => (
        <label key={key}>
          {text}
          <select
            value={v[key]}
            onChange={(e) => update({ ...v, [key]: Number(e.target.value), preset: 'Custom' })}
          >
            {values.map((choice, i) => (
              <option key={choice} value={i}>
                {choice}
              </option>
            ))}
          </select>
        </label>
      ))}
      <label>
        Lọc bất đẳng hướng
        <select
          value={v.aniso}
          onChange={(e) => update({ ...v, aniso: Number(e.target.value), preset: 'Custom' })}
        >
          {[1, 2, 4, 8, 16].map((n) => (
            <option key={n} value={n}>
              {n}×
            </option>
          ))}
        </select>
      </label>
      {(
        [
          ['sensitivity', 'Độ nhạy', 0.1, 4, 0.1],
          ['fov', 'Góc nhìn', 55, 100, 1],
          ['volume', 'Âm lượng', 0, 100, 1],
          ['effects', 'Hiệu ứng', 0, 100, 1],
          ['music', 'Nhạc nền', 0, 100, 1],
          ['scale', 'Độ phân giải (%)', 50, 150, 5],
          ['fps', 'Giới hạn FPS', 30, 240, 10],
          ['range', 'Tầm nhìn (m)', 60, 125, 1],
          ['zoom', 'Thu phóng radar (%)', 75, 180, 5],
          ['opacity', 'Độ rõ radar (%)', 40, 100, 5],
        ] as const
      ).map(([k, label, min, max, step]) => (
        <label key={k}>
          {label} · {v[k]}
          <input
            type="range"
            min={min}
            max={max}
            step={step}
            value={v[k]}
            onChange={(e) =>
              update({
                ...v,
                [k]: +e.target.value,
                preset: ['scale', 'range'].includes(k) ? 'Custom' : v.preset,
              })
            }
          />
        </label>
      ))}
      <label>
        Màu tâm ngắm
        <input type="color" value={v.cross} onChange={(e) => update({ ...v, cross: e.target.value })} />
      </label>
      {(
        [
          ['quality', 'Khử răng cưa MSAA'],
          ['ao', 'Bóng tiếp xúc vật liệu'],
          ['rotate', 'Xoay radar'],
          ['showFPS', 'Hiện FPS'],
          ['showPing', 'Hiện ping'],
        ] as const
      ).map(([k, t]) => (
        <label key={k}>
          {t}
          <input
            type="checkbox"
            checked={v[k]}
            onChange={(e) =>
              update({
                ...v,
                [k]: e.target.checked,
                preset: ['quality', 'ao'].includes(k) ? 'Custom' : v.preset,
              })
            }
          />
        </label>
      ))}
      {(
        [
          ['jump', 'Nhảy'],
          ['use', 'Tương tác'],
          ['reload', 'Nạp đạn'],
          ['shop', 'Trang bị'],
        ] as const
      ).map(([k, t]) => (
        <label key={k}>
          {t}
          <input
            readOnly
            value={v[k]}
            onKeyDown={(e) => {
              if (e.code === 'Tab') return
              e.preventDefault()
              if (
                /^(Space|Key[A-Z])$/.test(e.code) &&
                ![
                  'KeyW',
                  'KeyA',
                  'KeyS',
                  'KeyD',
                  'KeyC',
                  'KeyG',
                  'KeyF',
                  v.jump,
                  v.use,
                  v.reload,
                  v.shop,
                ].includes(e.code)
              )
                update({ ...v, [k]: e.code })
            }}
          />
        </label>
      ))}
      <div className="row">
        <button type="button" onClick={() => update({ ...defaults, name: v.name })}>
          Mặc định
        </button>
        <button type="submit" className="primary">
          Lưu cài đặt
        </button>
      </div>
    </form>
  )
}
