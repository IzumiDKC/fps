import * as T from 'three'
import { guns } from '../../../packages/game-config/index.ts'
import { Forge, group, canvasMap, pi, type Library, type Profile } from './kit.ts'
const black = 0x272d32,
  iron = 0x505960,
  edge = 0x92989a,
  dark = 0x16191e,
  grip = 0x313436
// Profile dimensions in mm, positive station runs towards the muzzle.
const lengths = [285, 171, 203, 216, 352, 327, 293, 559, 631, 498, 603, 812, 729, 677, 551, 0, 0, 0]
const coats = [
  0x535c67, 0x393e42, 0x978668, 0xb6bbc1, 0x37424b, 0xb4a083, 0x545b48, 0x505962, 0x45494e, 0x727861,
  0x987e5e, 0x989479, 0x50545a, 0x454a51, 0x595e62, 0x59603f, 0xbbbfaa, 0x474f54,
]
export function dimensions(id: number) {
  const kind = guns[id].kind,
    pistol = kind === 1,
    short = kind === 2
  return {
    kind,
    pistol,
    short,
    length: lengths[id],
    support: pistol ? 18 : short ? 188 : kind === 4 ? 323 : id === 14 ? 232 : 271,
    mag: pistol ? 0 : id === 9 ? -95 : id === 5 ? 69 : short ? 91 : kind === 5 ? 270 : 106,
    sight:
      kind === 4
        ? 119
        : pistol
          ? id === 2
            ? 59
            : 53
          : id === 8 || kind === 5
            ? 83
            : id === 4 || id === 6
              ? 85
              : 106,
  }
}
export function gunMesh(lib: Library, id: number, detail: boolean) {
  const { kind, length: L, pistol, short, mag } = dimensions(id)
  const root = new T.Group(),
    moving = group(root),
    slide = group(root)
  moving.name = 'mag'
  slide.name = 'slide'
  const finish = coats[id],
    segments = detail ? 28 : 8
  const f = new Forge(lib, 0.001),
    clip = new Forge(lib, 0.001),
    bolt = new Forge(lib, 0.001)
  const side = (k: string, c: number, pts: Profile, w: number, x = 0, b = 1.25, batch = f) =>
    batch.plate(k, c, pts, w, detail ? b : 0, x, 0, 0, [0, pi / 2, 0], 155)
  const slab = (
    k: string,
    c: number,
    u: number,
    y: number,
    w: number,
    h: number,
    d: number,
    x = 0,
    b = 1,
    batch = f,
  ) => batch.panel(k, c, x, y, -u, w, h, d, detail ? b : 0, [0, 0, 0], 155)
  const tube = (k: string, c: number, from: number, to: number, y: number, r: number, x = 0, batch = f) =>
    batch.rod(k, c, [x, y, -from], [x, y, -to], r, segments)
  const pin = (u: number, y: number, width: number, r = 3.2, batch = f) => {
    batch.rod('alloy', iron, [-width, y, -u], [width, y, -u], r, 10)
    if (detail) batch.rod('metal', dark, [-width - 0.4, y, -u], [width + 0.4, y, -u], r * 0.55, 6)
  }
  const ring = (u: number, y: number, r: number, thick: number, d: number, c: number) => {
    const shape = new T.Shape()
    shape.absarc(0, 0, r, 0, pi * 2, false)
    const hole = new T.Path()
    hole.absarc(0, 0, r - thick, 0, pi * 2, true)
    shape.holes.push(hole)
    const g = new T.ExtrudeGeometry(shape, {
      depth: d,
      bevelThickness: 0.6,
      bevelSize: 0.65,
      bevelSegments: 1,
      curveSegments: detail ? 18 : 6,
    })
    f.add('metal', c, g, 0, y, -u - d / 2, [0, 0, 0], 120)
  }
  const rail = (from: number, to: number, y: number, w = 22) => {
    slab('metal', black, (from + to) / 2, y, w - 5, 5, to - from)
    if (detail) for (let u = from; u < to; u += 10) slab('alloy', iron, u, y + 4, w, 5, 6, 0, 0.65)
  }
  if (!id) {
    side(
      'alloy',
      0xa5afb9,
      [
        [29, 16],
        [48, 24],
        [200, 24],
        [284, 8],
        [213, -18],
        [90, -20],
        [69, -15],
        [30, -14],
      ],
      6,
    )
    side(
      'metal',
      iron,
      [
        [65, 20],
        [186, 20],
        [248, 10],
        [140, 4],
        [76, 6],
      ],
      7,
    )
    side(
      'poly',
      grip,
      [
        [-103, 13],
        [-74, 15],
        [38, 15],
        [35, -16],
        [-26, -11],
        [-102, -17],
      ],
      29,
      0,
      3,
    )
    slab('metal', black, 40, 1, 38, 68, 10)
    for (let i = 0; i < 9; i++) slab('rubber', black, -92 + i * 14, 0, 31, 31, 6)
    pin(-81, 0, 16)
    pin(18, 0, 16)
  } else if (kind === 6) {
    const frag = id === 15,
      h = frag ? 40 : 53
    const body: Profile = [
      [0, -h],
      [21, -h],
      [30, -h + 6],
      [frag ? 36 : 32, -14],
      [frag ? 36 : 32, 15],
      [30, h - 4],
      [22, h],
      [14, h + 3],
      [14, h + 17],
      [0, h + 17],
    ]
    f.add(
      'poly',
      finish,
      new T.LatheGeometry(
        body.map(([x, y]) => new T.Vector2(x, y)),
        segments,
      ),
      0,
      5,
      0,
      [0, 0, 0],
      134,
    )
    for (let i = -2; i <= 2; i++)
      f.add(
        'metal',
        frag ? black : i === 0 ? (id === 16 ? 0x4a9092 : 0xc37a28) : iron,
        new T.TorusGeometry(frag ? 35 - i * i : 32, i === 0 && !frag ? 4 : 1.65, 6, segments),
        0,
        5 + i * 15,
        0,
        [pi / 2, 0, 0],
        90,
      )
    side(
      'metal',
      iron,
      [
        [17, h + 23],
        [-23, h + 23],
        [-47, 13],
        [-46, -38],
        [-41, -37],
        [-40, 10],
        [-18, h + 17],
        [17, h + 17],
      ],
      19,
    )
    f.add('alloy', edge, new T.TorusGeometry(17, 1.6, 6, segments), -21, h + 6, -23, [0, pi / 2, 0], 70)
    pin(11, h + 17, 22)
  } else {
    const wood = id === 8 || id === 14
    const casing = wood ? 'wood' : 'poly',
      body = wood ? 0xa47550 : finish
    // Sculpted backstrap, beavertail and a hollow swept trigger guard.
    side(
      'poly',
      grip,
      [
        [-37, 14],
        [22, 15],
        [31, -8],
        [16, -20],
        [-4, -81],
        [0, -99],
        [-47, -100],
        [-39, -79],
        [-24, -14],
        [-31, -3],
      ],
      34,
      0,
      3,
    )
    if (detail) {
      side(
        'rubber',
        black,
        [
          [-16, -15],
          [9, -19],
          [-11, -87],
          [-39, -88],
        ],
        38,
      )
      for (let i = 0; i < 10; i++) slab('poly', iron, -5 - i * 2.3, -24 - i * 6.5, 39, 2.6, 24, 0, 0.4)
      pin(-15, -54, 20)
    }
    side(
      'metal',
      black,
      [
        [12, 4],
        [64, 4],
        [62, -24],
        [54, -32],
        [14, -32],
        [14, -27],
        [52, -27],
        [57, -22],
        [57, -2],
        [12, -2],
      ],
      14,
    )
    side(
      'alloy',
      edge,
      [
        [27, 3],
        [36, 3],
        [30, -11],
        [36, -21],
        [30, -20],
        [25, -10],
      ],
      9,
    )
    if (pistol) {
      const w = id === 3 ? 42 : 31
      side(
        'poly',
        id === 2 ? finish : grip,
        [
          [-33, 19],
          [L - 18, 19],
          [L - 20, 1],
          [91, 0],
          [58, -8],
          [-21, -4],
        ],
        w,
      )
      side(
        'metal',
        finish,
        [
          [-36, 16],
          [-34, 36],
          [-25, 42],
          [L - 9, 42],
          [L, 35],
          [L, 18],
          [68, 15],
        ],
        w + 2,
        0,
        2,
        bolt,
      )
      if (id === 2) {
        ring(L - 60, 59, 18, 4, 26, black)
        slab('poly', black, L - 60, 43, 34, 8, 43)
      } else if (id === 3) {
        slab('metal', iron, 42, 42, 13, 7, 161, 0, 0.7, bolt)
        for (let n = 0; n < 4; n++) slab('poly', dark, 153 + n * 14, 42, 21, 3, 7, 0, 0.5, bolt)
      }
      slab('metal', iron, L * 0.37, 42, w * 0.65, 3, 44, 0, 0.6, bolt)
      tube('alloy', black, 80, L + (id === 2 ? 48 : 3), 30, id === 2 ? 15 : 8)
      for (const x of [-12, 12]) slab('metal', dark, -21, 47, 9, 11, 18, x, 1, bolt)
      slab('alloy', 0xe8be62, L - 18, 47, 4, 9, 12, 0, 0.5, bolt)
      if (detail) {
        for (let i = 0; i < 10; i++)
          slab('metal', black, i < 6 ? -22 + i * 5 : L - 50 + (i - 6) * 6, 28, w + 3, 19, 2.6, 0, 0.4, bolt)
        for (const x of [-12, 12]) tube('light', edge, -31, -29, 48, 1.7, x, bolt)
        pin(17, 5, w * 0.56)
      }
      slab('poly', black, -24, -104, 42, id === 2 ? 28 : 12, 55, 0, 2.5, clip)
    } else {
      const end = short
        ? id === 6
          ? 202
          : 228
        : id === 11
          ? 430
          : id === 14
            ? 308
            : id === 10
              ? 396
              : id === 9
                ? 302
                : 346
      const w = short ? 49 : 58
      // Machined upper and lower receiver. Port, dust cover, selector and cross pins.
      side(
        'metal',
        finish,
        [
          [-67, 17],
          [-52, 47],
          [-22, 55],
          [end - 12, 55],
          [end, 43],
          [end, 12],
          [171, 6],
          [137, -17],
          [67, -18],
          [59, -3],
          [-27, -2],
          [-58, 6],
        ],
        w,
        0,
        3,
      )
      side(
        'poly',
        black,
        [
          [-61, 12],
          [-31, 22],
          [130, 20],
          [160, 6],
          [142, -7],
          [67, -9],
          [52, 1],
          [-53, 3],
        ],
        w + 2,
      )
      tube('metal', iron, -58, end, 42, 19)
      if (detail) {
        for (const x of [-1, 1]) {
          const offset = x * (w / 2 + 1)
          side(
            'metal',
            dark,
            [
              [2, 28],
              [8, 39],
              [104, 39],
              [117, 30],
              [110, 24],
              [7, 24],
            ],
            2,
            offset,
            0.7,
          )
          slab('alloy', iron, 53, 32, 2.5, 9, 76, offset + x, 0.6, bolt)
          slab('metal', black, 19, 34, 20, 9, 14, offset + x * 7, 1.7, bolt)
          side(
            'alloy',
            iron,
            [
              [37, 8],
              [31, 14],
              [2, 15],
              [8, 9],
            ],
            4,
            offset + x * 2,
          )
          for (let i = 0; i < 3; i++)
            slab('poly', [0xded9bd, 0xd57942, 0xa04431][i], -8 + i * 6, 17, 2, 5, 2, offset, 0.3)
        }
        for (const [u, y] of [
          [-34, 11],
          [36, 12],
          [65, 5],
          [130, 0],
          [152, 33],
          [end - 14, 32],
        ])
          pin(u, y, w / 2 + 2.2, 4)
      }
      const butt = short ? -189 : id === 11 ? -306 : -267
      tube('metal', black, butt + 10, -46, 30, 17)
      if (id === 9) {
        side(
          'poly',
          finish,
          [
            [butt, 58],
            [-68, 58],
            [-32, 8],
            [-66, -17],
            [-176, -23],
            [butt + 12, -49],
          ],
          58,
          0,
          4,
        )
        side(
          'rubber',
          black,
          [
            [butt - 16, 60],
            [butt, 60],
            [butt + 11, -49],
            [butt - 9, -53],
          ],
          61,
          0,
          3,
        )
        if (detail) for (let u = butt + 30; u < -115; u += 12) slab('alloy', black, u, 32, 62, 16, 6)
      } else if (id !== 6 && id !== 5) {
        if (detail) {
          for (let u = butt + 25; u < -122; u += 15) slab('rubber', black, u, 54, 48, 3, 7, 0, 0.6)
        }
        side(
          casing,
          wood ? body : grip,
          [
            [butt, 52],
            [-94, 48],
            [-83, 35],
            [-113, 14],
            [butt + 32, -58],
            [butt + 5, -57],
          ],
          49,
          0,
          4,
        )
        side(
          casing,
          body,
          [
            [butt + 9, 53],
            [-112, 52],
            [-97, 40],
            [-118, 27],
            [butt + 17, 22],
          ],
          56,
          0,
          3,
        )
        side(
          'rubber',
          dark,
          [
            [butt - 13, 54],
            [butt + 1, 54],
            [butt + 12, -60],
            [butt - 6, -61],
          ],
          59,
          0,
          3,
        )
        pin(butt + 35, 16, 27, 5)
      } else for (const x of [-22, 22]) tube('alloy', iron, butt, -30, 20, 6, x)
      tube('metal', black, end - 16, L, 32, kind === 5 ? 15 : 12)
      tube('alloy', iron, end + 11, end + 30, 32, 15)
      if (id === 14) tube('metal', black, end - 10, L, 2, 14)
      else if (kind === 5) tube('metal', iron, end - 8, L - 106, 0, 13)
      const silencer = [5, 9, 12].includes(id)
      tube('metal', black, L - (silencer ? 139 : 49), L, 32, silencer ? 23 : 17)
      for (let i = 0; i < 4; i++)
        tube('alloy', iron, L - 12 - i * 7, L - 9 - i * 7, 32, silencer ? 23.6 : 17.6)
      tube('poly', dark, L, L + 1, 32, 10)
      // Ventilated shroud or ribbed pump.
      const front = short ? 156 : 179
      side(
        casing,
        body,
        [
          [front, 45],
          [end + 30, 45],
          [end + 42, 31],
          [end + 35, 4],
          [end + 13, -9],
          [front + 8, -10],
          [front, 4],
        ],
        w + 6,
        0,
        4,
        id === 13 ? clip : f,
      )
      if (detail)
        for (let u = front + 18; u < end + 23; u += wood || kind === 5 ? 14 : 23) {
          if (wood || kind === 5)
            slab(casing, wood ? 0x815435 : grip, u, 16, w + 10, 53, 6, 0, 2, id === 13 ? clip : f)
          else
            for (const x of [-1, 1]) {
              const at = (w / 2 + 4) * x
              for (const y of [8, 31]) slab('metal', black, u, y, 3, 9, 16, at, 1)
            }
        }
      if (kind !== 5) {
        const h = short ? 159 : kind === 4 ? 78 : 128,
          curve = id === 8 ? 42 : short ? 0 : 14
        const shape = (a: number, b: number): Profile => [
          [mag - a, 3],
          [mag + a, 3],
          [mag + a + 5, -65],
          [mag + a + curve, -b],
          [mag - a + curve, -b - 5],
          [mag - a, -67],
        ]
        side('poly', black, shape(short ? 17 : 32, h), 37, 0, 2, clip)
        slab('rubber', grip, mag + curve, -h, 44, 12, short ? 44 : 75, 0, 2, clip)
        if (detail)
          for (const x of [-20, 20])
            for (let j = -1; j <= 1; j++) {
              const k = mag + j * (short ? 9 : 16)
              side(
                'poly',
                iron,
                [
                  [k, -27],
                  [k + 5, -27],
                  [k + curve + 4, -h + 12],
                  [k + curve, -h + 12],
                ],
                2,
                x,
                0.6,
                clip,
              )
            }
      }
      if (id === 14) {
        tube('alloy', iron, -33, end, 46, 16)
        slab('metal', black, 31, 60, 16, 7, 167)
        pin(37, 17, 35, 11)
      } else rail(-47, end - 7, 61)
      if (detail && id === 13) {
        // A shell carrier is fixed to the left of the receiver.
        slab('rubber', black, 85, 15, 13, 39, 113, -33, 2)
        for (let i = 0; i < 5; i++) {
          const a = 42 + i * 21
          f.rod('poly', 0x8b3025, [-41, -11, -a], [-41, 44, -a], 9.5, 16)
          f.rod('alloy', 0xd69748, [-41, 42, -a], [-41, 53, -a], 10, 20)
          f.rod('alloy', edge, [-41, 53, -a], [-41, 54, -a], 3, 10)
          slab('rubber', black, a, 18, 25, 19, 19, -41, 3)
        }
      }
      if (detail && id === 11) {
        tube('alloy', iron, 4, 110, 28, 9, -37)
        f.rod('alloy', black, [-37, 28, -13], [-73, -2, -13], 6, 16)
        f.rod('rubber', black, [-68, 2, -13], [-84, -12, -13], 12, 16)
      }
      if (detail && [4, 7, 12].includes(id)) {
        tube('metal', iron, end - 123, end - 14, 24, 13, -46)
        tube('poly', black, end - 39, end, 24, 16, -46)
        for (let j = 0; j < 5; j++) tube('rubber', black, end - 118 + j * 7, end - 114 + j * 7, 24, 14, -46)
        slab('metal', iron, end - 49, 25, 21, 32, 18, -36)
      }
      if (id === 8) {
        tube('metal', black, 138, end + 53, 62, 9)
        side(
          'metal',
          black,
          [
            [L - 78, 40],
            [L - 73, 85],
            [L - 54, 85],
            [L - 53, 36],
          ],
          11,
        )
      }
      if (kind === 4) {
        const y = 119
        for (const u of [-7, 105]) {
          slab('metal', iron, u, 81, 35, 27, 26)
          ring(u, y, 27, 7, 19, black)
          pin(u, 73, 21)
        }
        ring(52, y, 21, 3, 254, iron)
        for (const [u, r, d] of [
          [-85, 31, 54],
          [-63, 32, 16],
          [201, 39, 81],
          [155, 31, 26],
          [138, 26, 13],
        ])
          ring(u, y, r, 4, d, black)
        for (let i = 0; i < 8; i++) ring(-103 + i * 3, y, 32, 3, 1.25, iron)
        f.rod('metal', black, [0, 131, -49], [0, 163, -49], 18, 20)
        pin(49, 120, 44, 16)
        tube('window', 0x284459, -101, -98, y, 27)
        if (detail) {
          const glass = new T.Mesh(
            new T.SphereGeometry(0.027, 32, 16, 0, 2 * pi, 0, pi / 2),
            new T.MeshPhysicalMaterial({ color: 0x164056, roughness: 0.076, metalness: 0.4, clearcoat: 1 }),
          )
          glass.scale.y = 0.19
          glass.rotation.x = pi / 2
          glass.position.set(0, 0.119, 0.102)
          root.add(glass)
        }
      } else if (id === 8 || kind === 5 || id === 6 || id === 4) {
        const y = id === 4 || id === 6 ? 85 : 83
        slab('metal', iron, -25, 70, 36, 8, 30)
        for (const x of [-13, 13]) slab('metal', black, -19, y, 7, 16, 21, x)
        slab('alloy', iron, end - 17, y - 10, 6, 31, 10)
        tube('light', edge, end - 24, end - 21, y + 4, 2.5)
      } else {
        // A real aperture with coated glass and a collimator dot.
        slab('alloy', iron, 43, 71, 49, 11, 93)
        slab('metal', black, 43, 81, 45, 18, 61)
        pin(24, 73, 27, 5)
        pin(70, 73, 27, 5)
        if (id === 5 || id === 10) {
          for (const k of [-1, 1]) {
            slab('metal', black, 38, 102, 7, 47, 21, k * 25)
            slab('alloy', iron, 38, 126, 7, 18, 21, k * 20)
          }
          slab('metal', black, 38, 133, 42, 6, 21)
        } else {
          ring(43, 106, 29, 5, 54, black)
          ring(15, 106, 30, 5, 7, iron)
          ring(69, 106, 30, 5, 8, iron)
          for (const k of [-1, 1]) f.rod('metal', iron, [k * 26, 108, -42], [k * 38, 108, -42], 11, 16)
          f.rod('metal', iron, [0, 129, -42], [0, 141, -42], 12, 14)
          if (detail) for (let u = 26; u < 60; u += 4) ring(u, 106, 29.8, 2, 1.5, grip)
        }
        if (detail) {
          const lens = new T.Mesh(
            new T.CircleGeometry(0.023, 40),
            new T.MeshPhysicalMaterial({
              color: 0x4797a6,
              transparent: true,
              opacity: 0.23,
              roughness: 0.13,
              metalness: 0.6,
              depthWrite: false,
            }),
          )
          lens.position.set(0, 0.106, -0.032)
          root.add(lens)
          const dot = new T.Mesh(
            new T.CircleGeometry(0.00155, 16),
            new T.MeshStandardMaterial({ color: 0x000000, emissive: 0xff1905, emissiveIntensity: 2.3 }),
          )
          dot.position.set(0, 0.106, -0.031)
          root.add(dot)
        }
      }
    }
    if (detail && id !== 13) {
      const t = canvasMap(512, 128, (c) => {
        c.fillStyle = '#dfded0'
        c.font = 'bold 43px monospace'
        c.fillText(guns[id].name.toUpperCase() + '   //   07', 8, 52)
        c.font = '25px monospace'
        c.fillText('A ' + (48267 + id * 197) + '   ·   FIELD DIVISION', 8, 93)
        for (let i = 0; i < 22; i++) c.fillRect(402 + i * 4, 67, (i % 3) + 1, 31)
      })
      const m = new T.Mesh(
        new T.PlaneGeometry(0.069, 0.01725),
        new T.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: 0.68 }),
      )
      m.position.set(
        pistol ? (id === 3 ? -0.0225 : -0.0171) : short ? -0.025 : -0.0295,
        pistol ? 0.03 : 0.045,
        pistol ? -0.071 : -0.098,
      )
      m.rotation.y = -pi / 2
      root.add(m)
    }
  }
  f.bake(root)
  clip.bake(moving)
  bolt.bake(slide)
  return root
}
export class Armory {
  lib: Library
  cache = new Map<number, T.Group>()
  constructor(lib: Library) {
    this.lib = lib
  }
  get(id: number, high = false) {
    const key = id + (high ? 100 : 0)
    let model = this.cache.get(key)
    if (!model) {
      model = gunMesh(this.lib, id, high)
      this.cache.set(key, model)
      this.lib.extra.add(model)
    }
    return high ? model : model.clone()
  }
}
