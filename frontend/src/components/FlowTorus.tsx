import { useEffect, useRef } from 'react'
import { stockOf, type Stock } from '../data'
import { useStore } from '../store'

const LEFT = [
  { t: 'DANA ASING', v: '+Rp 1.84T', c: '#38a8ff' },
  { t: 'REKSA DANA', v: '+Rp 412B', c: '#38a8ff' },
  { t: 'ARUS RITEL', v: '-Rp 96B', c: '#ef4444' },
  { t: 'ETF', v: '+Rp 58B', c: '#38a8ff' },
]
const rightOf = (s: Stock, p: number) => [
  { t: s.sector.toUpperCase(), v: (s.chg >= 0 ? '+' : '') + s.chg.toFixed(1) + '%', c: s.chg >= 0 ? '#10b981' : '#ef4444' },
  { t: s.code, v: p.toLocaleString('id-ID'), c: s.chg >= 0 ? '#10b981' : '#ef4444' },
  { t: 'FOREIGN ' + s.code, v: (s.foreign >= 0 ? '+' : '') + s.foreign + 'M', c: s.foreign >= 0 ? '#38a8ff' : '#ef4444' },
  ...s.brokers.map(([b, v]) => ({ t: 'BROKER ' + b, v: (v >= 0 ? 'AKUM ' : 'DIST ') + Math.abs(v) + '%', c: '#f59e0b' })),
]

export default function FlowTorus() {
  const ref = useRef<HTMLCanvasElement>(null)
  const { ticker, live, latency } = useStore()
  const stock = stockOf(ticker)
  const RIGHT = rightOf(stock, live[ticker])
  const rightRef = useRef(RIGHT)
  rightRef.current = RIGHT
  useEffect(() => {
    const cv = ref.current!
    const ctx = cv.getContext('2d')!
    let w = 0, h = 0, raf = 0
    const dpr = Math.min(devicePixelRatio || 1, 2)
    const resize = () => {
      w = cv.clientWidth; h = cv.clientHeight
      cv.width = w * dpr; cv.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    const ro = new ResizeObserver(resize); ro.observe(cv)

    const N = 2600
    const pts = Array.from({ length: N }, () => {
      const u = Math.random() * Math.PI * 2, v = Math.random() * Math.PI * 2
      return { u, v, hue: Math.random() }
    })
    let rotY = 0, rotX = 1.0, dragging = false, lx = 0, ly = 0, vy = 0.003
    const down = (e: PointerEvent) => { dragging = true; lx = e.clientX; ly = e.clientY }
    const move = (e: PointerEvent) => {
      if (!dragging) return
      rotY += (e.clientX - lx) * 0.006; rotX += (e.clientY - ly) * 0.006
      rotX = Math.max(0.3, Math.min(1.5, rotX)); lx = e.clientX; ly = e.clientY
    }
    const up = () => (dragging = false)
    cv.addEventListener('pointerdown', down)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)

    const draw = (t: number) => {
      ctx.clearRect(0, 0, w, h)
      if (!dragging) rotY += vy
      const cx = w / 2, cy = h / 2
      const R = Math.min(w * 0.26, h * 0.5), r = R * 0.42
      const cY = Math.cos(rotY), sY = Math.sin(rotY), cX = Math.cos(rotX), sX = Math.sin(rotX)
      const proj = (x: number, y: number, z: number) => {
        const x1 = x * cY - z * sY, z1 = x * sY + z * cY
        const y1 = y * cX - z1 * sX, z2 = y * sX + z1 * cX
        const f = 1 / (1 + z2 / (R * 5))
        return { x: cx + x1 * f, y: cy + y1 * f, z: z2, f }
      }
      // branch curves from side nodes to torus rim
      const nodes: { x: number; y: number; c: string; t: string; v: string; left: boolean }[] = []
      LEFT.forEach((n, i) => nodes.push({ x: 24, y: h * (0.18 + i * 0.21), ...n, left: true }))
      rightRef.current.forEach((n, i) => nodes.push({ x: w - 24, y: h * (0.1 + i * 0.16), ...n, left: false }))
      nodes.forEach((n, i) => {
        const a = (t / 2200 + i * 1.1)
        const tx = n.left ? cx - R * 0.95 : cx + R * 0.95
        const ty = cy + Math.sin(i * 2.3) * r * 1.2
        const mx = (n.x + tx) / 2
        ctx.beginPath(); ctx.moveTo(n.x + (n.left ? 150 : -150), n.y)
        ctx.bezierCurveTo(mx, n.y, mx, ty, tx, ty)
        ctx.strokeStyle = n.c + '55'; ctx.lineWidth = 1; ctx.stroke()
        // travelling packet
        const p = a % 1
        const sx = n.x + (n.left ? 150 : -150)
        const bx = (1 - p) ** 3 * sx + 3 * (1 - p) ** 2 * p * mx + 3 * (1 - p) * p * p * mx + p ** 3 * tx
        const by = (1 - p) ** 3 * n.y + 3 * (1 - p) ** 2 * p * n.y + 3 * (1 - p) * p * p * ty + p ** 3 * ty
        ctx.beginPath(); ctx.arc(bx, by, 2.5, 0, 7); ctx.fillStyle = n.c
        ctx.shadowColor = n.c; ctx.shadowBlur = 10; ctx.fill(); ctx.shadowBlur = 0
      })
      // particles sorted loosely by depth
      const ps = pts.map((p) => {
        const u = p.u + t * 0.00004
        const x = (R + r * Math.cos(p.v)) * Math.cos(u)
        const z = (R + r * Math.cos(p.v)) * Math.sin(u)
        const y = r * Math.sin(p.v)
        return { ...proj(x, y, z), hue: p.hue }
      })
      ps.sort((a, b) => b.z - a.z)
      for (const p of ps) {
        const depth = 0.25 + 0.75 * ((R - p.z) / (2 * R) + 0.25)
        const col = p.hue < 0.55 ? '56,168,255' : p.hue < 0.85 ? '16,185,129' : p.hue < 0.95 ? '245,158,11' : '239,68,68'
        ctx.fillStyle = `rgba(${col},${Math.min(1, depth)})`
        ctx.beginPath(); ctx.arc(p.x, p.y, 1.1 * p.f + (p.hue > 0.9 ? 0.8 : 0), 0, 7); ctx.fill()
      }
      // core glow
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 0.6)
      g.addColorStop(0, 'rgba(56,168,255,.14)'); g.addColorStop(1, 'rgba(56,168,255,0)')
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h)
      raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(raf); ro.disconnect()
      cv.removeEventListener('pointerdown', down)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
    }
  }, [])

  return (
    <div className="glass relative h-[520px] overflow-hidden">
      <canvas ref={ref} className="absolute inset-0 h-full w-full cursor-grab active:cursor-grabbing" />
      <div className="pointer-events-none absolute left-4 top-3 flex items-center gap-2">
        <span className="label text-cyan">Torus Aliran Modal · {stock.code}</span>
        <span className="font-mono text-[10px] text-slate-500">DANA → SEKTOR → SAHAM → BROKER · GESER UNTUK MEMUTAR</span>
      </div>
      {/* side node cards */}
      <div className="pointer-events-none absolute inset-y-0 left-4 w-[150px]">
        {LEFT.map((n, i) => (
          <NodeCard key={n.t} {...n} style={{ top: `${18 + i * 21}%` }} />
        ))}
      </div>
      <div className="pointer-events-none absolute inset-y-0 right-4 w-[150px]">
        {RIGHT.map((n, i) => (
          <NodeCard key={n.t} {...n} style={{ top: `${10 + i * 16}%` }} />
        ))}
      </div>
      {/* floating badges */}
      <Badge className="left-[30%] top-[14%]" l="NET ASING" v="+1,84T" c="text-cyan" d="0s" />
      <Badge className="right-[28%] top-[20%]" l="BREADTH" v="412↑ / 188↓" c="text-bull" d="1s" />
      <Badge className="left-[34%] bottom-[12%]" l="LONJAKAN VOL" v="3,2σ" c="text-amber" d="2s" />
      <Badge className="right-[30%] bottom-[10%]" l={"LATENSI"} v={latency+"ms"} c="text-cyan" d="1.5s" />
    </div>
  )
}

function NodeCard({ t, v, c, style }: { t: string; v: string; c: string; style: React.CSSProperties }) {
  return (
    <div style={{ ...style, borderColor: c + '66' }} className="absolute left-0 w-full -translate-y-1/2 rounded-md border bg-ink/80 px-2.5 py-1.5">
      <div className="label !text-[9px]">{t}</div>
      <div className="font-mono text-[13px] font-bold" style={{ color: c }}>{v}</div>
    </div>
  )
}
function Badge({ className, l, v, c, d }: { className: string; l: string; v: string; c: string; d: string }) {
  return (
    <div style={{ animation: `floaty 4s ease-in-out ${d} infinite` }} className={`glass pointer-events-none absolute px-3 py-1.5 ${className}`}>
      <div className="label !text-[9px]">{l}</div>
      <div className={`font-mono text-sm font-bold ${c}`}>{v}</div>
    </div>
  )
}
