import { z } from 'zod'
import { PROTOCOL } from '../game-config/index.ts'
const num = (min: number, max: number) => z.int().min(min).max(max)
const name = z
  .string()
  .trim()
  .min(1)
  .max(24)
  .regex(/^[\p{L}\p{M}\p{N} ._-]+$/u)
const bool = z.boolean()
const password = z.string().max(48)
export const packet = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('hello'), v: z.literal(PROTOCOL), name, token: z.string().max(64) }),
  z.strictObject({ type: z.literal('ping'), sent: z.number() }),
  z.strictObject({
    type: z.literal('create'),
    title: name,
    mode: num(0, 4),
    map: num(0, 2),
    bots: num(0, 15),
    difficulty: num(0, 2),
    limit: num(1, 50),
    minutes: num(1, 30),
    friendly: bool,
    password,
    private: bool,
  }),
  z.strictObject({ type: z.literal('join'), code: z.string().regex(/^[A-Z0-9]{6}$/), password }),
  z.strictObject({ type: z.literal('chat'), text: z.string().trim().min(1).max(160), team: bool }),
  z.strictObject({ type: z.literal('kick'), id: z.uuid() }),
  z.strictObject({ type: z.literal('buy'), gun: num(0, 17) }),
  z.strictObject({
    type: z.literal('action'),
    value: z.enum(['start', 'restart', 'ready', 'swap', 'leave', 'lobby', 'pickup', 'drop']),
  }),
  z.strictObject({
    type: z.literal('input'),
    seq: num(1, 2147483647),
    x: num(-1, 1),
    z: num(-1, 1),
    yaw: z.number().min(-10000).max(10000),
    pitch: z.number().min(-1.55).max(1.55),
    walk: bool,
    crouch: bool,
    jump: bool,
    shoot: bool,
    aim: bool,
    use: bool,
    reload: bool,
    slot: num(-1, 3),
  }),
])
export type Packet = z.infer<typeof packet>
