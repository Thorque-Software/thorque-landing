// Datos de la escena: disposición de la nave y guion del loop.
// Todo es determinista en función del tiempo t (0..LOOP), así el final coincide con el inicio.

export const LOOP = 28 // segundos
export const STILL_T = 13 // instante representativo (poster / reduced motion / arranque)

export const RUN = 0
export const SETUP = 1
export const STOP = 2
export const IDLE = 3

export const POSE_IDLE = 0
export const POSE_WORK = 1
export const POSE_TABLET = 2

export type MachineKind = "extruder" | "press" | "cutter" | "gantry"

export type MachineDef = {
  kind: MachineKind
  x: number
  z: number
  name: number // índice en labels.machines
  op: number // índice en labels.operators
  order: number
  events: [number, number][] // [t, estado], el primero es t=0
}

export type Seg = {
  t0: number
  t1: number
  pts: number[] // x,z,x,z...
  look: [number, number]
  pose: number
  carry?: boolean
  // precalculado
  cum?: number[]
  len?: number
  face?: number
}

export type OpDef = {
  home: [number, number]
  look: [number, number]
  pose: number
  machine: number // índice en machines o -1
  tone: number
  segs: Seg[]
}

export type Layout = {
  compact: boolean
  lx: number
  lz: number
  az: number
  el: number
  sectors: { key: "production" | "cutting" | "warehouse"; x0: number; x1: number }[]
  belt: { x0: number; x1: number; z: number }
  pallet: [number, number]
  shelves: { x: number; z: number; w: number; ry: number }[]
  stations: { x: number; z: number; flashes: number[] }[]
  machines: MachineDef[]
  ops: OpDef[]
  bubbleA: { machine: number; t0: number; t1: number }
  bubbleB: { machine: number; t0: number; t1: number }
}

const DEG = Math.PI / 180
const rev = (p: number[]) => {
  const out: number[] = []
  for (let i = p.length - 2; i >= 0; i -= 2) out.push(p[i], p[i + 1])
  return out
}
// Punto donde se para el operario frente a una estación (a un costado, para no tapar la tablet).
const stand = (s: { x: number; z: number }): [number, number] => [s.x - 0.65, s.z + 0.45]

function finish(l: Layout): Layout {
  for (const op of l.ops) {
    for (const s of op.segs) {
      const cum = [0]
      let len = 0
      for (let i = 2; i < s.pts.length; i += 2) {
        len += Math.hypot(s.pts[i] - s.pts[i - 2], s.pts[i + 1] - s.pts[i - 1])
        cum.push(len)
      }
      s.cum = cum
      s.len = len
      const n = s.pts.length
      s.face = Math.atan2(s.look[0] - s.pts[n - 2], s.look[1] - s.pts[n - 1])
    }
  }
  return l
}

export function fullLayout(): Layout {
  const s0 = { x: -4.5, z: -0.5 }
  const s1 = { x: 4.6, z: -0.6 }
  const s2 = { x: 11.6, z: 1.2 }
  const a0 = stand(s0)
  const a1 = stand(s1)
  const a2 = stand(s2)
  const beltZ = 2.5
  const m: MachineDef[] = [
    { kind: "extruder", x: -10.4, z: beltZ, name: 0, op: 2, order: 4510, events: [[0, RUN]] },
    { kind: "extruder", x: -10.6, z: -3.5, name: 1, op: 3, order: 4511, events: [[0, RUN]] },
    { kind: "press", x: -5.9, z: -3.5, name: 2, op: 4, order: 4513, events: [[0, SETUP], [15.5, RUN], [24.5, SETUP]] },
    { kind: "press", x: -3.1, z: -3.5, name: 3, op: 0, order: 4512, events: [[0, IDLE], [7.8, RUN], [22.2, IDLE]] },
    { kind: "gantry", x: 2.3, z: beltZ, name: 4, op: 5, order: 4510, events: [[0, RUN]] },
    { kind: "cutter", x: 2.3, z: -3.5, name: 5, op: 1, order: 4509, events: [[0, RUN], [10.5, STOP], [18, RUN]] },
  ]
  const juanWait: [number, number] = [6.6, 0.4]
  const toS0 = [juanWait[0], juanWait[1], a0[0], 0.6, a0[0], a0[1]]
  const s0ToM3 = [a0[0], a0[1], -4.3, 0.55, -3.1, -0.3, -3.1, -1.75]
  const martaHome: [number, number] = [2.3, -1.75]
  const m1Home: [number, number] = [-10.6, -2.0]
  const m1ToS0 = [m1Home[0], m1Home[1], -7.4, -0.1, a0[0], a0[1]]
  const palletStand: [number, number] = [8.9, 4.05]
  const shelfStand: [number, number] = [9.6, -3.7]
  return finish({
    compact: false,
    lx: 28,
    lz: 12,
    az: 23 * DEG,
    el: 35 * DEG,
    sectors: [
      { key: "production", x0: -13.4, x1: -1.5 },
      { key: "cutting", x0: -0.9, x1: 5.6 },
      { key: "warehouse", x0: 6.2, x1: 13.4 },
    ],
    belt: { x0: -8.2, x1: 7.6, z: beltZ },
    pallet: [8.9, beltZ],
    shelves: [
      { x: 9.6, z: -5.05, w: 5.2, ry: 0 },
      { x: 12.8, z: -1.5, w: 3.4, ry: Math.PI / 2 },
    ],
    stations: [
      { ...s0, flashes: [5.7, 18.7, 22.2] },
      { ...s1, flashes: [12.8] },
      { ...s2, flashes: [10.3] },
    ],
    machines: m,
    ops: [
      // Juan: llega, registra, arranca Prensa 2; al final cierra la orden y se va.
      {
        home: juanWait, look: [juanWait[0] + 0.3, juanWait[1] + 2], pose: POSE_IDLE, machine: 3, tone: 0,
        segs: [
          { t0: 0.8, t1: 5.4, pts: toS0, look: [s0.x, s0.z], pose: POSE_TABLET },
          { t0: 6.3, t1: 7.6, pts: s0ToM3, look: [m[3].x, m[3].z], pose: POSE_WORK },
          { t0: 20.5, t1: 21.9, pts: rev(s0ToM3), look: [s0.x, s0.z], pose: POSE_TABLET },
          { t0: 22.8, t1: 27.3, pts: rev(toS0), look: [juanWait[0] + 0.3, juanWait[1] + 2], pose: POSE_IDLE },
        ],
      },
      // Marta: Cortadora 2 se para, registra la parada y vuelve.
      {
        home: martaHome, look: [m[5].x, m[5].z], pose: POSE_WORK, machine: 5, tone: 1,
        segs: [
          { t0: 11.2, t1: 12.5, pts: [martaHome[0], martaHome[1], a1[0], a1[1]], look: [s1.x, s1.z], pose: POSE_TABLET },
          { t0: 13.7, t1: 15.0, pts: [a1[0], a1[1], martaHome[0], martaHome[1]], look: [m[5].x, m[5].z], pose: POSE_WORK },
        ],
      },
      // Extrusora 1
      {
        home: [-10.4, 4.15], look: [-10.4, beltZ], pose: POSE_WORK, machine: 0, tone: 2,
        segs: [
          { t0: 3.0, t1: 4.3, pts: [-10.4, 4.15, -7.9, 4.15], look: [-7.9, beltZ], pose: POSE_WORK },
          { t0: 8.0, t1: 9.3, pts: [-7.9, 4.15, -10.4, 4.15], look: [-10.4, beltZ], pose: POSE_WORK },
        ],
      },
      // Extrusora 2
      {
        home: m1Home, look: [m[1].x, m[1].z], pose: POSE_WORK, machine: 1, tone: 3,
        segs: [
          { t0: 16.5, t1: 18.4, pts: m1ToS0, look: [s0.x, s0.z], pose: POSE_TABLET },
          { t0: 19.2, t1: 21.0, pts: rev(m1ToS0), look: [m[1].x, m[1].z], pose: POSE_WORK },
        ],
      },
      // Prensa 1
      { home: [-5.9, -1.75], look: [m[2].x, m[2].z], pose: POSE_WORK, machine: 2, tone: 4, segs: [] },
      // Cortadora 1
      {
        home: [2.3, 4.15], look: [2.3, beltZ], pose: POSE_WORK, machine: 4, tone: 5,
        segs: [
          { t0: 21.0, t1: 22.2, pts: [2.3, 4.15, 0.5, 4.15], look: [0.5, beltZ], pose: POSE_WORK },
          { t0: 25.0, t1: 26.2, pts: [0.5, 4.15, 2.3, 4.15], look: [2.3, beltZ], pose: POSE_WORK },
        ],
      },
      // Depósito
      {
        home: palletStand, look: [8.9, beltZ], pose: POSE_IDLE, machine: -1, tone: 6,
        segs: [
          { t0: 1.5, t1: 5.2, pts: [palletStand[0], palletStand[1], 10.3, 3.7, 10.3, -1, shelfStand[0], shelfStand[1]], look: [9.6, -5], pose: POSE_WORK, carry: true },
          { t0: 8.0, t1: 10.0, pts: [shelfStand[0], shelfStand[1], a2[0], a2[1]], look: [s2.x, s2.z], pose: POSE_TABLET },
          { t0: 11.0, t1: 12.8, pts: [a2[0], a2[1], shelfStand[0], shelfStand[1]], look: [9.6, -5], pose: POSE_WORK },
          { t0: 13.6, t1: 17.4, pts: [shelfStand[0], shelfStand[1], 9.6, -2.2, 4.6, -2.2, 3.9, -2.7], look: [m[5].x, m[5].z], pose: POSE_IDLE, carry: true },
          { t0: 18.6, t1: 23.4, pts: [3.9, -2.7, 4.6, -2.1, 10.0, -1.8, 10.3, 3.7, palletStand[0], palletStand[1]], look: [8.9, beltZ], pose: POSE_IDLE },
        ],
      },
    ],
    bubbleA: { machine: 3, t0: 7.8, t1: 13.4 },
    bubbleB: { machine: 5, t0: 12.8, t1: 17.6 },
  })
}

export function compactLayout(): Layout {
  const s0 = { x: -0.9, z: -0.5 }
  const s1 = { x: 4.9, z: -0.9 }
  const a0 = stand(s0)
  const a1 = stand(s1)
  const beltZ = 2.6
  const m: MachineDef[] = [
    { kind: "extruder", x: -5.6, z: beltZ, name: 0, op: 2, order: 4510, events: [[0, RUN]] },
    { kind: "press", x: -6.2, z: -3.5, name: 2, op: 4, order: 4513, events: [[0, SETUP], [15.5, RUN], [24.5, SETUP]] },
    { kind: "press", x: -3.2, z: -3.5, name: 3, op: 0, order: 4512, events: [[0, IDLE], [7.8, RUN], [22.2, IDLE]] },
    { kind: "gantry", x: 0.6, z: beltZ, name: 4, op: 5, order: 4510, events: [[0, RUN]] },
    { kind: "cutter", x: 1.6, z: -3.5, name: 5, op: 1, order: 4509, events: [[0, RUN], [10.5, STOP], [18, RUN]] },
  ]
  const juanWait: [number, number] = [5.6, 0.6]
  const toS0 = [juanWait[0], juanWait[1], a0[0], 0.7, a0[0], a0[1]]
  const s0ToM = [a0[0], a0[1], -3.2, -1.75]
  const martaHome: [number, number] = [1.6, -1.75]
  const palletStand: [number, number] = [5.4, 4.15]
  const shelfStand: [number, number] = [6.1, -3.6]
  return finish({
    compact: true,
    lx: 17,
    lz: 12,
    az: 45 * DEG,
    el: 47 * DEG,
    sectors: [
      { key: "production", x0: -8.0, x1: -0.2 },
      { key: "cutting", x0: 0.3, x1: 3.6 },
      { key: "warehouse", x0: 4.1, x1: 8.0 },
    ],
    belt: { x0: -3.4, x1: 4.0, z: beltZ },
    pallet: [5.4, beltZ],
    shelves: [{ x: 6.1, z: -5.05, w: 3.4, ry: 0 }],
    stations: [
      { ...s0, flashes: [5.7, 22.2] },
      { ...s1, flashes: [12.8] },
    ],
    machines: m,
    ops: [
      {
        home: juanWait, look: [juanWait[0] + 1, juanWait[1] + 2], pose: POSE_IDLE, machine: 2, tone: 0,
        segs: [
          { t0: 1.4, t1: 5.4, pts: toS0, look: [s0.x, s0.z], pose: POSE_TABLET },
          { t0: 6.3, t1: 7.6, pts: s0ToM, look: [m[2].x, m[2].z], pose: POSE_WORK },
          { t0: 20.5, t1: 21.9, pts: rev(s0ToM), look: [s0.x, s0.z], pose: POSE_TABLET },
          { t0: 22.8, t1: 26.8, pts: rev(toS0), look: [juanWait[0] + 1, juanWait[1] + 2], pose: POSE_IDLE },
        ],
      },
      {
        home: martaHome, look: [m[4].x, m[4].z], pose: POSE_WORK, machine: 4, tone: 1,
        segs: [
          { t0: 11.0, t1: 12.5, pts: [martaHome[0], martaHome[1], a1[0], a1[1]], look: [s1.x, s1.z], pose: POSE_TABLET },
          { t0: 13.7, t1: 15.2, pts: [a1[0], a1[1], martaHome[0], martaHome[1]], look: [m[4].x, m[4].z], pose: POSE_WORK },
        ],
      },
      {
        home: [-5.6, 4.25], look: [-5.6, beltZ], pose: POSE_WORK, machine: 0, tone: 2,
        segs: [
          { t0: 3.0, t1: 4.3, pts: [-5.6, 4.25, -3.4, 4.3], look: [-3.4, beltZ], pose: POSE_WORK },
          { t0: 8.0, t1: 9.3, pts: [-3.4, 4.3, -5.6, 4.25], look: [-5.6, beltZ], pose: POSE_WORK },
        ],
      },
      { home: [-6.2, -1.75], look: [m[1].x, m[1].z], pose: POSE_WORK, machine: 1, tone: 4, segs: [] },
      {
        home: [0.6, 4.3], look: [0.6, beltZ], pose: POSE_WORK, machine: 3, tone: 5,
        segs: [
          { t0: 21.0, t1: 22.2, pts: [0.6, 4.3, -1.0, 4.3], look: [-1.0, beltZ], pose: POSE_WORK },
          { t0: 25.0, t1: 26.2, pts: [-1.0, 4.3, 0.6, 4.3], look: [0.6, beltZ], pose: POSE_WORK },
        ],
      },
      {
        home: palletStand, look: [5.4, beltZ], pose: POSE_IDLE, machine: -1, tone: 6,
        segs: [
          { t0: 1.5, t1: 5.2, pts: [palletStand[0], palletStand[1], 7.5, 3.8, 7.5, -3.2, shelfStand[0], shelfStand[1]], look: [6.1, -5], pose: POSE_WORK, carry: true },
          { t0: 13.6, t1: 17.4, pts: [shelfStand[0], shelfStand[1], 5.8, -2.4, 3.7, -2.4, 3.3, -2.8], look: [m[4].x, m[4].z], pose: POSE_IDLE, carry: true },
          { t0: 18.6, t1: 23.4, pts: [3.3, -2.8, 3.8, -2.3, 7.5, -1.8, 7.5, 3.8, palletStand[0], palletStand[1]], look: [5.4, beltZ], pose: POSE_IDLE },
        ],
      },
    ],
    bubbleA: { machine: 2, t0: 7.8, t1: 13.4 },
    bubbleB: { machine: 4, t0: 12.8, t1: 17.6 },
  })
}
