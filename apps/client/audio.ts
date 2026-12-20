import { prefs } from './session.ts'
import type { Player, Vec } from '../../packages/shared/types.ts'
export class Sound {
  ctx?: AudioContext
  noise?: AudioBuffer
  start() {
    if (this.ctx) return void this.ctx.resume()
    const ctx = new AudioContext()
    this.ctx = ctx
    this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
    const data = this.noise.getChannelData(0)
    for (let k = 0; k < data.length; k++) data[k] = Math.random() * 2 - 1
    const wind = ctx.createBufferSource()
    wind.buffer = this.noise
    wind.loop = true
    const low = ctx.createBiquadFilter()
    low.frequency.value = 250
    const gain = ctx.createGain()
    gain.gain.value = prefs.volume * 0.0006
    wind.connect(low).connect(gain).connect(ctx.destination)
    wind.start()
    const beat = ctx.createBuffer(1, ctx.sampleRate * 8, ctx.sampleRate)
    const samples = beat.getChannelData(0)
    for (let j = 0; j < samples.length; j++) {
      const t = j / ctx.sampleRate,
        step = Math.floor(t * 2)
      const freq = [55, 82.41, 110, 82.41, 65.41, 98, 73.42, 82.41][step % 8]
      const a = t % 0.5
      samples[j] = Math.sin(freq * 2 * Math.PI * a) * Math.sin(a * 2 * Math.PI) * Math.exp(-5 * a)
    }
    const music = ctx.createBufferSource(),
      level = ctx.createGain()
    music.buffer = beat
    music.loop = true
    level.gain.value = prefs.volume * prefs.music * 0.000035
    music.connect(level).connect(ctx.destination)
    music.start()
  }
  play(me: Player, from: Vec, hz: number, duration: number, volume: number, tone = false) {
    const ctx = this.ctx
    if (!ctx || !this.noise) return
    const start = ctx.currentTime
    const fx = ctx.createGain(),
      pan = ctx.createStereoPanner()
    const dx = from.x - me.x,
      dz = from.z - me.z,
      d = Math.hypot(dx, dz)
    pan.pan.value = (dx * Math.cos(me.yaw) - dz * Math.sin(me.yaw)) / Math.max(1, d)
    fx.gain.value = (prefs.volume * prefs.effects * 0.0001 * volume) / (1 + d * 0.18)
    fx.gain.exponentialRampToValueAtTime(0.00001, start + duration)
    fx.connect(pan).connect(ctx.destination)
    if (tone) {
      const osc = ctx.createOscillator()
      osc.frequency.value = hz
      osc.connect(fx)
      osc.start()
      osc.stop(start + duration)
    } else {
      const src = ctx.createBufferSource(),
        filter = ctx.createBiquadFilter()
      filter.frequency.setValueAtTime(hz, start)
      filter.frequency.exponentialRampToValueAtTime(80, start + duration)
      src.buffer = this.noise
      src.connect(filter).connect(fx)
      src.start()
      src.stop(start + duration)
    }
  }
  dispose() {
    void this.ctx?.close()
  }
}
