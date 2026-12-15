import { useEffect, useRef } from 'react'

// kota: [lintang, bujur]
const CITIES: [number, number][] = [[-6.2, 106.8], [1.35, 103.8], [22.3, 114.2], [35.7, 139.7], [51.5, -0.1], [40.7, -74], [25.2, 55.3], [-33.9, 151.2], [37.8, -122.4]]

export default function Globe() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const cv = ref.current!, ctx = cv.getContext('2d')!
    const dpr = Math.min(devicePixelRatio || 1, 2)
    let w = 0, h = 0, raf = 0
    const resize = () => { w = cv.clientWidth; h = cv.clientHeight; cv.width = w * dpr; cv.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0) }
    resize(); const ro = new ResizeObserver(resize); ro.observe(cv)
    const rad = Math.PI / 180
    const vec = (lat: number, lon: number) => [Math.cos(lat * rad) * Math.sin(lon * rad), Math.sin(lat * rad), Math.cos(lat * rad) * Math.cos(lon * rad)]
    // titik "daratan" semu
    const dots: number[][] = []
    for (let lat = -80; lat <= 80; lat += 3.2) {
      const step = 3.2 / Math.max(0.2, Math.cos(lat * rad))
      for (let lon = -180; lon < 180; lon += step) {
        const land = Math.sin(lat * 0.11 + 1) * Math.cos(lon * 0.045) + Math.sin(lon * 0.09 + lat * 0.05) * 0.6
        if (land > 0.25) dots.push(vec(lat, lon))
      }
    }
    const rot = (v: number[], a: number) => [v[0] * Math.cos(a) + v[2] * Math.sin(a), v[1], -v[0] * Math.sin(a) + v[2] * Math.cos(a)]
    const draw = (t: number) => {
      ctx.clearRect(0, 0, w, h)
      const R = Math.min(w * 0.46, h * 1.25), cx = w / 2, cy = h * 0.98 + R * 0.05
      const a = -(106 * rad) + t * 0.00006 // mulai menghadap Indonesia
      const tilt = 0.35
      const P = (v: number[], lift = 1) => {
        const r = rot(v, a); const y = r[1] * Math.cos(tilt) - r[2] * Math.sin(tilt); const z = r[1] * Math.sin(tilt) + r[2] * Math.cos(tilt)
        return { x: cx + r[0] * R * lift, y: cy - y * R * lift, z }
      }
      const g = ctx.createRadialGradient(cx, cy, R * 0.6, cx, cy, R * 1.12)
      g.addColorStop(0, 'rgba(56,168,255,0)'); g.addColorStop(0.9, 'rgba(56,168,255,.16)'); g.addColorStop(1, 'rgba(56,168,255,0)')
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R * 1.12, 0, 7); ctx.fill()
      ctx.strokeStyle = 'rgba(80,180,255,.55)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.stroke()
      for (const d of dots) {
        const p = P(d); if (p.z < 0) continue
        ctx.fillStyle = `rgba(110,200,255,${0.15 + p.z * 0.6})`
        ctx.fillRect(p.x, p.y, 1.8, 1.8)
      }
      // busur modal antar kota
      const ids = CITIES.map(([la, lo]) => vec(la, lo))
      for (let i = 1; i < ids.length; i++) {
        const A = ids[0], B = ids[i]
        let prev: { x: number; y: number; z: number } | null = null
        ctx.beginPath()
        const pts: { x: number; y: number; z: number }[] = []
        for (let k = 0; k <= 36; k++) {
          const f = k / 36
          const m = [A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f, A[2] + (B[2] - A[2]) * f]
          const n = Math.hypot(m[0], m[1], m[2]) || 1
          const lift = 1 + Math.sin(f * Math.PI) * 0.18
          pts.push(P([m[0] / n, m[1] / n, m[2] / n], lift))
        }
        ctx.strokeStyle = 'rgba(34,211,182,.75)'; ctx.lineWidth = 1.4; ctx.shadowColor = '#22d3b6'; ctx.shadowBlur = 8
        pts.forEach((p, k) => { if (p.z < -0.05) { prev = null; return } if (!prev) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); prev = p })
        ctx.stroke(); ctx.shadowBlur = 0
        const f = ((t / 2600 + i * 0.37) % 1), q = pts[Math.floor(f * 36)]
        if (q.z > 0) { ctx.fillStyle = '#fff'; ctx.shadowColor = '#22d3b6'; ctx.shadowBlur = 12; ctx.beginPath(); ctx.arc(q.x, q.y, 2.6, 0, 7); ctx.fill(); ctx.shadowBlur = 0 }
      }
      ids.forEach((v, i) => {
        const p = P(v); if (p.z < 0) return
        const pulse = 3 + Math.sin(t / 400 + i) * 1.2
        ctx.fillStyle = i === 0 ? '#22d3b6' : '#7cc4ff'; ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 14
        ctx.beginPath(); ctx.arc(p.x, p.y, pulse, 0, 7); ctx.fill(); ctx.shadowBlur = 0
      })
      raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    return () => { cancelAnimationFrame(raf); ro.disconnect() }
  }, [])
  return <canvas ref={ref} className="h-full w-full" />
}
