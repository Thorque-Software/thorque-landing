// Motor de la mini fábrica: three.js puro, sin dependencias extra.
// Todo el estado visible es función del tiempo acumulado t (0..LOOP), así el loop cierra sin salto.
import {
  BoxGeometry,
  BufferAttribute,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DirectionalLight,
  DynamicDrawUsage,
  HemisphereLight,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  OrthographicCamera,
  PlaneGeometry,
  Quaternion,
  RingGeometry,
  Scene,
  SphereGeometry,
  TorusGeometry,
  Vector3,
  WebGLRenderer,
} from "three"
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js"
import {
  IDLE,
  LOOP,
  POSE_TABLET,
  POSE_WORK,
  RUN,
  SETUP,
  STILL_T,
  STOP,
  compactLayout,
  fullLayout,
  type Layout,
  type MachineDef,
  type OpDef,
} from "./layout"

export type FactoryLabels = {
  sectors: { production: string; cutting: string; warehouse: string }
  status: { running: string; setup: string; stopped: string; idle: string }
  machines: string[]
  operators: string[]
  order: string
  stopReason: string
  shiftCounter: string
  pieces: string
  machinesRunning: string
  pause: string
  play: string
}

export type FactoryOptions = {
  root: HTMLElement
  host: HTMLElement
  overlay: HTMLElement
  labels: FactoryLabels
  still: boolean
  paused: boolean
  onFirstFrame: () => void
  onContextLost: () => void
}

export type FactoryHandle = {
  setPaused: (p: boolean) => void
  dispose: () => void
}

const COL = {
  floor: 0xeceef2,
  sector: 0xe2e5eb,
  line: 0xfbaf3a,
  wall: 0xe6e8ee,
  cap: 0xc9ccd8,
  dark: 0x3a3d55,
  mid: 0x5b5f7a,
  light: 0x8a8ea6,
  detail: 0xc9ccd8,
  pale: 0xdde0e8,
  brand: 0x131325,
  orange: 0xfbaf3a,
  orange2: 0xf8770b,
  box: 0xd9ab72,
  box2: 0xc7975c,
  wood: 0xb8946a,
  belt: 0x2b2d42,
  helmet: 0xffd21f,
  screen: 0x8fdcff,
}
const STATUS_HEX = [0x2fb96b, 0xf5a524, 0xe5484d, 0x9aa0ae]
const STATUS_CSS = ["#2FB96B", "#F5A524", "#E5484D", "#9AA0AE"]
const BODY_TONES = [0x4f6790, 0x5b5f7a, 0x46608c, 0x6a7896, 0x55688a, 0x5b6b8c, 0xf8770b]
const SKIN_TONES = [0xe9b98f, 0xc98e63, 0xf0c8a0, 0x9c6b48, 0xe0ac80, 0xd49b6e, 0xefc29a]
const TOP: Record<string, number> = { extruder: 2.15, press: 3.15, cutter: 2.45, gantry: 2.6 }
const FOOT: Record<string, [number, number]> = {
  extruder: [4.6, 2.0],
  press: [2.6, 2.4],
  cutter: [3.4, 2.2],
  gantry: [1.4, 2.6],
}

const BOX_SPACING = 2.8
const BOX_SPEED = 1.4 // LOOP * BOX_SPEED debe ser múltiplo de BOX_SPACING
const EXIT_LEN = 2.8
const BELT_TOP = 0.72
const COUNTER_BASE = 1240
const COUNTER_STEP = 10
const SWAY = (2.2 * Math.PI) / 180
const K = 1.18 // escala de los operarios
// toda oscilación usa un múltiplo entero de F para que el loop cierre exacto
const F = (Math.PI * 2) / LOOP

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)
const smooth = (v: number) => {
  const c = clamp01(v)
  return c * c * (3 - 2 * c)
}
const fract = (v: number) => v - Math.floor(v)
// arranque y frenada suaves, velocidad constante en el medio
const easeWalk = (u: number) => {
  const a = 0.16
  const k = 1 / (2 * a * (1 - a))
  if (u < a) return u * u * k
  if (u > 1 - a) return 1 - (1 - u) * (1 - u) * k
  return (u - a / 2) / (1 - a)
}

/* ------------------------------------------------------------------ */
/* Geometría estática fusionada con colores por vértice                 */
/* ------------------------------------------------------------------ */

class StaticBuilder {
  parts: any[] = []
  private m = new Matrix4()
  private c = new Color()

  at(x: number, z: number, ry = 0) {
    this.m.makeRotationY(ry)
    this.m.setPosition(x, 0, z)
    return this
  }

  private push(g: any, hex: number) {
    g.applyMatrix4(this.m)
    const n = g.attributes.position.count
    const arr = new Float32Array(n * 3)
    this.c.setHex(hex)
    for (let i = 0; i < n; i++) {
      arr[i * 3] = this.c.r
      arr[i * 3 + 1] = this.c.g
      arr[i * 3 + 2] = this.c.b
    }
    g.setAttribute("color", new BufferAttribute(arr, 3))
    g.deleteAttribute("uv")
    this.parts.push(g)
  }

  /** caja apoyada en y (base) */
  box(w: number, h: number, d: number, hex: number, x: number, y: number, z: number) {
    const g = new BoxGeometry(w, h, d)
    g.translate(x, y + h / 2, z)
    this.push(g, hex)
  }

  /** cilindro centrado en (x,y,z); axis = eje del cilindro */
  cyl(rt: number, rb: number, h: number, seg: number, hex: number, x: number, y: number, z: number, axis: "x" | "y" | "z" = "y") {
    const g = new CylinderGeometry(rt, rb, h, seg)
    if (axis === "x") g.rotateZ(Math.PI / 2)
    else if (axis === "z") g.rotateX(Math.PI / 2)
    g.translate(x, y, z)
    this.push(g, hex)
  }

  /** caja inclinada sobre X (para la tablet), centrada en (x,y,z) */
  tilted(w: number, h: number, d: number, hex: number, x: number, y: number, z: number, rx: number) {
    const g = new BoxGeometry(w, h, d)
    g.rotateX(rx)
    g.translate(x, y, z)
    this.push(g, hex)
  }

  build() {
    const merged = mergeGeometries(this.parts, false)
    for (const p of this.parts) p.dispose()
    this.parts = []
    return merged
  }
}

function buildExtruder(b: StaticBuilder) {
  b.box(4.0, 0.75, 1.2, COL.dark, 0, 0, 0)
  b.box(1.2, 0.95, 1.05, COL.mid, -1.35, 0.75, 0)
  b.cyl(0.3, 0.3, 2.3, 8, COL.light, 0.45, 1.12, 0, "x")
  b.cyl(0.37, 0.37, 0.2, 8, COL.orange2, 0.15, 1.12, 0, "x")
  b.cyl(0.37, 0.37, 0.2, 8, COL.detail, 0.75, 1.12, 0, "x")
  b.cyl(0.37, 0.37, 0.2, 8, COL.detail, 1.3, 1.12, 0, "x")
  b.cyl(0.52, 0.17, 0.72, 6, COL.orange, -0.35, 1.78, 0)
  b.box(0.5, 0.8, 0.85, COL.dark, 1.5, 0.75, 0)
  b.box(0.7, 0.5, 0.08, COL.detail, -1.35, 0.95, 0.53)
  b.cyl(0.12, 0.12, 0.4, 6, COL.detail, -2.0, 1.2, 0, "x")
}

function buildPress(b: StaticBuilder) {
  b.box(1.95, 0.5, 1.7, COL.dark, 0, 0, 0)
  b.box(1.5, 0.35, 1.3, COL.light, 0, 0.5, 0)
  for (const sx of [-0.68, 0.68]) for (const sz of [-0.56, 0.56]) b.cyl(0.09, 0.09, 1.7, 6, COL.detail, sx, 1.65, sz)
  b.box(1.75, 0.65, 1.5, COL.mid, 0, 2.5, 0)
  b.box(1.77, 0.1, 1.52, COL.orange, 0, 2.5, 0)
  b.cyl(0.14, 0.14, 1.0, 6, COL.detail, 0, 2.0, 0)
  b.box(0.5, 0.18, 0.5, COL.dark, 0, 3.15, 0)
}

function buildCutter(b: StaticBuilder, withTable: boolean) {
  if (withTable) {
    b.box(2.6, 0.8, 1.3, COL.dark, 0, 0, 0)
    b.box(2.8, 0.1, 1.45, COL.detail, 0, 0.8, 0)
    b.box(2.3, 0.12, 0.34, COL.pale, 0.1, 0.9, 0)
    b.box(0.2, 1.3, 0.2, COL.mid, 0, 0.9, -0.74)
    b.box(0.2, 1.3, 0.2, COL.mid, 0, 0.9, 0.74)
    b.box(0.42, 0.3, 1.72, COL.mid, 0, 2.1, 0)
    b.box(0.44, 0.07, 1.74, COL.orange, 0, 2.4, 0)
    b.box(0.62, 0.5, 0.95, COL.light, 0, 1.62, 0)
  } else {
    b.box(0.24, 2.25, 0.24, COL.mid, 0, 0, -0.86)
    b.box(0.24, 2.25, 0.24, COL.mid, 0, 0, 0.86)
    b.box(0.46, 0.32, 2.0, COL.mid, 0, 2.25, 0)
    b.box(0.48, 0.07, 2.02, COL.orange, 0, 2.57, 0)
    b.box(0.66, 0.55, 0.95, COL.light, 0, 1.72, 0)
  }
}

function buildConveyor(b: StaticBuilder, x0: number, x1: number, z: number) {
  const len = x1 - x0
  const cx = (x0 + x1) / 2
  b.at(0, 0)
  b.box(len, 0.12, 0.9, COL.mid, cx, 0.46, z)
  b.box(len, 0.14, 1.0, COL.belt, cx, 0.58, z)
  b.box(len, 0.12, 0.08, COL.light, cx, 0.66, z - 0.54)
  b.box(len, 0.12, 0.08, COL.light, cx, 0.66, z + 0.54)
  const n = Math.max(2, Math.round(len / 2.2))
  for (let i = 0; i <= n; i++) {
    const x = x0 + 0.3 + ((len - 0.6) * i) / n
    b.box(0.12, 0.5, 0.12, COL.mid, x, 0, z - 0.42)
    b.box(0.12, 0.5, 0.12, COL.mid, x, 0, z + 0.42)
  }
  // túnel de salida de la extrusora: los bultos aparecen adentro
  b.box(1.1, 0.86, 1.3, COL.mid, x0 + 0.35, BELT_TOP - 0.02, z)
  b.box(1.14, 0.08, 1.34, COL.dark, x0 + 0.35, BELT_TOP + 0.84, z)
  b.cyl(0.11, 0.11, 1.0, 8, COL.light, x1, 0.6, z, "z")
}

function buildShelf(b: StaticBuilder, w: number, seed: number) {
  for (const sx of [-w / 2, w / 2]) for (const sz of [-0.42, 0.42]) b.box(0.1, 2.9, 0.1, COL.dark, sx, 0, sz)
  if (w > 3) for (const sz of [-0.42, 0.42]) b.box(0.1, 2.9, 0.1, COL.dark, 0, 0, sz)
  let r = seed
  const rnd = () => {
    r = (r * 16807) % 2147483647
    return (r & 0xffff) / 0xffff
  }
  for (const y of [0.25, 1.15, 2.05]) {
    b.box(w, 0.08, 0.95, COL.light, 0, y, 0)
    let x = -w / 2 + 0.5
    while (x < w / 2 - 0.4) {
      const k = rnd()
      const bw = 0.55 + rnd() * 0.25
      const bh = 0.42 + rnd() * 0.24
      if (k > 0.2) b.box(bw, bh, 0.62, k > 0.86 ? COL.detail : k > 0.55 ? COL.box2 : COL.box, x, y + 0.08, 0)
      x += bw + 0.14 + rnd() * 0.2
    }
  }
}

function buildStation(b: StaticBuilder) {
  b.cyl(0.3, 0.36, 0.07, 8, COL.mid, 0, 0.035, 0)
  b.box(0.09, 1.1, 0.09, COL.light, 0, 0.07, 0)
  b.tilted(0.7, 0.5, 0.07, COL.brand, 0, 1.3, 0, -0.5)
}

function buildStatic(l: Layout, tabletYaw: number) {
  const b = new StaticBuilder()
  const hx = l.lx / 2
  const hz = l.lz / 2
  b.at(0, 0)
  // losa
  b.box(l.lx, 0.5, l.lz, COL.floor, 0, -0.5, 0)
  // sectores pintados
  const z0 = -hz + 0.75
  const z1 = hz - 0.55
  for (const s of l.sectors) {
    const w = s.x1 - s.x0
    const cx = (s.x0 + s.x1) / 2
    const cz = (z0 + z1) / 2
    b.box(w, 0.02, z1 - z0, COL.sector, cx, 0, cz)
    const t = 0.09
    b.box(w, 0.03, t, COL.line, cx, 0, z0)
    b.box(w, 0.03, t, COL.line, cx, 0, z1)
    b.box(t, 0.03, z1 - z0, COL.line, s.x0, 0, cz)
    b.box(t, 0.03, z1 - z0, COL.line, s.x1, 0, cz)
  }
  // paredes bajas en los dos lados del fondo
  const wh = 1.5
  const wc = 0.25 // eje de la pared respecto del borde de la losa
  b.box(l.lx - 0.24, wh, 0.26, COL.wall, 0.02, 0, -hz + wc)
  b.box(0.26, wh, l.lz - 0.7, COL.wall, -hx + wc, 0, -0.1)
  b.box(l.lx - 0.2, 0.08, 0.34, COL.cap, 0.02, wh, -hz + wc)
  b.box(0.34, 0.08, l.lz - 0.66, COL.cap, -hx + wc, wh, -0.1)
  // pilares: sobresalen de la pared en todas las caras (sin caras coplanares)
  const np = Math.round(l.lx / 4.6)
  for (let i = 0; i <= np; i++) b.box(0.46, wh + 0.4, 0.46, COL.cap, -hx + wc + ((l.lx - 0.56) * i) / np, 0, -hz + wc)
  const nq = Math.round(l.lz / 4)
  for (let i = 1; i <= nq; i++) b.box(0.46, wh + 0.4, 0.46, COL.cap, -hx + wc, 0, -hz + wc + ((l.lz - 0.62) * i) / nq)

  buildConveyor(b, l.belt.x0, l.belt.x1, l.belt.z)

  for (const m of l.machines) {
    b.at(m.x, m.z)
    if (m.kind === "extruder") buildExtruder(b)
    else if (m.kind === "press") buildPress(b)
    else buildCutter(b, m.kind === "cutter")
  }
  l.shelves.forEach((s, i) => {
    b.at(s.x, s.z, s.ry)
    buildShelf(b, s.w, 7 + i * 131)
  })
  for (const s of l.stations) {
    b.at(s.x, s.z, tabletYaw)
    buildStation(b)
  }
  // pallet con bultos apilados
  b.at(l.pallet[0], l.pallet[1])
  b.box(1.5, 0.14, 1.3, COL.wood, 0, 0, 0)
  b.box(0.62, 0.5, 0.62, COL.box, -0.36, 0.14, -0.3)
  b.box(0.62, 0.5, 0.62, COL.box2, 0.36, 0.14, -0.3)
  b.box(0.62, 0.5, 0.62, COL.box, 0.36, 0.14, 0.34)
  b.box(0.62, 0.5, 0.62, COL.box2, -0.36, 0.14, 0.34)
  b.box(0.62, 0.5, 0.62, COL.box, 0.3, 0.64, -0.26)
  return b.build()
}

/* ------------------------------------------------------------------ */

function blobTexture() {
  const c = document.createElement("canvas")
  c.width = c.height = 64
  const g = c.getContext("2d")
  if (g) {
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32)
    grad.addColorStop(0, "rgba(255,255,255,1)")
    grad.addColorStop(0.45, "rgba(255,255,255,0.62)")
    grad.addColorStop(0.8, "rgba(255,255,255,0.12)")
    grad.addColorStop(1, "rgba(255,255,255,0)")
    g.fillStyle = grad
    g.fillRect(0, 0, 64, 64)
  }
  return new CanvasTexture(c)
}

function el(tag: string, cls: string, parent?: HTMLElement, text?: string) {
  const e = document.createElement(tag)
  e.className = cls
  if (text !== undefined) e.textContent = text
  if (parent) parent.appendChild(e)
  return e
}

type Bubble = {
  root: HTMLElement
  inner: HTMLElement
  tail: HTMLElement
  on: boolean
  w: number
  h: number
  lx: number
  ly: number
  ltx: number
}

function makeBubble(parent: HTMLElement, extra = ""): Bubble {
  const root = el("div", "fx-factory-bubble " + extra, parent)
  const inner = el("div", "fx-factory-bubble-in", root)
  const tail = el("span", "fx-factory-bubble-tail", root)
  return { root, inner, tail, on: false, w: 0, h: 0, lx: -1, ly: -1, ltx: -1 }
}

function fmt(n: number) {
  const lang = (typeof document !== "undefined" && document.documentElement.lang) || "es"
  const sep = lang.toLowerCase().startsWith("en") ? "," : "."
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, sep)
}

/* ------------------------------------------------------------------ */

export function createFactory(opts: FactoryOptions): FactoryHandle | null {
  const { root, host, overlay, labels } = opts
  if (typeof window === "undefined") return null

  // 1) contexto WebGL: si no hay, no se muestra nada (queda el poster)
  const canvas = document.createElement("canvas")
  canvas.className = "fx-factory-canvas"
  canvas.setAttribute("aria-hidden", "true")
  let gl: any = null
  try {
    gl = canvas.getContext("webgl2", {
      alpha: true,
      antialias: true,
      depth: true,
      stencil: false,
      premultipliedAlpha: true,
      powerPreference: "default",
    })
  } catch {
    gl = null
  }
  if (!gl) return null
  let renderer: any
  try {
    renderer = new WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true })
  } catch {
    return null
  }

  const mq = (q: string) => (window.matchMedia ? window.matchMedia(q).matches : false)
  const isMobile = window.innerWidth < 768 || mq("(pointer: coarse)")
  const canHover = mq("(hover: hover) and (pointer: fine)")
  let pixelRatio = Math.min(window.devicePixelRatio || 1, 2)
  renderer.setPixelRatio(pixelRatio)
  renderer.setClearColor(0x000000, 0)
  // a GPU that rejects a shader would leave an empty picture: treat it like a lost context,
  // so the scene steps aside and the poster stays
  let shaderFailed = false
  let firstDone = false
  renderer.debug.onShaderError = () => {
    shaderFailed = true
    if (firstDone) opts.onContextLost()
  }
  host.appendChild(canvas)

  const scene = new Scene()
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 300)
  scene.add(new HemisphereLight(0xffffff, 0xcfd3df, 2.25))
  const sun = new DirectionalLight(0xffffff, 1.35)
  sun.position.set(-0.45, 1, 0.55)
  scene.add(sun)

  // recursos compartidos entre reconstrucciones (desktop <-> mobile)
  const blobTex = blobTexture()
  const disposables: any[] = [blobTex]
  const track = <T>(o: T): T => {
    disposables.push(o)
    return o
  }

  // scratch (sin asignaciones por frame)
  const v = new Vector3()
  const pos = new Vector3()
  const scl = new Vector3()
  const one = new Vector3(1, 1, 1)
  const q = new Quaternion()
  const q2 = new Quaternion()
  const qYaw = new Quaternion()
  const qId = new Quaternion()
  const m4 = new Matrix4()
  const AX = new Vector3(1, 0, 0)
  const AY = new Vector3(0, 1, 0)
  const cA = new Color()
  const cB = new Color()
  const statusColors = STATUS_HEX.map((h) => new Color(h))
  const screenBase = new Color(COL.screen)
  const screenFlash = new Color(0xffffff)

  let W = 1
  let H = 1
  let pxPerUnit = 1
  let t = STILL_T
  let disposed = false

  /* ---------------- mundo (se reconstruye al cambiar de layout) ---------------- */
  type World = ReturnType<typeof buildWorld>
  let world: World | null = null

  function buildWorld(l: Layout) {
    const own: any[] = []
    const keep = <T>(o: T): T => {
      own.push(o)
      return o
    }
    const group: any[] = []
    const add = (o: any) => {
      scene.add(o)
      group.push(o)
      return o
    }
    const nM = l.machines.length
    const nO = l.ops.length
    const nS = l.stations.length

    // estático
    const staticGeo = keep(buildStatic(l, l.az))
    const staticMat = keep(new MeshLambertMaterial({ vertexColors: true }))
    add(new Mesh(staticGeo, staticMat))

    // sombras blob
    const blobGeo = keep(new PlaneGeometry(1, 1))
    blobGeo.rotateX(-Math.PI / 2)
    const slabMat = keep(new MeshBasicMaterial({ map: blobTex, color: 0x131325, transparent: true, opacity: 0.2, depthWrite: false }))
    const slab = add(new Mesh(blobGeo, slabMat))
    slab.position.set(0.4, -1.5, 0.6)
    slab.scale.set(l.lx * 1.32, 1, l.lz * 1.6)
    const blobMat = keep(new MeshBasicMaterial({ map: blobTex, color: 0x131325, transparent: true, opacity: 0.3, depthWrite: false }))
    const nStaticBlobs = nM + nS + l.shelves.length + 2
    const blobs = add(new InstancedMesh(blobGeo, blobMat, nO + nStaticBlobs))
    blobs.frustumCulled = false
    blobs.renderOrder = 1
    {
      let i = nO
      const put = (x: number, z: number, sx: number, sz: number, ry = 0) => {
        pos.set(x, 0.045, z)
        q.setFromAxisAngle(AY, ry)
        scl.set(sx, 1, sz)
        m4.compose(pos, q, scl)
        blobs.setMatrixAt(i++, m4)
      }
      for (const m of l.machines) put(m.x + 0.15, m.z + 0.2, FOOT[m.kind][0] * 1.25, FOOT[m.kind][1] * 1.35)
      for (const s of l.stations) put(s.x, s.z, 1.3, 1.3)
      for (const s of l.shelves) put(s.x + 0.1, s.z + 0.15, s.w * 1.2, 2.0, s.ry)
      put(l.pallet[0] + 0.1, l.pallet[1] + 0.15, 2.5, 2.3)
      put((l.belt.x0 + l.belt.x1) / 2, l.belt.z + 0.2, (l.belt.x1 - l.belt.x0) * 1.12, 2.3)
    }

    // anillos de estado
    const ringGeo = keep(new TorusGeometry(0.44, 0.12, 6, 20))
    ringGeo.rotateX(Math.PI / 2)
    const ringMat = keep(new MeshBasicMaterial())
    const rings = add(new InstancedMesh(ringGeo, ringMat, nM))
    rings.frustumCulled = false
    rings.instanceMatrix.setUsage(DynamicDrawUsage)

    // partes móviles de las máquinas
    const unitBox = keep(new BoxGeometry(1, 1, 1))
    const partMat = keep(new MeshLambertMaterial())
    const parts = add(new InstancedMesh(unitBox, partMat, nM))
    parts.frustumCulled = false
    parts.instanceMatrix.setUsage(DynamicDrawUsage)
    for (let i = 0; i < nM; i++) parts.setColorAt(i, cA.setHex(l.machines[i].kind === "extruder" ? COL.orange2 : COL.detail))

    // pantallas de las tablets
    const screenGeo = keep(new BoxGeometry(0.58, 0.38, 0.02))
    const screenMat = keep(new MeshBasicMaterial())
    const screens = add(new InstancedMesh(screenGeo, screenMat, nS))
    screens.frustumCulled = false
    const pingGeo = keep(new RingGeometry(0.5, 0.62, 28))
    pingGeo.rotateX(-Math.PI / 2)
    const pings: any[] = []
    for (let i = 0; i < nS; i++) {
      const mat = keep(new MeshBasicMaterial({ color: COL.orange, transparent: true, opacity: 0, depthWrite: false }))
      const p = add(new Mesh(pingGeo, mat))
      p.position.set(l.stations[i].x, 0.06, l.stations[i].z)
      p.visible = false
      p.renderOrder = 2
      pings.push(p)
    }

    // bultos (cinta + el que lleva el operario del depósito)
    const beltStart = l.belt.x0 + 0.4
    const rideLen = l.belt.x1 - 0.25 - beltStart
    const nBoxes = Math.ceil((rideLen + EXIT_LEN) / BOX_SPACING)
    const boxGeo = keep(new BoxGeometry(0.62, 0.5, 0.62))
    const boxMat = keep(new MeshLambertMaterial({ color: COL.box }))
    const boxes = add(new InstancedMesh(boxGeo, boxMat, nBoxes + 1))
    boxes.frustumCulled = false
    boxes.instanceMatrix.setUsage(DynamicDrawUsage)

    // operarios
    const bodyGeo = keep(new BoxGeometry(0.56, 0.66, 0.36))
    const headGeo = keep(new SphereGeometry(0.2, 8, 6))
    const dome = new SphereGeometry(0.245, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2)
    const brim = new CylinderGeometry(0.3, 0.3, 0.04, 10)
    brim.translate(0, 0.02, 0.03)
    const helmetGeo = keep(mergeGeometries([dome, brim], false))
    dome.dispose()
    brim.dispose()
    const limbGeo = keep(new BoxGeometry(1, 1, 1))
    limbGeo.translate(0, -0.5, 0)
    const opMat = keep(new MeshLambertMaterial())
    const helmetMat = keep(new MeshLambertMaterial({ color: COL.helmet }))
    const bodies = add(new InstancedMesh(bodyGeo, opMat, nO))
    const heads = add(new InstancedMesh(headGeo, opMat, nO))
    const helmets = add(new InstancedMesh(helmetGeo, helmetMat, nO))
    const limbs = add(new InstancedMesh(limbGeo, opMat, nO * 4))
    for (const im of [bodies, heads, helmets, limbs, blobs]) {
      im.frustumCulled = false
      im.instanceMatrix.setUsage(DynamicDrawUsage)
    }
    for (let i = 0; i < nO; i++) {
      const tone = l.ops[i].tone
      bodies.setColorAt(i, cA.setHex(BODY_TONES[tone % BODY_TONES.length]))
      heads.setColorAt(i, cA.setHex(SKIN_TONES[tone % SKIN_TONES.length]))
      limbs.setColorAt(i * 4, cA.setHex(COL.dark))
      limbs.setColorAt(i * 4 + 1, cA.setHex(COL.dark))
      cA.setHex(tone === 6 ? COL.mid : BODY_TONES[tone % BODY_TONES.length])
      limbs.setColorAt(i * 4 + 2, cA)
      limbs.setColorAt(i * 4 + 3, cA)
    }

    /* ---------- DOM superpuesto ---------- */
    const layer = el("div", "fx-factory-layer" + (l.compact ? " is-compact" : ""), overlay)
    layer.setAttribute("aria-hidden", "true")
    const sectorEls = l.sectors.map((s) => {
      const chip = el("div", "fx-factory-sector", layer)
      el("span", "", chip, labels.sectors[s.key])
      return chip
    })
    const hud = el("div", "fx-factory-hud", layer)
    const chip1 = el("div", "fx-factory-chip", hud)
    el("span", "fx-factory-chip-label", chip1, labels.shiftCounter)
    const counterWrap = el("span", "fx-factory-chip-value", chip1)
    const counterNum = el("b", "fx-factory-num", counterWrap, fmt(COUNTER_BASE))
    counterWrap.appendChild(document.createTextNode(" " + labels.pieces))
    const chip2 = el("div", "fx-factory-chip fx-factory-chip-row", hud)
    el("span", "fx-factory-dot", chip2).style.background = STATUS_CSS[RUN]
    const runningText = el("span", "", chip2, "")

    const name = (m: MachineDef) => labels.machines[m.name] || `M${m.name + 1}`
    const opName = (m: MachineDef) => labels.operators[m.op] || ""
    const bubA = makeBubble(layer)
    const bubB = makeBubble(layer)
    const mA = l.machines[l.bubbleA.machine]
    const mB = l.machines[l.bubbleB.machine]
    el("span", "fx-factory-dot", bubA.inner).style.background = STATUS_CSS[RUN]
    el("span", "", bubA.inner, [opName(mA), name(mA), `${labels.order} ${mA.order}`].filter(Boolean).join(" · "))
    el("span", "fx-factory-dot", bubB.inner).style.background = STATUS_CSS[STOP]
    el("span", "", bubB.inner, labels.stopReason)
    // tarjeta de hover (opcional, solo con mouse)
    const card = makeBubble(layer, "fx-factory-card")
    const cardTitle = el("strong", "fx-factory-card-title", card.inner)
    const cardStatus = el("span", "fx-factory-card-status", card.inner)
    const cardDot = el("span", "fx-factory-dot", cardStatus)
    const cardStatusText = el("span", "", cardStatus)
    const cardMeta = el("span", "fx-factory-card-meta", card.inner)
    for (const b of [bubA, bubB]) {
      b.w = b.root.offsetWidth
      b.h = b.root.offsetHeight
    }

    return {
      l, own, group, nM, nO, nS, blobs, rings, parts, screens, pings, boxes, nBoxes, beltStart, rideLen,
      bodies, heads, helmets, limbs, layer, sectorEls, counterNum, counterWrap, runningText, bubA, bubB,
      card, cardTitle, cardDot, cardStatusText, cardMeta,
      yaw: new Float32Array(nO),
      mStatus: new Int8Array(nM),
      mx: new Float32Array(nM), // posiciones de máquinas en pantalla (hover)
      my: new Float32Array(nM),
      lastCount: -1, lastRunning: -1, lastFade: -1, hover: -1, hoverStatus: -1,
    }
  }

  function destroyWorld(w: World) {
    for (const o of w.group) scene.remove(o)
    for (const o of w.own) o.dispose?.()
    w.layer.remove()
  }

  /* ---------------- cámara ---------------- */
  const fit = { l: -1, r: 1, t: 1, b: -1 }
  function fitCamera(l: Layout) {
    const sa = Math.sin(l.az), ca = Math.cos(l.az), se = Math.sin(l.el), ce = Math.cos(l.el)
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity
    const hx = l.lx / 2 + 0.2, hz = l.lz / 2 + 0.2
    for (let i = 0; i < 8; i++) {
      const x = i & 1 ? hx : -hx
      const y = i & 2 ? 2.0 : -0.75
      const z = i & 4 ? hz : -hz
      const px = x * ca - z * sa
      const py = -x * sa * se + y * ce - z * ca * se
      if (px < x0) x0 = px
      if (px > x1) x1 = px
      if (py < y0) y0 = py
      if (py > y1) y1 = py
    }
    const padT = l.compact ? 58 : 22
    const padB = l.compact ? 14 : 16
    const padX = l.compact ? 3 : 18
    const aw = Math.max(50, W - padX * 2)
    const ah = Math.max(50, H - padT - padB)
    const s = Math.min(aw / (x1 - x0), ah / (y1 - y0)) * 0.985
    pxPerUnit = s
    const cx = (x0 + x1) / 2
    const cy = (y0 + y1) / 2
    fit.l = cx - (padX + aw / 2) / s
    fit.r = fit.l + W / s
    fit.t = cy + (padT + ah / 2) / s
    fit.b = fit.t - H / s
    camera.left = fit.l
    camera.right = fit.r
    camera.top = fit.t
    camera.bottom = fit.b
    camera.updateProjectionMatrix()
  }
  function aimCamera(l: Layout, az: number) {
    const ce = Math.cos(l.el)
    camera.position.set(Math.sin(az) * ce * 80, Math.sin(l.el) * 80, Math.cos(az) * ce * 80)
    camera.lookAt(0, 0, 0)
  }

  /* ---------------- evaluación del guion ---------------- */
  const st = { cur: 0, prev: 0, k: 1, since: 99 }
  function statusAt(m: MachineDef, time: number) {
    const ev = m.events
    let i = 0
    for (let j = 1; j < ev.length; j++) if (time >= ev[j][0]) i = j
    st.cur = ev[i][1]
    st.prev = ev[i > 0 ? i - 1 : ev.length - 1][1]
    st.since = i > 0 ? time - ev[i][0] : 99
    st.k = clamp01(st.since / 0.45)
  }

  const os = { x: 0, z: 0, yaw: 0, phase: 0, moving: 0, pose: 0, carry: 0 }
  function opAt(op: OpDef, time: number) {
    os.x = op.home[0]
    os.z = op.home[1]
    os.yaw = Math.atan2(op.look[0] - op.home[0], op.look[1] - op.home[1])
    os.pose = op.pose
    os.moving = 0
    os.phase = 0
    os.carry = 0
    const segs = op.segs
    for (let i = 0; i < segs.length; i++) {
      const s = segs[i]
      if (s.carry && time >= s.t0 - 0.4 && time < s.t1 + 0.3) {
        os.carry = Math.min(clamp01((time - (s.t0 - 0.4)) / 0.3), clamp01((s.t1 + 0.3 - time) / 0.25))
      }
      if (time < s.t0) break
      const p = s.pts
      if (time < s.t1) {
        const u = (time - s.t0) / (s.t1 - s.t0)
        const d = easeWalk(u) * (s.len as number)
        const cum = s.cum as number[]
        let j = 1
        while (j < cum.length - 1 && cum[j] < d) j++
        const a = (j - 1) * 2
        const f = (d - cum[j - 1]) / Math.max(1e-4, cum[j] - cum[j - 1])
        const dx = p[a + 2] - p[a]
        const dz = p[a + 3] - p[a + 1]
        os.x = p[a] + dx * f
        os.z = p[a + 1] + dz * f
        os.yaw = Math.atan2(dx, dz)
        os.moving = Math.min(1, Math.min(u, 1 - u) * 9)
        os.phase = d * 3.3
        os.pose = s.carry ? 3 : 0
      } else {
        os.x = p[p.length - 2]
        os.z = p[p.length - 1]
        os.yaw = s.face as number
        os.pose = s.pose
        if (s.carry && time < s.t1 + 0.3) os.pose = 3
      }
    }
  }

  function limb(w: World, idx: number, x: number, y: number, z: number, ang: number, sx: number, sy: number, sz: number) {
    pos.set(x, y, z)
    q.setFromAxisAngle(AX, ang)
    q2.multiplyQuaternions(qYaw, q)
    scl.set(sx * K, sy * K, sz * K)
    m4.compose(pos, q2, scl)
    w.limbs.setMatrixAt(idx, m4)
  }

  /* ---------------- update por frame ---------------- */
  function update(dt: number, snap: boolean) {
    const w = world
    if (!w) return
    const l = w.l
    aimCamera(l, l.az + SWAY * Math.sin((t / LOOP) * Math.PI * 2))

    // máquinas: anillo de estado + parte móvil
    let running = 0
    const boxTravel = t * BOX_SPEED
    for (let i = 0; i < w.nM; i++) {
      const m = l.machines[i]
      statusAt(m, t)
      const cur = st.cur
      w.mStatus[i] = cur
      if (cur === RUN) running++
      cA.copy(statusColors[st.prev]).lerp(statusColors[cur], smooth(st.k))
      const run = (st.prev === RUN ? 1 : 0) + ((cur === RUN ? 1 : 0) - (st.prev === RUN ? 1 : 0)) * smooth(st.since / 0.8)
      let pulse = 1
      if (cur === RUN) pulse = 1 + 0.05 * Math.sin(t * F * 11 + i)
      else if (cur === STOP) {
        const blink = 0.5 + 0.5 * Math.sin(t * F * 29)
        pulse = 1.08 + 0.14 * blink
        cA.multiplyScalar(0.72 + 0.28 * blink)
      } else if (cur === SETUP) pulse = 1 + 0.07 * Math.sin(t * F * 14)
      else pulse = 0.9
      const pop = 1 + 0.55 * (1 - smooth(st.since / 0.6))
      const top = TOP[m.kind]
      pos.set(m.x, top + 0.72 + 0.06 * Math.sin(t * F * 7 + i * 1.7), m.z)
      scl.setScalar(pulse * pop)
      m4.compose(pos, qId, scl)
      w.rings.setMatrixAt(i, m4)
      w.rings.setColorAt(i, cA)

      if (m.kind === "press") {
        const c = Math.max(0, Math.sin(t * F * 16 + i * 2.1))
        pos.set(m.x, 1.95 - 0.72 * run * c * c, m.z)
        scl.set(1.15, 0.4, 0.95)
        m4.compose(pos, qId, scl)
      } else if (m.kind === "extruder") {
        pos.set(m.x - 2.12, 1.2, m.z)
        q.setFromAxisAngle(AX, t * F * 23 * (cur === RUN ? 1 : 0))
        scl.set(0.1, 0.78, 0.2)
        m4.compose(pos, q, scl)
      } else {
        let chop: number
        if (m.kind === "gantry") {
          const tau = fract((boxTravel - (m.x - w.beltStart)) / BOX_SPACING)
          chop = Math.pow(Math.max(0, Math.cos((tau - 0.5) * Math.PI * 2)), 5)
          pos.set(m.x, 1.5 - 0.5 * run * chop, m.z)
        } else {
          chop = Math.pow(Math.max(0, Math.sin(t * F * 12)), 4)
          pos.set(m.x, 1.42 - 0.38 * run * chop, m.z)
        }
        scl.set(0.08, 0.46, 0.8)
        m4.compose(pos, qId, scl)
      }
      w.parts.setMatrixAt(i, m4)
    }
    w.rings.instanceMatrix.needsUpdate = true
    w.rings.instanceColor.needsUpdate = true
    w.parts.instanceMatrix.needsUpdate = true

    // bultos sobre la cinta
    const total = w.nBoxes * BOX_SPACING
    const by = BELT_TOP + 0.25
    const tx = l.pallet[0] - 0.34
    const tz = l.pallet[1] + 0.3
    const ty = 0.14 + 0.5 + 0.25
    const endX = w.beltStart + w.rideLen
    for (let i = 0; i < w.nBoxes; i++) {
      const s = (boxTravel + i * BOX_SPACING) % total
      let sc = 1
      if (s <= w.rideLen) {
        pos.set(w.beltStart + s, by, l.belt.z)
      } else {
        const u = (s - w.rideLen) / EXIT_LEN
        if (u >= 1) sc = 0
        else {
          const h = smooth(u / 0.42)
          pos.set(endX + (tx - endX) * h, by + (ty - by) * h + Math.sin(Math.PI * h) * 0.45, l.belt.z + (tz - l.belt.z) * h)
          sc = 1 - smooth((u - 0.8) / 0.2)
        }
      }
      if (sc <= 0.001) {
        pos.set(tx, ty, tz)
        sc = 0.0001
      }
      scl.setScalar(sc)
      m4.compose(pos, qId, scl)
      w.boxes.setMatrixAt(i, m4)
    }

    // operarios
    let carried = false
    for (let i = 0; i < w.nO; i++) {
      const op = l.ops[i]
      opAt(op, t)
      let yaw = w.yaw[i]
      if (snap) yaw = os.yaw
      else {
        let d = os.yaw - yaw
        d = Math.atan2(Math.sin(d), Math.cos(d))
        yaw += d * Math.min(1, dt * 9)
      }
      w.yaw[i] = yaw
      const x = os.x, z = os.z
      const bob = Math.abs(Math.sin(os.phase)) * 0.07 * os.moving
      const sy = Math.sin(yaw), cy = Math.cos(yaw)
      qYaw.setFromAxisAngle(AY, yaw)
      scl.setScalar(K)
      pos.set(x, (1.05 + bob) * K, z)
      m4.compose(pos, qYaw, scl)
      w.bodies.setMatrixAt(i, m4)
      pos.y = (1.6 + bob) * K
      m4.compose(pos, qYaw, scl)
      w.heads.setMatrixAt(i, m4)
      pos.y = (1.64 + bob) * K
      m4.compose(pos, qYaw, scl)
      w.helmets.setMatrixAt(i, m4)

      const swing = Math.sin(os.phase) * 0.62 * os.moving
      let armL = -swing * 0.8
      let armR = swing * 0.8
      let pose = os.pose
      if (pose === POSE_WORK && op.machine >= 0) {
        const ms = w.mStatus[op.machine]
        if (ms === STOP || ms === IDLE) pose = 0
      }
      if (pose === POSE_WORK) {
        armL = -0.95 + 0.28 * Math.sin(t * F * 22 + i * 1.3)
        armR = -0.95 + 0.28 * Math.sin(t * F * 22 + i * 1.3 + 2.2)
      } else if (pose === POSE_TABLET) {
        armR = -1.25 + 0.12 * Math.sin(t * F * 40)
        armL = -0.1
      } else if (pose === 3) {
        armL = armR = -1.15
      } else if (os.moving === 0) {
        armL = 0.05 * Math.sin(t * F * 6 + i)
        armR = -armL
      }
      const lx = 0.14 * K, ax = 0.36 * K
      limb(w, i * 4, x - lx * cy, (0.74 + bob) * K, z + lx * sy, swing, 0.21, 0.74, 0.23)
      limb(w, i * 4 + 1, x + lx * cy, (0.74 + bob) * K, z - lx * sy, -swing, 0.21, 0.74, 0.23)
      limb(w, i * 4 + 2, x - ax * cy, (1.36 + bob) * K, z + ax * sy, armL, 0.15, 0.62, 0.17)
      limb(w, i * 4 + 3, x + ax * cy, (1.36 + bob) * K, z - ax * sy, armR, 0.15, 0.62, 0.17)

      pos.set(x, 0.045, z)
      scl.set(1.15, 1, 1.15)
      m4.compose(pos, qId, scl)
      w.blobs.setMatrixAt(i, m4)

      if (os.carry > 0) {
        carried = true
        pos.set(x + sy * 0.52 * K, (1.02 + bob) * K, z + cy * 0.52 * K)
        scl.setScalar(Math.max(0.0001, os.carry * 0.9))
        m4.compose(pos, qYaw, scl)
        w.boxes.setMatrixAt(w.nBoxes, m4)
      }
    }
    if (!carried) {
      pos.set(0, -5, 0)
      scl.setScalar(0.0001)
      m4.compose(pos, qId, scl)
      w.boxes.setMatrixAt(w.nBoxes, m4)
    }
    w.boxes.instanceMatrix.needsUpdate = true
    w.bodies.instanceMatrix.needsUpdate = true
    w.heads.instanceMatrix.needsUpdate = true
    w.helmets.instanceMatrix.needsUpdate = true
    w.limbs.instanceMatrix.needsUpdate = true
    w.blobs.instanceMatrix.needsUpdate = true

    // tablets: pantalla + destello de registro
    for (let i = 0; i < w.nS; i++) {
      const s = l.stations[i]
      let f = 0
      for (let j = 0; j < s.flashes.length; j++) {
        const d = t - s.flashes[j]
        if (d >= 0 && d < 1.1) f = d / 1.1
      }
      const glow = f > 0 ? 1 - smooth(f) : 0
      cA.copy(screenBase).lerp(screenFlash, glow)
      w.screens.setColorAt(i, cA)
      q.setFromAxisAngle(AY, l.az)
      q2.setFromAxisAngle(AX, -0.5)
      q.multiply(q2)
      v.set(0, 0, 0.042).applyQuaternion(q)
      pos.set(s.x + v.x, 1.3 + v.y, s.z + v.z)
      scl.setScalar(1 + glow * 0.22)
      m4.compose(pos, q, scl)
      w.screens.setMatrixAt(i, m4)
      const ping = w.pings[i]
      if (f > 0) {
        ping.visible = true
        const r = 0.7 + 2.3 * (1 - (1 - f) * (1 - f))
        ping.scale.set(r, 1, r)
        ping.material.opacity = 0.75 * (1 - f)
      } else ping.visible = false
    }
    w.screens.instanceMatrix.needsUpdate = true
    w.screens.instanceColor.needsUpdate = true

    renderer.render(scene, camera)
    updateDom(w, running, boxTravel)
  }

  /* ---------------- etiquetas HTML ---------------- */
  const dpr = () => pixelRatio
  const snapPx = (n: number) => Math.round(n * dpr()) / dpr()
  function project(x: number, y: number, z: number) {
    v.set(x, y, z).project(camera)
    v.x = (v.x * 0.5 + 0.5) * W
    v.y = (-v.y * 0.5 + 0.5) * H
  }
  function placeBubble(b: Bubble, ax: number, ay: number) {
    if (!b.w) return
    const x = snapPx(Math.max(8, Math.min(W - b.w - 8, ax - Math.min(b.w * 0.3, 56))))
    const y = snapPx(Math.max(8, ay - b.h - 9))
    if (x !== b.lx || y !== b.ly) {
      b.lx = x
      b.ly = y
      b.root.style.transform = `translate3d(${x}px,${y}px,0)`
    }
    const tx = Math.round(Math.max(12, Math.min(b.w - 12, ax - x)))
    if (tx !== b.ltx) {
      b.ltx = tx
      b.tail.style.transform = `translate3d(${tx}px,0,0) rotate(45deg)`
    }
  }
  function toggle(b: Bubble, on: boolean) {
    if (b.on !== on) {
      b.on = on
      if (on) {
        // se mide solo al aparecer (por si cambió la fuente), nunca por frame
        b.w = b.root.offsetWidth
        b.h = b.root.offsetHeight
        b.lx = b.ly = b.ltx = -1
      }
      b.root.classList.toggle("is-on", on)
    }
  }
  function anchorMachine(w: World, i: number) {
    const m = w.l.machines[i]
    project(m.x, TOP[m.kind] + 1.25, m.z)
  }

  function updateDom(w: World, running: number, boxTravel: number) {
    const l = w.l
    if (!l.compact) {
      const z = l.lz / 2 - 0.95
      for (let i = 0; i < w.sectorEls.length; i++) {
        project(l.sectors[i].x1 - 0.4, 0, z)
        w.sectorEls[i].style.transform = `translate3d(${snapPx(v.x)}px,${snapPx(v.y)}px,0) translate(-100%,-50%)`
      }
    }
    for (let i = 0; i < w.nM; i++) {
      const m = l.machines[i]
      project(m.x, TOP[m.kind] * 0.5, m.z)
      w.mx[i] = v.x
      w.my[i] = v.y
    }
    // contador y resumen
    const arrive = w.rideLen + 1.1
    const count = Math.max(0, Math.floor((boxTravel - (arrive % BOX_SPACING)) / BOX_SPACING) + 1)
    if (count !== w.lastCount) {
      w.lastCount = count
      w.counterNum.textContent = fmt(COUNTER_BASE + count * COUNTER_STEP)
    }
    const fade = Math.round(Math.min(smooth(t / 0.45), smooth((LOOP - t) / 0.45)) * 20) / 20
    if (fade !== w.lastFade) {
      w.lastFade = fade
      w.counterNum.style.opacity = String(fade)
    }
    if (running !== w.lastRunning) {
      w.lastRunning = running
      w.runningText.textContent = labels.machinesRunning.replace("{n}", String(running)).replace("{total}", String(w.nM))
    }
    // burbujas del guion (máximo 2; se ocultan si hay tarjeta de hover)
    const hovering = w.hover >= 0
    const onA = !hovering && t >= l.bubbleA.t0 && t < l.bubbleA.t1
    const onB = !hovering && t >= l.bubbleB.t0 && t < l.bubbleB.t1
    toggle(w.bubA, onA)
    toggle(w.bubB, onB)
    if (onA) {
      anchorMachine(w, l.bubbleA.machine)
      placeBubble(w.bubA, v.x, v.y)
    }
    if (onB) {
      anchorMachine(w, l.bubbleB.machine)
      placeBubble(w.bubB, v.x, v.y)
    }
    if (hovering) refreshCard(w)
  }

  /* ---------------- hover opcional (cálculo 2D, sin raycaster) ---------------- */
  let pointerX = -1
  let pointerY = -1
  let hoverQueued = false
  function refreshCard(w: World) {
    const i = w.hover
    if (i < 0) {
      toggle(w.card, false)
      return
    }
    const m = w.l.machines[i]
    const s = w.mStatus[i]
    if (w.hoverStatus !== i * 10 + s) {
      w.hoverStatus = i * 10 + s
      w.cardTitle.textContent = labels.machines[m.name] || `M${m.name + 1}`
      w.cardDot.style.background = STATUS_CSS[s]
      w.cardStatusText.textContent = [labels.status.running, labels.status.setup, labels.status.stopped, labels.status.idle][s]
      w.cardMeta.textContent = s === IDLE ? "" : [labels.operators[m.op], `${labels.order} ${m.order}`].filter(Boolean).join(" · ")
      w.cardMeta.style.display = s === IDLE ? "none" : ""
      w.card.w = w.card.root.offsetWidth
      w.card.h = w.card.root.offsetHeight
    }
    anchorMachine(w, i)
    placeBubble(w.card, v.x, v.y)
    toggle(w.card, true)
  }
  function pickHover() {
    hoverQueued = false
    const w = world
    if (!w || disposed) return
    let best = -1
    let bestD = (pxPerUnit * 1.7) ** 2
    if (pointerX >= 0) {
      for (let i = 0; i < w.nM; i++) {
        const dx = w.mx[i] - pointerX
        const dy = (w.my[i] - pointerY) * 0.8
        const d = dx * dx + dy * dy
        if (d < bestD) {
          bestD = d
          best = i
        }
      }
    }
    if (best !== w.hover) {
      w.hover = best
      if (best < 0) toggle(w.card, false)
      if (!looping) renderOnce()
      else refreshCard(w)
    }
  }
  const onPointerMove = (e: PointerEvent) => {
    if (e.pointerType && e.pointerType !== "mouse") return
    const r = root.getBoundingClientRect()
    pointerX = e.clientX - r.left
    pointerY = e.clientY - r.top
    if (!hoverQueued) {
      hoverQueued = true
      hoverTimer = window.setTimeout(pickHover, 90)
    }
  }
  const onPointerLeave = () => {
    pointerX = pointerY = -1
    if (!hoverQueued) {
      hoverQueued = true
      hoverTimer = window.setTimeout(pickHover, 90)
    }
  }
  let hoverTimer = 0
  if (canHover && !opts.still) {
    root.addEventListener("pointermove", onPointerMove, { passive: true })
    root.addEventListener("pointerleave", onPointerLeave, { passive: true })
  }

  /* ---------------- tamaño ---------------- */
  function resize() {
    if (disposed) return
    const w = Math.max(1, Math.round(root.clientWidth))
    const h = Math.max(1, Math.round(root.clientHeight))
    const compact = w < 640
    const changed = w !== W || h !== H
    W = w
    H = h
    if (!world || world.l.compact !== compact) {
      if (world) destroyWorld(world)
      world = buildWorld(compact ? compactLayout() : fullLayout())
    } else if (!changed) return
    renderer.setSize(W, H, false)
    fitCamera(world.l)
    if (!looping && firstDone) renderOnce()
  }

  /* ---------------- loop ---------------- */
  let raf = 0
  let looping = false
  let last = 0
  let paused = opts.paused
  let inView = true
  // adaptación de calidad en mobile
  let fpsFrames = 0
  let fpsTime = 0

  function renderOnce() {
    if (disposed || !world) return
    try {
      update(0, true)
    } catch {
      /* nunca propagar */
    }
  }

  function tick(now: number) {
    raf = 0
    if (disposed) return
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0
    last = now
    t += dt
    if (t >= LOOP) t -= LOOP
    try {
      update(dt, dt === 0)
    } catch {
      looping = false
      return
    }
    if (isMobile && pixelRatio > 1 && dt > 0) {
      fpsFrames++
      fpsTime += dt
      if (fpsFrames >= 60) {
        if (fpsFrames / fpsTime < 50) {
          pixelRatio = pixelRatio > 1.5 ? 1.5 : 1
          renderer.setPixelRatio(pixelRatio)
          renderer.setSize(W, H, false)
        }
        fpsFrames = 0
        fpsTime = 0
      }
    }
    if (looping) raf = requestAnimationFrame(tick)
  }

  function sync() {
    if (disposed) return
    const should = firstDone && !opts.still && !paused && inView && !document.hidden
    if (should && !looping) {
      looping = true
      last = 0
      fpsFrames = 0
      fpsTime = 0
      raf = requestAnimationFrame(tick)
    } else if (!should && looping) {
      looping = false
      if (raf) cancelAnimationFrame(raf)
      raf = 0
    }
  }

  const onVisibility = () => sync()
  document.addEventListener("visibilitychange", onVisibility)
  let io: IntersectionObserver | null = null
  if (typeof IntersectionObserver !== "undefined") {
    io = new IntersectionObserver((entries) => {
      inView = entries[entries.length - 1].isIntersecting
      sync()
    })
    io.observe(root)
  }
  let ro: ResizeObserver | null = null
  if (typeof ResizeObserver !== "undefined") {
    ro = new ResizeObserver(() => resize())
    ro.observe(root)
  }
  const onLost = (e: Event) => {
    e.preventDefault()
    if (!disposed) opts.onContextLost()
  }
  canvas.addEventListener("webglcontextlost", onLost)

  // primer frame (en rAF: si React StrictMode desmonta antes, se cancela)
  let firstRaf = requestAnimationFrame(() => {
    firstRaf = 0
    if (disposed) return
    try {
      resize()
      update(0, true)
    } catch {
      opts.onContextLost()
      return
    }
    if (shaderFailed) {
      opts.onContextLost()
      return
    }
    firstDone = true
    const dbg = (window as any).__fxFactoryDebug
    if (dbg) {
      dbg.info = renderer.info
      dbg.setTime = (x: number) => {
        t = ((x % LOOP) + LOOP) % LOOP
        if (!looping) renderOnce()
      }
      dbg.getTime = () => t
    }
    opts.onFirstFrame()
    sync()
  })

  return {
    setPaused(p: boolean) {
      paused = p
      sync()
    },
    dispose() {
      if (disposed) return
      disposed = true
      looping = false
      if (raf) cancelAnimationFrame(raf)
      if (firstRaf) cancelAnimationFrame(firstRaf)
      if (hoverTimer) clearTimeout(hoverTimer)
      document.removeEventListener("visibilitychange", onVisibility)
      root.removeEventListener("pointermove", onPointerMove)
      root.removeEventListener("pointerleave", onPointerLeave)
      canvas.removeEventListener("webglcontextlost", onLost)
      io?.disconnect()
      ro?.disconnect()
      if (world) destroyWorld(world)
      world = null
      for (const d of disposables) d.dispose?.()
      try {
        renderer.dispose()
        renderer.forceContextLoss()
      } catch {
        /* noop */
      }
      canvas.remove()
    },
  }
}
