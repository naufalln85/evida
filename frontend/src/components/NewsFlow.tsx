import { NEWS, SECTORS, SOURCES, STOCKS, type News } from '../data'

const W = 900, H = 380
const sy = (i: number, n: number) => 30 + (i * (H - 60)) / (n - 1)
const pos = {
  src: (i: number) => ({ x: 70, y: sy(i, SOURCES.length) }),
  eng: { x: 300, y: H / 2 },
  sec: (i: number) => ({ x: 540, y: sy(i, SECTORS.length) }),
  tk: (i: number) => ({ x: 820, y: sy(i, STOCKS.length) }),
}
const curve = (a: { x: number; y: number }, b: { x: number; y: number }) => {
  const m = (a.x + b.x) / 2
  return `M${a.x},${a.y} C${m},${a.y} ${m},${b.y} ${b.x},${b.y}`
}

export default function NewsFlow({ news }: { news: News }) {
  const col = news.sent > 0 ? '#10b981' : news.sent < 0 ? '#ef4444' : '#f59e0b'
  const si = SOURCES.indexOf(news.source)
  const sec = SECTORS.indexOf(news.sector)
  const tk = news.tickers.map((t) => STOCKS.findIndex((s) => s.code === t))
  const paths: { d: string; delay: number }[] = [
    { d: curve(pos.src(si), pos.eng), delay: 0 },
    { d: curve(pos.eng, pos.sec(sec)), delay: 1.2 },
    ...tk.map((i) => ({ d: curve(pos.sec(sec), pos.tk(i)), delay: 2.4 })),
  ]
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
      {/* base network */}
      {STOCKS.map((s, i) => {
        const j = SECTORS.indexOf(s.sector)
        return <path key={s.code} d={curve(pos.sec(j), pos.tk(i))} stroke="var(--color-edge)" strokeOpacity=".5" fill="none" />
      })}
      {SOURCES.map((_, i) => <path key={i} d={curve(pos.src(i), pos.eng)} stroke="var(--color-edge)" strokeOpacity=".5" fill="none" />)}
      {SECTORS.map((_, i) => <path key={i} d={curve(pos.eng, pos.sec(i))} stroke="var(--color-edge)" strokeOpacity=".5" fill="none" />)}
      {/* active route, restarts when news changes */}
      <g key={news.id}>
        {paths.map((p, i) => (
          <g key={i}>
            <path d={p.d} stroke={col} strokeWidth="1.6" fill="none" strokeDasharray="600" strokeDashoffset="600" style={{ filter: `drop-shadow(0 0 4px ${col})` }}>
              <animate attributeName="stroke-dashoffset" from="600" to="0" dur="1.1s" begin={`${p.delay}s`} fill="freeze" />
            </path>
            <circle r="3.5" fill={col} style={{ filter: `drop-shadow(0 0 6px ${col})` }}>
              <animateMotion dur="1.1s" begin={`${p.delay}s`} repeatCount="indefinite" path={p.d} />
            </circle>
          </g>
        ))}
      </g>
      {SOURCES.map((s, i) => {
        const p = pos.src(i), on = i === si
        return (
          <g key={s}>
            <rect x={p.x - 60} y={p.y - 12} width="120" height="24" rx="6" fill="var(--color-ink)" stroke={on ? col : 'var(--color-edge)'} />
            <text x={p.x} y={p.y + 4} textAnchor="middle" fontSize="11" fill={on ? 'var(--color-white)' : 'var(--color-slate-400)'}>{s}</text>
          </g>
        )
      })}
      <g>
        <circle cx={pos.eng.x} cy={pos.eng.y} r="42" fill="#38a8ff" fillOpacity=".08" stroke="#38a8ff">
          <animate attributeName="r" values="40;46;40" dur="2.4s" repeatCount="indefinite" />
        </circle>
        <text x={pos.eng.x} y={pos.eng.y - 2} textAnchor="middle" fontSize="11" fontWeight="700" fill="#38a8ff">EVIDA</text>
        <text x={pos.eng.x} y={pos.eng.y + 12} textAnchor="middle" fontSize="9" fill="#94a3b8">NLP Engine</text>
      </g>
      {SECTORS.map((s, i) => {
        const p = pos.sec(i), on = i === sec
        return (
          <g key={s}>
            <rect x={p.x - 55} y={p.y - 12} width="110" height="24" rx="12" fill="var(--color-ink)" stroke={on ? col : 'var(--color-edge)'} />
            <text x={p.x} y={p.y + 4} textAnchor="middle" fontSize="11" fill={on ? 'var(--color-white)' : 'var(--color-slate-400)'}>{s}</text>
          </g>
        )
      })}
      {STOCKS.map((s, i) => {
        const p = pos.tk(i), on = news.tickers.includes(s.code)
        return (
          <g key={s.code}>
            <rect x={p.x - 38} y={p.y - 11} width="76" height="22" rx="5" fill={on ? col + '33' : 'var(--color-ink)'} stroke={on ? col : 'var(--color-edge)'} />
            <text x={p.x} y={p.y + 4} textAnchor="middle" fontSize="11" fontWeight="700" fontFamily="JetBrains Mono" fill={on ? 'var(--color-white)' : 'var(--color-slate-400)'}>{s.code}</text>
          </g>
        )
      })}
      {['SUMBER', 'MESIN ANALISIS', 'SEKTOR', 'SAHAM TERDAMPAK'].map((t, i) => (
        <text key={t} x={[70, 300, 540, 820][i]} y="12" textAnchor="middle" fontSize="9" letterSpacing="1.5" fill="var(--color-slate-500)">{t}</text>
      ))}
    </svg>
  )
}
export { NEWS }
