import '@fontsource/barlow-condensed/700.css'
import '@fontsource/barlow-condensed/800.css'
import './theme.css'
import './hud.css'
import { createRoot } from 'react-dom/client'
import { useEffect, useState } from 'react'
import {
  ChevronRight,
  Settings2,
  Maximize,
  UserRound,
  Radio,
  Plus,
  History,
  Users,
  ScanLine,
  Signal,
  ArrowUpRight,
} from 'lucide-react'
import { prefs, save, session, action } from './session.ts'
import { VERSION } from '../../packages/game-config/index.ts'
import { Game } from './Hud.tsx'
import { Panel, Create, Browser, Lobby, Settings } from './menus.tsx'

function App() {
  const [, refresh] = useState(0)
  const [page, set] = useState('')
  const s = session.state,
    p = s?.players.find((p) => p.id === session.id)
  const game = s?.phase === 'play'
  useEffect(() => {
    save()
    const update = () => refresh((x) => x + 1),
      leave = () => set('')
    session.addEventListener('update', update)
    session.addEventListener('leave', leave)
    session.connect()
    return () => {
      session.disconnect()
      session.removeEventListener('update', update)
      session.removeEventListener('leave', leave)
    }
  }, [])
  useEffect(() => {
    if (s?.phase === 'lobby' && page === 'practice') {
      set('')
      action('start')
    }
  }, [s?.phase, page])
  useEffect(() => {
    if (game) return
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !session.state) set('')
    }
    addEventListener('keydown', esc)
    return () => removeEventListener('keydown', esc)
  }, [game])
  const home = () => set('')
  const history = () => {
    set('history')
  }
  const online = !!session.id
  return (
    <>
      {game && s && p ? (
        <Game s={s} p={p} />
      ) : (
        <main className={s || page ? 'panel' : ''}>
          <header>
            <div className="brand">
              <svg viewBox="0 0 54 36" width="50" aria-hidden="true">
                <path fill="currentColor" d="M0 2h10l8 18L25 2h10L21 35h-7zm38 0h12L35 35H24z" />
              </svg>{' '}
              WEBFPS
            </div>
            <nav>
              {!s && (
                <>
                  <button type="button" onClick={() => set('profile')}>
                    <UserRound />
                    {prefs.name}
                  </button>
                  <button type="button" aria-label="Cài đặt" onClick={() => set('settings')}>
                    <Settings2 />
                  </button>
                </>
              )}
              <button
                type="button"
                aria-label="Toàn màn hình"
                onClick={() => {
                  const v = document.fullscreenElement
                    ? document.exitFullscreen()
                    : document.documentElement.requestFullscreen()
                  v.catch(() => session.warn('Trình duyệt từ chối toàn màn hình'))
                }}
              >
                <Maximize />
              </button>
            </nav>
          </header>
          <div className="content">
            {s && p ? (
              <Lobby s={s} p={p} />
            ) : page === 'profile' ? (
              <Panel title="Hồ sơ" back={home}>
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    prefs.name = String(new FormData(e.currentTarget).get('name')).trim()
                    if (!prefs.name) {
                      prefs.name = 'Guest'
                      session.warn('Biệt danh trống')
                      return
                    }
                    save()
                    session.disconnect()
                    session.connect()
                    home()
                  }}
                >
                  <label>
                    Biệt danh
                    <input
                      name="name"
                      required
                      pattern={String.raw`[\p{L}\p{M}\p{N} ._\-]+`}
                      maxLength={24}
                      defaultValue={prefs.name}
                    />
                  </label>
                  <p>
                    Hồ sơ khách lưu trên trình duyệt này. Mỗi hồ sơ có thể tham gia một trận tại một thời
                    điểm.
                  </p>
                  <button className="primary" type="submit">
                    Lưu hồ sơ
                  </button>
                </form>
              </Panel>
            ) : page === 'settings' ? (
              <Panel title="Cài đặt" back={home}>
                <Settings />
              </Panel>
            ) : page === 'history' ? (
              <Panel title="Lịch sử đấu" back={home}>
                {!session.history.length ? (
                  <p>Chưa có trận đã kết thúc trên hồ sơ này.</p>
                ) : (
                  session.history.map((result) => (
                    <div key={result.endedAt} className="result">
                      <b>
                        {result.mode} · {result.arena}
                      </b>
                      <p>
                        {new Date(result.endedAt).toLocaleString('vi')} · Thắng {result.winner} · K/D/A{' '}
                        {result.kills}/{result.deaths}/{result.assists}
                      </p>
                    </div>
                  ))
                )}
              </Panel>
            ) : page === 'list' ? (
              <Panel title="Tìm phòng" back={home}>
                <Browser />
              </Panel>
            ) : page === 'create' ? (
              <Panel title="Tạo phòng" back={home}>
                <Create />
              </Panel>
            ) : (
              <div className="home">
                <div className="eyebrow">
                  <em /> TACTICAL MULTIPLAYER
                </div>
                <h1>
                  WEB<span>FPS</span>
                </h1>
                <div className="choices">
                  <button
                    type="button"
                    disabled={!online}
                    className="primary quick"
                    onClick={() => {
                      set('practice')
                      session.send({
                        type: 'create',
                        title: 'Tập luyện',
                        password: '',
                        private: true,
                        map: 0,
                        mode: 0,
                        limit: 20,
                        bots: 5,
                        difficulty: 0,
                        minutes: 5,
                        friendly: false,
                      })
                    }}
                  >
                    <ScanLine />
                    <div>
                      Tập luyện<small>Đấu với bot</small>
                    </div>
                    <ChevronRight />
                  </button>
                  <button type="button" disabled={!online} onClick={() => set('list')}>
                    <Users />
                    Tìm phòng
                    <ChevronRight />
                  </button>
                  <button type="button" disabled={!online} onClick={() => set('create')}>
                    <Plus />
                    Tạo phòng
                    <ChevronRight />
                  </button>
                  <button type="button" onClick={history}>
                    <History />
                    Lịch sử đấu
                    <ArrowUpRight />
                  </button>
                </div>
              </div>
            )}
          </div>
          <footer>
            <span>
              <Signal size={17} color={online ? '#91e1aa' : '#ff723e'} />
              {session.status} {online && prefs.showPing && ' · ' + session.ping + ' ms'}
            </span>
            <span>
              <Radio size={16} /> WEBFPS / ALPHA {VERSION.split('-')[0]}
            </span>
          </footer>
        </main>
      )}
      {session.error && <div role="alert">{session.error}</div>}
    </>
  )
}
const root = document.getElementById('root')
if (root) createRoot(root).render(<App />)
